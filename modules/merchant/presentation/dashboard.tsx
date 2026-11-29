"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Banknote, CalendarDays, CheckCheck, ShoppingCart, TriangleAlert, WalletCards } from "lucide-react";
import { HelpSelect } from "./conditions-editor";
import { useMerchant } from "./merchant-provider";
import { calendarDays, currency as formatCurrency, decimal, obligationState, settle, sum, today } from "../domain/finance";
import { Badge, PageHeading, Tabs } from "./ui";

export function Dashboard() {
  const { data: workspace } = useMerchant();
  const [currencyCode, setCurrencyCode] = useState("PEN");
  const currency = (value: Parameters<typeof formatCurrency>[0]) => formatCurrency(value, currencyCode);
  const [filter, setFilter] = useState("ALL");
  if (!workspace) return null;
  const customers = workspace.customers.filter((c) => (c.currency ?? "PEN") === currencyCode);
  const ids = new Set(customers.map((c) => c.id));
  const data = { ...workspace, customers, obligations: workspace.obligations.filter((q) => (q.currency ?? "PEN") === currencyCode && ids.has(q.customerId)), payments: workspace.payments.filter((p) => (p.currency ?? "PEN") === currencyCode) };
  const currentDate = today();
  const unpaid = data.obligations.filter((item) => !item.paid).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const late = unpaid.filter((item) => item.dueDate < currentDate);
  const dueToday = unpaid.filter((item) => item.dueDate === currentDate);
  const capital = sum(unpaid.map((item) => item.capital));
  const total = sum(unpaid.map((item) => settle(item, currentDate).amount));
  const interest = total.minus(capital);
  const overdue = sum(late.map((item) => settle(item, currentDate).amount));
  const timely = total.minus(overdue);
  const percent = total.isZero() ? null : Math.round(timely.div(total).mul(100).toNumber());
  const rows = unpaid.filter((item) => filter === "ALL" || (filter === "OVERDUE" ? item.dueDate < currentDate : item.dueDate === currentDate)).slice(0, 3);
  const paymentHref = (id: string) => `/negocio/cobros/registro?obligacion=${encodeURIComponent(id)}`;
  return <div className="m-dashboard">
    <PageHeading title="Dashboard General"><Link className="m-button secondary" href="/negocio/cobros"><Banknote size={19} />Registrar cobro</Link><Link className="m-button" href="/negocio/ventas/nueva"><ShoppingCart size={18} />+ Nueva venta a crédito</Link></PageHeading>
    <div className="m-currency-filter"><HelpSelect label="Moneda de los indicadores" hint="Muestra los indicadores en la moneda seleccionada, sin conversión ni suma de monedas." value={currencyCode} onChange={(e) => setCurrencyCode(e.target.value)}><option value="PEN">Soles (PEN)</option><option value="USD">Dólares (USD)</option></HelpSelect></div>
    <div className="m-metrics">
      <section className="m-metric"><WalletCards /><h2>TOTAL POR COBRAR</h2><strong>{currency(total)}</strong><div className="m-metric-footer"><span>Cap. <b>{currency(capital)}</b></span><span>Intereses <b>{currency(interest)}</b></span></div></section>
      <section className="m-metric"><CalendarDays /><h2>COBROS DEL DÍA</h2><strong>{currency(sum(data.payments.filter((item) => item.date === currentDate).map((item) => item.amount)))}</strong><p>{data.payments.filter((item) => item.date === currentDate).length} cobros hoy</p></section>
      <section className="m-metric overdue"><TriangleAlert /><h2>DEUDA VENCIDA</h2><strong>{currency(overdue)}</strong><p><Badge tone="red">Con mora</Badge> {new Set(late.map((item) => item.customerId)).size} clientes</p><div className="m-metric-footer">Mayor atraso: <b>{late.length ? calendarDays(late[0].dueDate, currentDate) : 0} días calendario</b></div></section>
      <section className="m-metric"><CheckCheck /><h2>CLIENTES EN DEUDA</h2><strong>{new Set(unpaid.map((item) => item.customerId)).size}</strong><p>Clientes con obligaciones pendientes</p></section>
    </div>
    <div className="m-dashboard-grid"><section className="m-panel"><div className="m-panel-heading"><h2>Próximos cobros</h2><Tabs label="Filtrar próximos cobros" value={filter} onChange={setFilter} options={[{ value: "ALL", label: "Todos", count: unpaid.length }, { value: "OVERDUE", label: "Vencidos", count: late.length }, { value: "TODAY", label: "Hoy", count: dueToday.length }]} /></div><div className="m-table-scroll"><table className="m-table m-next-payments"><thead><tr><th>CLIENTE</th><th>VENCIMIENTO</th><th className="m-right">IMPORTE</th><th className="m-center">ACCIÓN</th></tr></thead><tbody>{rows.length ? rows.map((item) => {
      const customer = data.customers.find((person) => person.id === item.customerId)!; const sale = data.sales.find((entry) => entry.id === item.saleId)!; const status = obligationState(item);
      return <tr key={item.id}><td><strong>{customer.name}</strong><small>Cuota {item.number} de {sale.schedule.length}</small></td><td>{item.dueDate.split("-").reverse().join("/")}<small><Badge tone={status === "OVERDUE" ? "red" : status === "TODAY" ? "amber" : "green"}>{status === "OVERDUE" ? `Mora: ${calendarDays(item.dueDate, currentDate)} días` : status === "TODAY" ? "Vence hoy" : "Al día"}</Badge></small></td><td className={`m-right ${status === "OVERDUE" ? "m-red" : ""}`}><strong>{currency(settle(item, currentDate).amount)}</strong></td><td className="m-center"><Link className={`m-button small ${status === "PENDING" ? "secondary" : ""}`} href={paymentHref(item.id)}>{status === "PENDING" ? "Ver cobro" : "Cobrar"}</Link></td></tr>;
    }) : <tr><td colSpan={4} className="m-empty">No hay compromisos para este filtro.</td></tr>}</tbody></table></div><div className="m-panel-footer"><span>Mostrando {rows.length} compromisos vigentes</span><Link href="/negocio/cobros">Ver kardex completo <ArrowRight size={13} /></Link></div></section>
    <section className="m-panel m-account-state"><div className="m-panel-heading"><h2>Estado de cuentas</h2><small>{new Intl.DateTimeFormat("es-PE", { month: "short", year: "numeric", timeZone: "America/Lima" }).format(new Date()).toUpperCase()}</small></div><div className="m-donut"><svg viewBox="0 0 180 180" role="img" aria-label={percent === null ? "Sin datos de deuda" : `${percent}% de la deuda está al día`}><circle cx="90" cy="90" r="68" fill="none" stroke="#e2e8f0" strokeWidth="19" /><circle cx="90" cy="90" r="68" fill="none" stroke="#bd171e" strokeWidth="19" strokeDasharray={`${decimal(100 - (percent ?? 100)).div(100).mul(427.26)} 427.26`} transform="rotate(-90 90 90)" /><circle cx="90" cy="90" r="68" fill="none" stroke="#00729f" strokeWidth="19" strokeDasharray={`${decimal(percent ?? 0).div(100).mul(427.26)} 427.26`} transform={`rotate(${-90 + (100 - (percent ?? 100)) * 3.6} 90 90)`} /></svg><div><strong>{percent === null ? "—" : `${percent}%`}</strong><span>{percent === null ? "SIN DATOS" : "AL DÍA"}</span></div></div><div className="m-donut-legend"><p><span>● Deuda no vencida</span><b>{currency(timely)}</b></p><p><span>● Deuda vencida</span><b>{currency(overdue)}</b></p></div></section></div>
  </div>;
}
