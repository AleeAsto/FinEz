"use client";

import { AuthDialog } from "@/modules/auth/presentation/auth-ui";
import type { Payment } from "../domain/models";
import { currency as formatCurrency, dateLabel, decimal, sum } from "../domain/finance";
import { useMerchant } from "./merchant-provider";

export function PaymentDetail({ payment, onClose }: { payment: Payment; onClose: () => void }) {
  const { data } = useMerchant();
  const currency = (value: Parameters<typeof formatCurrency>[0]) => formatCurrency(value, payment.currency);
  const obligations = data?.obligations.filter((q) => payment.obligationIds.includes(q.id)) ?? [];
  const ordinary = sum(obligations.map((q) => q.interest));
  const extra = decimal(payment.interest).minus(ordinary);
  return <AuthDialog title="Detalle del pago registrado" className="m-sale-dialog" onClose={onClose}>
    <p className="m-info" role="status">Registro interno de cobro · {payment.receipt}</p>
    <dl className="m-detail-grid"><div><dt>Cliente</dt><dd>{data?.customers.find((c) => c.id === payment.customerId)?.name}</dd></div><div><dt>Fecha efectiva</dt><dd>{dateLabel(payment.date)}</dd></div><div><dt>Moneda</dt><dd>{payment.currency ?? "PEN"}</dd></div><div><dt>Medio</dt><dd>{payment.method === "CASH" ? "Efectivo" : payment.method === "CARD" ? "Tarjeta" : "Transferencia"}</dd></div><div><dt>Referencia</dt><dd>{payment.reference || "Sin referencia"}</dd></div><div><dt>Total registrado</dt><dd>{currency(payment.amount)}</dd></div></dl>
    <h3 className="m-section-title">Distribución del pago</h3><dl className="m-summary-lines"><div><dt>1. Interés moratorio</dt><dd>{currency(payment.lateInterest)}</dd></div><div><dt>2. Compensatorio ordinario</dt><dd>{currency(ordinary)}</dd></div><div><dt>2. Compensatorio por atraso</dt><dd>{currency(extra)}</dd></div><div><dt>3. Capital amortizado</dt><dd>{currency(payment.capital)}</dd></div></dl>
    <h3 className="m-section-title">Obligaciones canceladas</h3><div className="m-table-scroll"><table className="m-table"><thead><tr><th>VENTA / CUOTA</th><th>VENCIMIENTO</th><th>CAPITAL</th><th>COMPENSATORIO</th><th>MORA</th><th>DÍAS 30/360</th></tr></thead><tbody>{obligations.map((q) => {
      const allocations = payment.allocations?.filter((a) => a.schedule_id === q.id);
      return <tr key={q.id}><td>{data?.sales.find((s) => s.id === q.saleId)?.code} · {q.number}</td><td>{dateLabel(q.dueDate)}</td><td>{currency(q.capital)}</td><td>{allocations ? currency(sum(allocations.filter((a) => a.concept === "COMPENSATORY").map((a) => a.amount))) : "—"}</td><td>{allocations ? currency(sum(allocations.filter((a) => a.concept === "MORA").map((a) => a.amount))) : "—"}</td><td>{allocations?.[0]?.days_applied ?? "—"}</td></tr>;
    })}</tbody></table></div><p className="m-muted">El pago libera únicamente {currency(payment.capital)} de capital. El disponible actual también depende de las operaciones posteriores.</p><div className="m-dialog-actions"><button type="button" className="m-button" onClick={onClose}>Cerrar detalle</button></div>
  </AuthDialog>;
}
