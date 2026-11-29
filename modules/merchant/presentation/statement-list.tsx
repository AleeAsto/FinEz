"use client";

import Link from "next/link";
import { currency, dateLabel, settle, sum, today } from "../domain/finance";
import type { Workspace } from "../domain/models";

export function StatementList({ data }: { data: Workspace }) {
  return <section className="m-panel"><h2>Listados históricos al corte</h2><p className="m-muted">Cada listado conserva los importes originales. La liquidación actual se calcula aparte, sin sumar nuevamente los atrasos de otros listados.</p>
    {!data.statements?.length && <p>No hay cortes generados. Su generación requiere el proceso programado de Supabase.</p>}
    {data.statements?.map((statement) => {
      const customer = data.customers.find((c) => c.id === statement.customer_id);
      const current = data.obligations.filter((q) => q.customerId === statement.customer_id && !q.paid && q.dueDate <= today());
      return <details key={statement.id}><summary>{customer?.name} · Corte {new Date(statement.cutoff_at).toLocaleString("es-PE", { timeZone: "America/Lima" })} · Original: {currency(statement.total_snapshot, statement.currency)}</summary>
        <p>Fecha de pago: {dateLabel(statement.payment_date)}. Liquidación de las obligaciones exigibles hoy: {currency(sum(current.map((q) => settle(q, today()).amount)), statement.currency)}.</p>
        <div className="m-table-scroll"><table className="m-table"><thead><tr><th>COMPRA</th><th>TIPO</th><th>VENCIMIENTO</th><th>CAPITAL</th><th>INTERÉS ORIGINAL</th><th>TOTAL ORIGINAL</th></tr></thead><tbody>{statement.items.map((item) => {
          const q = data.obligations.find((q) => q.id === item.schedule_id); const s = data.sales.find((s) => s.id === q?.saleId);
          return <tr key={item.id}><td>{s ? `${dateLabel(s.date)} · ${s.code}` : "—"}</td><td>{item.item_kind === "ARREARS" ? "Atraso anterior" : "Ciclo"}</td><td>{dateLabel(q?.dueDate ?? "")}</td><td>{currency(item.principal_snapshot, statement.currency)}</td><td>{currency(item.ordinary_interest_snapshot, statement.currency)}</td><td>{currency(item.total_snapshot, statement.currency)}</td></tr>;
        })}</tbody></table></div>
        {current[0] && <Link className="m-button small" href={`/negocio/cobros/registro?obligacion=${current[0].id}`}>Revisar liquidación y cobrar</Link>}
      </details>;
    })}
  </section>;
}
