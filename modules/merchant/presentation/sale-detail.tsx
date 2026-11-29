"use client";

import { AuthDialog } from "@/modules/auth/presentation/auth-ui";
import type { Sale } from "../domain/models";
import { currency as formatCurrency, dateLabel, decimal, sum } from "../domain/finance";
import { useMerchant } from "./merchant-provider";
import { Badge } from "./ui";

export function SaleDetail({ sale, onClose }: { sale: Sale; onClose: () => void }) {
  const currency = (v: Parameters<typeof formatCurrency>[0]) => formatCurrency(v, sale.currency);
  const { data } = useMerchant(); const customer = data?.customers.find((item) => item.id === sale.customerId);
  return <AuthDialog title={`Detalle de venta ${sale.code}`} className="m-sale-dialog" onClose={onClose}><div className="m-sale-detail-header"><div><strong>{customer?.name}</strong><p>{dateLabel(sale.date)} · DNI / RUC {customer?.document}</p></div><Badge>{sale.mode === "SINGLE" ? "Pago único al corte" : "Cuotas · Método francés"}</Badge></div><div className="m-summary-three"><div><small>Importe de compra</small><strong>{currency(sale.total)}</strong></div><div><small>Cuota inicial</small><strong>{currency(sale.downPayment)}</strong></div><div><small>Capital financiado</small><strong>{currency(sale.principal)}</strong></div></div><h3 className="m-section-title">Artículos adquiridos</h3><div className="m-table-scroll"><table className="m-table"><thead><tr><th>ARTÍCULO</th><th>CANTIDAD</th><th>P. UNITARIO</th><th>SUBTOTAL</th></tr></thead><tbody>{sale.items.map((item, index) => <tr key={`${item.productId}-${index}`}><td>{item.name}</td><td>{item.quantity}</td><td>{currency(item.cashPrice)}</td><td>{currency(decimal(item.cashPrice).mul(item.quantity))}</td></tr>)}</tbody></table></div><h3 className="m-section-title">Cronograma pactado</h3><ScheduleTable sale={sale} showStatus /><p className="m-preview-policy">TEA compensatoria {decimal(sale.annualRate).toFixed(7)}% · TEA moratoria {decimal(sale.annualLateRate).toFixed(7)}% · Base comercial 30E/360.</p><div className="m-dialog-actions"><button className="m-button" onClick={onClose}>Cerrar detalle</button></div></AuthDialog>;
}

export function ScheduleTable({ sale, showStatus = false }: { sale: Pick<Sale, "schedule" | "id" | "currency">; showStatus?: boolean }) {
  const currency = (v: Parameters<typeof formatCurrency>[0]) => formatCurrency(v, sale.currency);
  const { data } = useMerchant();
  return <div className="m-table-scroll"><table className="m-table m-schedule"><thead><tr><th>N° CUOTA</th><th>FECHA VENCIMIENTO</th><th>SALDO INICIAL</th><th>INTERÉS COMPENSATORIO</th><th>AMORTIZACIÓN CAPITAL</th><th>IMPORTE CUOTA</th><th>SALDO FINAL</th>{showStatus && <th>ESTADO</th>}</tr></thead><tbody>{sale.schedule.map((row) => <tr key={row.number}><td><span className="m-number">{row.number}</span></td><td><strong>{dateLabel(row.dueDate)}</strong></td><td>{currency(row.opening)}</td><td>{currency(row.interest)}</td><td>{currency(row.capital)}</td><td><strong>{currency(row.amount)}</strong></td><td className={row.closing === "0.00" ? "m-green" : ""}>{currency(row.closing)}</td>{showStatus && <td><Badge tone={data?.obligations.find((item) => item.saleId === sale.id && item.number === row.number)?.paid ? "green" : "blue"}>{data?.obligations.find((item) => item.saleId === sale.id && item.number === row.number)?.paid ? "Pagada" : "Pendiente"}</Badge></td>}</tr>)}</tbody><tfoot><tr><td colSpan={3}>TOTALES</td><td>{currency(sum(sale.schedule.map((row) => row.interest)))}</td><td>{currency(sum(sale.schedule.map((row) => row.capital)))}</td><td><strong>{currency(sum(sale.schedule.map((row) => row.amount)))}</strong></td><td className="m-green">{currency("0.00")}</td>{showStatus && <td />}</tr></tfoot></table></div>;
}
