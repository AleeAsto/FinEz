"use client";

import Link from "next/link";
import { useState } from "react";
import type { Customer, Sale, Payment } from "../domain/models";
import { currency, dateLabel, obligationState, settle, today } from "../domain/finance";
import { useMerchant } from "./merchant-provider";
import { Tabs, EmptyRow, Badge } from "./ui";
import { SaleDetail } from "./sale-detail";
import { PaymentDetail } from "./payment-detail";
import { StatementList } from "./statement-list";

export function CustomerActivity({ customer }: { customer: Customer }) {
  const { data } = useMerchant(); const [tab, setTab] = useState("sales"), [sale, setSale] = useState<Sale | null>(null), [payment, setPayment] = useState<Payment | null>(null);
  if (!data) return null;
  const sales = data.sales.filter((s) => s.customerId === customer.id), obligations = data.obligations.filter((q) => q.customerId === customer.id).toSorted((a,b) => a.dueDate.localeCompare(b.dueDate)), payments = data.payments.filter((p) => p.customerId === customer.id).toReversed();
  return <section className="m-customer-activity"><h3 className="m-section-title">Cuenta corriente</h3><Tabs label="Movimientos del cliente" value={tab} onChange={setTab} options={[{ value: "sales", label: "Compras", count: sales.length }, { value: "obligations", label: "Obligaciones", count: obligations.length }, { value: "statements", label: "Listados" }, { value: "payments", label: "Pagos", count: payments.length }]} />
    {tab === "sales" && <div className="m-table-scroll"><table className="m-table"><thead><tr><th>VENTA</th><th>FECHA</th><th>CAPITAL</th><th>ACCIÓN</th></tr></thead><tbody>{sales.length ? sales.map((s) => <tr key={s.id}><td>{s.code}</td><td>{dateLabel(s.date)}</td><td>{currency(s.principal,s.currency)}</td><td><button type="button" className="m-button small outline" onClick={() => setSale(s)}>Ver venta</button></td></tr>) : <EmptyRow columns={4}>Sin compras registradas.</EmptyRow>}</tbody></table></div>}
    {tab === "obligations" && <><div className="m-table-scroll"><table className="m-table"><thead><tr><th>VENTA / CUOTA</th><th>VENCIMIENTO</th><th>IMPORTE A HOY</th><th>ESTADO</th><th>ACCIÓN</th></tr></thead><tbody>{obligations.length ? obligations.map((q) => <tr key={q.id}><td>{sales.find((s) => s.id === q.saleId)?.code} · {q.number}</td><td>{dateLabel(q.dueDate)}</td><td>{currency(q.paid ? q.amount : settle(q,today()).amount,q.currency)}</td><td><Badge tone={q.paid ? "green" : obligationState(q) === "OVERDUE" ? "red" : "blue"}>{q.paid ? "Pagada" : q.dueDate < today() ? "Vencida" : "Pendiente"}</Badge></td><td>{!q.paid && <Link className="m-button small outline" href={`/negocio/cobros/registro?obligacion=${q.id}`}>{q.dueDate <= today() ? "Cobrar" : "Ver obligación"}</Link>}</td></tr>) : <EmptyRow columns={5}>Sin obligaciones.</EmptyRow>}</tbody></table></div><Link className="m-button small" href={`/negocio/cobros/registro?cliente=${customer.id}`}>Registrar cobro del cliente</Link></>}
    {tab === "statements" && <StatementList data={data} customerId={customer.id} />}
    {tab === "payments" && <div className="m-table-scroll"><table className="m-table"><thead><tr><th>RECIBO</th><th>FECHA</th><th>TOTAL</th><th>ACCIÓN</th></tr></thead><tbody>{payments.length ? payments.map((p) => <tr key={p.id}><td>{p.receipt}</td><td>{dateLabel(p.date)}</td><td>{currency(p.amount,p.currency)}</td><td><button type="button" className="m-button small outline" onClick={() => setPayment(p)}>Ver detalle</button></td></tr>) : <EmptyRow columns={4}>Sin pagos registrados.</EmptyRow>}</tbody></table></div>}
    {sale && <SaleDetail sale={sale} onClose={() => setSale(null)} />}{payment && <PaymentDetail payment={payment} onClose={() => setPayment(null)} />}
  </section>;
}
