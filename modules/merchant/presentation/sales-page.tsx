"use client";

import Link from "next/link";
import { useState } from "react";
import { Eye, PlusCircle } from "lucide-react";
import { HelpSelect } from "./conditions-editor";
import { useMerchant } from "./merchant-provider";
import type { Sale } from "../domain/models";
import { currency, dateLabel, shiftDate, sum, today } from "../domain/finance";
import { Badge, EmptyRow, matches, PageHeading, Pagination, SearchBox, Tabs } from "./ui";
import { StatementList } from "./statement-list";
import { SaleDetail } from "./sale-detail";

export function SalesPage() {
  const { data } = useMerchant(); const [query, setQuery] = useState(""); const [mode, setMode] = useState("ALL"); const [status, setStatus] = useState("ALL"); const [period, setPeriod] = useState("ALL"); const [tab, setTab] = useState("HISTORY"); const [page, setPage] = useState(1); const [detail, setDetail] = useState<Sale | null>(null);
  if (!data) return null;
  const state = (sale: Sale) => { const unpaid = data.obligations.filter((item) => item.saleId === sale.id && !item.paid); return !unpaid.length ? "PAID" : unpaid.some((item) => item.dueDate < today()) ? "OVERDUE" : "CURRENT"; };
  const rows = data.sales.filter((sale) => { const customer = data.customers.find((item) => item.id === sale.customerId); return matches(query, sale.code, customer?.name ?? "", customer?.document ?? "") && (mode === "ALL" || mode === sale.mode) && (status === "ALL" || state(sale) === status) && (period === "ALL" || sale.date >= shiftDate(today(), -Number(period))); }).toSorted((a, b) => b.date.localeCompare(a.date));
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / 7)));
  const filters = (setter: (value: string) => void, value: string) => { setter(value); setPage(1); };
  return <div><PageHeading title="Ventas a crédito" description="Consulta y administra las operaciones de financiamiento de tu negocio."><Link className="m-button" href="/negocio/ventas/nueva"><PlusCircle size={17} />Nueva venta a crédito</Link></PageHeading><div className="m-page-tabs"><button className={tab === "HISTORY" ? "selected" : ""} onClick={() => setTab("HISTORY")}>Historial de ventas</button><button className={tab === "STATEMENTS" ? "selected" : ""} onClick={() => setTab("STATEMENTS")}>Listados de pago al corte</button></div>
    {tab === "HISTORY" ? <><div className="m-filter-panel"><SearchBox label="Buscar venta" placeholder="Buscar por cliente, DNI o código de venta…" value={query} onChange={(value) => filters(setQuery, value)} /><div className="m-filter-controls"><div><HelpSelect label="Período de ventas" hint="Limita el historial por fecha de compra." value={period} onChange={(e) => filters(setPeriod, e.target.value)}><option value="ALL">Todo el historial</option><option value="30">Últimos 30 días</option><option value="90">Últimos 90 días</option></HelpSelect><HelpSelect label="Modalidad de venta" hint="Filtra los contratos según pago único o cuotas." value={mode} onChange={(e) => filters(setMode, e.target.value)}><option value="ALL">Modalidad: Todas</option><option value="INSTALLMENTS">Cuotas</option><option value="SINGLE">Pago único</option></HelpSelect></div><Tabs label="Estado de venta" value={status} onChange={(value) => filters(setStatus, value)} options={[{ value: "ALL", label: "Todos" }, { value: "CURRENT", label: "Vigente" }, { value: "OVERDUE", label: "Vencido" }, { value: "PAID", label: "Cancelado" }]} /></div></div>
    <section className="m-table-panel"><div className="m-table-scroll"><table className="m-table m-sales-table"><thead><tr><th>CÓDIGO</th><th>CLIENTE / DOC.</th><th>FECHA COMPRA</th><th className="m-right">CAPITAL FINANCIADO</th><th>MODALIDAD</th><th>CUOTAS</th><th className="m-right">SALDO PENDIENTE</th><th>ACCIÓN</th></tr></thead><tbody>{rows.length ? rows.slice((current - 1) * 7, current * 7).map((sale) => { const customer = data.customers.find((item) => item.id === sale.customerId)!; const unpaid = data.obligations.filter((item) => item.saleId === sale.id && !item.paid); return <tr key={sale.id} aria-label={`Venta ${sale.code}`}><td><strong>{sale.code}</strong></td><td><strong>{customer.name}</strong><small>DNI / RUC {customer.document}</small></td><td>{dateLabel(sale.date)}</td><td className="m-right"><strong>{currency(sale.principal, sale.currency)}</strong></td><td><Badge tone={sale.mode === "SINGLE" ? "gray" : "blue"}>{sale.mode === "SINGLE" ? "Pago único" : `Cuotas (${sale.schedule.length}m)`}</Badge></td><td>{sale.schedule.length - unpaid.length} de {sale.schedule.length}</td><td className={`m-right ${state(sale) === "OVERDUE" ? "m-amber" : ""}`}><strong>{currency(sum(unpaid.map((item) => item.amount)), sale.currency)}</strong></td><td><button className="m-icon-button" aria-label={`Ver venta ${sale.code}`} onClick={() => setDetail(sale)}><Eye size={17} /></button></td></tr>; }) : <EmptyRow columns={8}>No hay ventas que coincidan con los filtros.</EmptyRow>}</tbody></table></div><Pagination total={rows.length} page={current} size={7} onChange={setPage} noun="ventas a crédito" /></section></> : <StatementList data={data} />}
    {detail && <SaleDetail sale={detail} onClose={() => setDetail(null)} />}
  </div>;
}
