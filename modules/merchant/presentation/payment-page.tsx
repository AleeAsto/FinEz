"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Field, FieldHelp } from "@/modules/auth/presentation/auth-ui";
import { useMerchant } from "./merchant-provider";
import { merchantService } from "../application/merchant-service";
import type { Payment } from "../domain/models";
import { availableCredit, currency, dateLabel, decimal, sum, today } from "../domain/finance";
import { PageHeading, Badge } from "./ui";
import { SelectField } from "./conditions-editor";
import { Liquidation, useFinancialQuote } from "./liquidation";
import { PaymentDetail } from "./payment-detail";

export function PaymentPage() {
  const params = useSearchParams();
  return <PaymentForm key={`${params.get("obligacion")}:${params.get("cliente")}:${params.get("fecha")}`} obligationId={params.get("obligacion")} customerId={params.get("cliente")} initialDate={params.get("fecha")} />;
}
function PaymentForm({ obligationId, customerId, initialDate }: { obligationId: string | null; customerId: string | null; initialDate: string | null }) {
  const { data, reload, canPersist } = useMerchant();
  const selected = obligationId ? data?.obligations.find((q) => q.id === obligationId) : undefined;
  const customer = data?.customers.find((c) => c.id === (selected?.customerId ?? customerId));
  const [date, setDate] = useState(initialDate && /^\d{4}-\d{2}-\d{2}$/.test(initialDate) && initialDate <= today() ? initialDate : today());
  const [method, setMethod] = useState<Payment["method"]>("CASH"), [reference, setReference] = useState(""), [pending, setPending] = useState(false), [error, setError] = useState(""), [saved, setSaved] = useState<Payment | null>(null), [showReceipt, setShowReceipt] = useState(false);
  const { quote, error: quoteError, retry } = useFinancialQuote(data?.storeId,customer?.id,date);
  if (!data) return null;
  if (saved) return <section className="m-panel"><PageHeading title="Cobro registrado" description="El servidor confirmó el pago y la distribución entre obligaciones." /><p className="m-info" role="status">Recibo interno: {saved.receipt} · {currency(saved.amount,saved.currency)}</p><p>Capital liberado: <strong>{currency(saved.capital,saved.currency)}</strong></p>{error && <p className="m-error" role="alert">{error}</p>}<div className="m-dialog-actions"><button type="button" className="m-button outline" onClick={() => setShowReceipt(true)}>Ver detalle del pago</button><Link className="m-button" href="/negocio/cobros">Volver a cobros</Link></div>{showReceipt && <PaymentDetail payment={saved} onClose={() => setShowReceipt(false)} />}</section>;
  if (!customer) return <section className="m-panel"><h1 className="m-page-title">Selecciona un cliente para cobrar</h1><p>Abre una obligación pendiente o el detalle de un cliente para consultar su liquidación.</p><Link className="m-button" href="/negocio/cobros">Volver a cobros</Link></section>;
  const c = customer;
  const capital = sum(quote?.rows.map((r) => r.capital) ?? []), available = availableCredit(data,c);
  const amountValid = /^\d+(\.\d{1,2})?$/.test(quote?.amount ?? "") && decimal(quote?.amount ?? 0).gt(0);
  const first = quote?.rows[0]?.schedule_id;
  async function submit(e: FormEvent) {
    e.preventDefault(); if (!data || !quote || !first || pending) return;
    if (!amountValid) { setError("No hay un monto válido de liquidación para confirmar el cobro."); return; }
    setPending(true); setError("");
    try {
      const payment = await merchantService.registerPayment(data.storeId,{ obligationId: first, date, amount: quote.amount, method, reference });
      setSaved(payment);
      try { await reload(); } catch { setError("El pago quedó registrado. No se pudo refrescar el resto de la información; recarga antes de otra operación."); }
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo registrar el cobro."); }
    finally { setPending(false); }
  }
  return <div className="m-payment-page"><Link className="m-back" href="/negocio/cobros"><ArrowLeft size={15} />Volver a cobros</Link><PageHeading title="Registro de cobro" description="Registra el pago recibido y liquida todas las obligaciones exigibles del cliente a la fecha efectiva." titleBadge={<Badge>Registro manual</Badge>} /><form onSubmit={submit} noValidate><fieldset disabled={pending} className="m-sale-fieldset"><div className="m-operation-grid"><div className="m-operation-main">
    <section className="m-panel"><div className="m-numbered-heading"><span>1</span><h2>Cliente y obligaciones</h2></div><dl className="m-detail-grid"><div><dt>Cliente</dt><dd>{c.name} · DNI {c.document}</dd></div><div><dt>Moneda</dt><dd>{c.currency ?? "PEN"}</dd></div></dl>{selected && <p className="m-muted">Origen: {data.sales.find((s) => s.id === selected.saleId)?.code} · Cuota {selected.number} · {dateLabel(selected.dueDate)}. El total a cobrar comprende todas las obligaciones exigibles del cliente.</p>}<Field id="payment-date" label="Fecha efectiva de pago" hint="Fecha en que se recibió el dinero, hasta hoy. Recalcula mora y compensatorio por cada vencimiento; las cuotas futuras no se incluyen." required type="date" max={today()} value={date} onChange={(e) => { setDate(e.target.value); setError(""); }} /></section>
    <section className="m-panel"><div className="m-numbered-heading"><span>2</span><h2>Liquidación de la deuda</h2></div>{quoteError && <p className="m-error" role="alert">{quoteError} <button type="button" className="m-button small outline" onClick={retry}>Reintentar</button></p>}{!quote && !quoteError && <p role="status">Consultando liquidación del servidor…</p>}{quote && (quote.rows.length ? <Liquidation data={data} quote={quote} currencyCode={c.currency ?? "PEN"} /> : <p className="m-info">No hay obligaciones exigibles en esta fecha. Las cuotas futuras se consultan en el cronograma; el prepago está fuera del alcance actual.</p>)}</section>
    <section className="m-panel"><div className="m-numbered-heading"><span>3</span><h2>Registro del pago</h2></div><div className="m-form-grid"><div className="auth-field"><div className="auth-field-label"><label htmlFor="payment-amount">Monto recibido ({c.currency ?? "PEN"})</label><FieldHelp id="payment-amount-hint" label="Monto recibido" text="Se completa automáticamente con el total exigible para la fecha efectiva de pago. No se puede modificar y se actualiza al cambiar la fecha." /></div><output id="payment-amount" className="m-payment-amount" aria-describedby="payment-amount-hint">{quote?.amount ?? "Calculando…"}</output></div>
    <SelectField id="payment-method" label="Medio de pago" hint="Registra cómo recibió el dinero el negocio. Esta operación no realiza transferencias ni cargos." value={method} onChange={(e) => setMethod(e.target.value as Payment["method"])}><option value="CASH">Efectivo</option><option value="CARD">Tarjeta</option><option value="TRANSFER">Transferencia</option></SelectField>
    <Field id="payment-reference" label="Referencia u observaciones" hint="Referencia del pago recibido, hasta 120 caracteres. El código del recibo interno lo genera el servidor al guardar." optional maxLength={120} value={reference} onChange={(e) => setReference(e.target.value)} /></div><p className="m-info">El cobro se aplica primero a mora, después a compensatorios y finalmente a capital.</p>{error && <p className="m-error" role="alert">{error}</p>}{quote && !amountValid && <p className="m-error">No hay un monto válido de liquidación para confirmar el cobro.</p>}<div className="m-dialog-actions"><Link className="m-button outline" href="/negocio/cobros">Cancelar</Link><button className="m-button" disabled={!canPersist || pending || !quote?.rows.length || !amountValid || !date || date > today()}><CheckCircle2 size={18} />{pending ? "Registrando…" : "Confirmar cobro"}</button></div></section>
    </div><aside className="m-operation-summary"><section className="m-panel"><h2>Impacto en la línea de crédito</h2><dl className="m-summary-lines"><div><dt>Límite autorizado</dt><dd>{currency(c.limit,c.currency)}</dd></div><div><dt>Disponible antes del pago</dt><dd>{currency(available,c.currency)}</dd></div><div><dt>Capital a liberar</dt><dd>{quote ? currency(capital,c.currency) : "—"}</dd></div><div><dt>Disponible después</dt><dd>{quote ? currency(available.plus(capital),c.currency) : "—"}</dd></div></dl><p className="m-muted">El servidor verifica nuevamente la deuda al confirmar. Solo el capital pagado libera cupo.</p></section></aside></div></fieldset></form></div>;
}
