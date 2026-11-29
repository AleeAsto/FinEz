"use client";

import { useState, type FormEvent } from "react";
import { AuthDialog, Field } from "@/modules/auth/presentation/auth-ui";
import type { Customer } from "../domain/models";
import { useMerchant } from "./merchant-provider";
import { merchantBackendMessage, merchantService } from "../application/merchant-service";
import { availableCredit, capitalPending, decimal, currency as formatCurrency } from "../domain/finance";

const defaults: Omit<Customer, "id"> = { name: "", document: "", phone: "", active: true, limit: "1500.00", maxInstallments: 6, cutDay: 10, payDay: 25, annualRate: "28.5", annualLateRate: "12", note: "Plazo regular 30d" };
export function CustomerDialog({ customer, detail, onClose }: { customer?: Customer; detail?: boolean; onClose: () => void }) {
  const { data, reload, canPersist } = useMerchant();
  const [draft, setDraft] = useState<Omit<Customer, "id">>(customer ?? defaults);
  const currency = (v: Parameters<typeof formatCurrency>[0]) => formatCurrency(v, draft.currency);
  const [error, setError] = useState(""); const [pending, setPending] = useState(false);
  const change = (field: keyof typeof draft, value: string | number) => setDraft((previous) => ({ ...previous, [field]: value }));
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!data || pending) return; setPending(true); setError("");
    try { await merchantService.saveCustomer(data.storeId, draft, customer?.id); await reload(); onClose(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo guardar el cliente."); }
    finally { setPending(false); }
  }
  return <AuthDialog className="m-wide-dialog" title={detail ? "Detalle del cliente" : customer ? "Editar cliente" : "Nuevo cliente"} onClose={() => { if (!pending) onClose(); }}>
    {detail && customer && data ? <><div className="m-customer-summary"><strong>{customer.name}</strong><p>DNI {customer.document} · {customer.phone}</p></div><div className="m-summary-three"><div><small>Límite aprobado</small><strong>{currency(customer.limit)}</strong></div><div><small>Capital pendiente</small><strong>{currency(capitalPending(data, customer.id))}</strong></div><div><small>Crédito disponible</small><strong>{currency(availableCredit(data, customer))}</strong></div></div><dl className="m-detail-grid"><div><dt>Día de corte</dt><dd>{customer.cutDay} de cada mes, 23:59</dd></div><div><dt>Día de pago</dt><dd>{customer.payDay} de cada mes</dd></div><div><dt>Tasa compensatoria</dt><dd>TEA {decimal(customer.annualRate).toFixed(7)}%</dd></div><div><dt>Tasa moratoria</dt><dd>TEA {decimal(customer.annualLateRate).toFixed(7)}%</dd></div><div><dt>Plazo máximo</dt><dd>{customer.maxInstallments} cuotas</dd></div><div><dt>Estado</dt><dd>{customer.active ? "Activo" : "Inactivo"}</dd></div></dl><div className="m-dialog-actions"><button className="m-button" onClick={onClose}>Cerrar detalle</button></div></> : <form onSubmit={save} noValidate><fieldset disabled={pending} className="m-form-grid">
      <Field id="customer-name" label="Nombres y apellidos" hint="Identificación del cliente dentro de tu negocio." required value={draft.name} onChange={(e) => change("name", e.target.value)} />
      <Field id="customer-document" label="DNI" hint="DNI de ocho dígitos, único por negocio." required inputMode="numeric" maxLength={8} value={draft.document} onChange={(e) => change("document", e.target.value.replace(/\D/g, ""))} />
      <Field id="customer-phone" label="Teléfono" hint="Teléfono de contacto, sin el prefijo del país." required type="tel" value={draft.phone} onChange={(e) => change("phone", e.target.value)} />
      <Field id="customer-limit" label="Límite de crédito (S/)" hint="Capital máximo que el cliente puede mantener pendiente." required type="number" min="0" step="0.01" value={draft.limit} onChange={(e) => change("limit", e.target.value)} />
      <Field id="customer-cut" label="Día de corte" hint="Día en que se cierra el ciclo, a las 23:59." required type="number" min="1" max="30" value={draft.cutDay} onChange={(e) => change("cutDay", Number(e.target.value))} />
      <Field id="customer-pay" label="Día de pago" hint="Debe ser diferente al día de corte." required type="number" min="1" max="30" value={draft.payDay} onChange={(e) => change("payDay", Number(e.target.value))} />
      <Field id="customer-rate" label="TEA compensatoria (%)" hint="Tasa anual efectiva pactada. El backend valida su equivalencia contra el tope vigente." required type="number" min="0" step="0.0000001" value={draft.annualRate} onChange={(e) => change("annualRate", e.target.value)} />
      <Field id="customer-late-rate" label="TEA moratoria (%)" hint="Tasa anual efectiva por atraso, pactada para el cliente." required type="number" min="0" step="0.0000001" value={draft.annualLateRate} onChange={(e) => change("annualLateRate", e.target.value)} />
      <Field id="customer-installments" label="Máximo de cuotas" hint="Límite de cuotas mensuales permitido para nuevas ventas." required type="number" min="1" max="36" value={draft.maxInstallments} onChange={(e) => change("maxInstallments", Number(e.target.value))} />
      <Field id="customer-note" label="Descripción del crédito" hint="Descripción breve que se muestra junto al límite aprobado." value={draft.note} onChange={(e) => change("note", e.target.value)} />
      {error && <p role="alert" className="m-error m-span-all">{error}</p>}
      <div className="m-dialog-actions m-span-all"><button type="button" className="m-button secondary" onClick={onClose}>Cancelar</button><button type="submit" className="m-button" disabled={!canPersist || pending} title={!canPersist ? merchantBackendMessage : undefined}>{pending ? "Guardando…" : "Guardar cliente"}</button></div>
    </fieldset></form>}
  </AuthDialog>;
}
