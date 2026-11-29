// Backend remains the authority; no browser session or role is accepted as authorization.
import type { Metadata } from "next";
import { protectPage } from "@/modules/auth/application/server-session";
import { serverSupabase } from "@/lib/supabase/server";
import { checkDatabase } from "@/lib/http";
import { currency, dateLabel, sum } from "@/modules/merchant/domain/finance";
import type { Workspace } from "@/modules/merchant/domain/models";

export const metadata: Metadata = { title: "Mi cuenta" };
export default async function CustomerPage() {
  const session = await protectPage("CUSTOMER");
  const context = session.contexts.find((item) => item.id === session.activeContextId)!;
  const db = await serverSupabase();
  const { data, error } = await db.rpc("financial_workspace", { sid: context.store!.id, cid: context.customerId });
  checkDatabase(error);
  const workspace = data as Workspace;
  const customer = workspace.customers[0];
  if (!customer || !customer.conditions) return <main><h1>Mi cuenta</h1><p>Tu ficha todavía no tiene condiciones crediticias registradas.</p></main>;
  const pending = workspace.obligations.filter((item) => !item.paid);
  const committed = sum(pending.map((item) => item.capital));
  const money = (value: string) => currency(value, customer.currency);
  return <main className="m-panel"><h1>Mi cuenta: {customer.name}</h1><p>{session.store?.commercialName} · {customer.currency} · Solo consulta</p>
    <p>Capital pendiente: <strong>{money(committed.toFixed(2))}</strong> · Crédito disponible: <strong>{money(sum([customer.limit, committed.negated()]).toFixed(2))}</strong></p>
    <h2>Obligaciones</h2><table><thead><tr><th>Vencimiento</th><th>Capital</th><th>Interés</th><th>Cuota</th><th>Estado</th></tr></thead><tbody>{workspace.obligations.map((q) => <tr key={q.id}><td>{dateLabel(q.dueDate)}</td><td>{currency(q.capital, q.currency ?? customer.currency)}</td><td>{currency(q.interest, q.currency ?? customer.currency)}</td><td>{currency(q.amount, q.currency ?? customer.currency)}</td><td>{q.paid ? "Pagada" : "Pendiente"}</td></tr>)}</tbody></table>
    <h2>Compras y cronogramas</h2>{workspace.sales.map((s) => <details key={s.id}><summary>{s.code} · {dateLabel(s.date)} · {currency(s.principal, s.currency)}</summary><ul>{s.items.map((i, n) => <li key={n}>{i.name} · {i.quantity} × {currency(i.cashPrice, s.currency)}</li>)}</ul><p>TEA compensatoria: {s.annualRate}% · TEA moratoria: {s.annualLateRate}%</p><ul>{s.schedule.map((q) => <li key={q.number}>Cuota {q.number}: {dateLabel(q.dueDate)} · Capital {currency(q.capital, s.currency)} + interés {currency(q.interest, s.currency)} = {currency(q.amount, s.currency)}</li>)}</ul></details>)}
    <h2>Listados históricos al corte</h2>{workspace.statements?.map((s) => <details key={s.id}><summary>Corte {new Date(s.cutoff_at).toLocaleString("es-PE", { timeZone: "America/Lima" })} · {currency(s.total_snapshot, s.currency)}</summary><p>Pago pactado: {dateLabel(s.payment_date)}. Este importe es la foto original al corte.</p><ul>{s.items.map((i) => <li key={i.id}>{i.item_kind === "ARREARS" ? "Atraso anterior" : "Obligación del ciclo"}: {currency(i.total_snapshot, s.currency)}</li>)}</ul></details>)}
    <h2>Pagos registrados</h2><ul>{workspace.payments.map((p) => <li key={p.id}>{dateLabel(p.date)} · {p.receipt} · {currency(p.amount, p.currency)} · Capital: {currency(p.capital, p.currency)}, compensatorio: {currency(p.interest, p.currency)}, mora: {currency(p.lateInterest, p.currency)}</li>)}</ul>
  </main>;
}
