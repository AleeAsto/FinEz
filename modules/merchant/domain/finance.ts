import Decimal from "decimal.js";
import type { Customer, Money, Obligation, Sale, SaleItem, SaleMode, Workspace } from "./models";

// Informe (4), section 6.1: cash price, 30E/360 and HALF_UP.
const D = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_UP });
export const decimal = (value: Decimal.Value) => new D(value);
export const money = (value: Decimal.Value): Money => new D(value).toFixed(2);
export const sum = (values: Decimal.Value[]) => values.reduce<Decimal>((total, value) => total.plus(value), new D(0));
export const currency = (value: Decimal.Value, code = "PEN") => `${code === "USD" ? "US$" : "S/"} ${new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(new D(value).toNumber())}`;
export function annualEffective(kind: "NOMINAL" | "EFFECTIVE", value: string, period: number, capitalization: number | null) {
  const periods = [1, 30, 60, 90, 180, 360]; const rate = decimal(value);
  if (!rate.isFinite() || rate.isNegative() || !periods.includes(period)) throw new Error("Tasa o periodo inválido.");
  if (kind === "EFFECTIVE" && capitalization === null) return rate.plus(1).pow(decimal(360).div(period)).minus(1);
  if (kind === "NOMINAL" && capitalization !== null && periods.includes(capitalization) && capitalization <= period && period % capitalization === 0) {
    return rate.div(decimal(period).div(capitalization)).plus(1).pow(decimal(360).div(capitalization)).minus(1);
  }
  throw new Error("Capitalización incompatible con el tipo o periodo de tasa.");
}
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
export const dateLabel = (value: string) => value ? value.split("-").reverse().join("/") : "—";
export function dateInMonth(year: number, month: number, day: number) {
  const last = new Date(Date.UTC(year, month + 1, 0));
  return `${last.getUTCFullYear()}-${String(last.getUTCMonth() + 1).padStart(2, "0")}-${String(Math.min(day, last.getUTCDate())).padStart(2, "0")}`;
}
export function addMonths(date: string, count: number, day?: number) {
  const [year, month, currentDay] = date.split("-").map(Number);
  return dateInMonth(year, month - 1 + count, day ?? currentDay);
}
export function shiftDate(date: string, days: number) { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); }
export function commercialDays(from: string, to: string) {
  const [y1, m1, d1] = from.split("-").map(Number); const [y2, m2, d2] = to.split("-").map(Number);
  return Math.max(0, 360 * (y2 - y1) + 30 * (m2 - m1) + Math.min(d2, 30) - Math.min(d1, 30));
}
export function calendarDays(from: string, to: string) { return Math.max(0, Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86400000)); }
export function cycle(date: string, cutDay: number, payDay: number, purchaseTime = "00:00", cutoffTime = "23:59") {
  let cut = dateInMonth(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, cutDay);
  if (date > cut || (date === cut && purchaseTime > cutoffTime)) cut = addMonths(cut, 1, cutDay);
  let due = dateInMonth(Number(cut.slice(0, 4)), Number(cut.slice(5, 7)) - 1, payDay);
  if (due <= cut) due = addMonths(due, 1, payDay);
  return { cutDate: cut, baseDueDate: due };
}
export function simulateSale(customer: Customer, items: SaleItem[], downPayment: string, mode: SaleMode, installments: number, date: string, purchaseTime = "00:00"): Omit<Sale, "id" | "code" | "customerId"> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T12:00:00Z`)) || new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10) !== date) throw new Error("Selecciona una fecha de compra válida.");
  if (!items.length || items.some((item) => !Number.isFinite(item.quantity) || item.quantity <= 0 || !/^\d{1,7}(\.\d{1,3})?$/.test(String(item.quantity)))) throw new Error("Agrega artículos con cantidades mayores a cero y hasta tres decimales.");
  const total = sum(items.map((item) => decimal(item.cashPrice).mul(item.quantity).toDecimalPlaces(2))).toDecimalPlaces(2);
  const initial = decimal(downPayment || 0);
  if (!initial.isFinite() || initial.isNegative() || initial.gte(total)) throw new Error("La inicial debe ser menor al importe de la compra y no puede ser negativa.");
  if (mode === "INSTALLMENTS" && (!Number.isInteger(installments) || installments < 1 || installments > customer.maxInstallments)) throw new Error("El número de cuotas supera las condiciones del cliente.");
  const principal = total.minus(initial).toDecimalPlaces(2);
  const { cutDate, baseDueDate } = cycle(date, customer.cutDay, customer.payDay, purchaseTime, customer.cutoffTime);
  const rate = decimal(customer.annualRate).div(100);
  const graceDays = commercialDays(date, baseDueDate);
  const accrued = principal.mul(rate.plus(1).pow(decimal(graceDays).div(360))).minus(principal).toDecimalPlaces(2);
  const committed = mode === "SINGLE" ? principal : principal.plus(accrued);
  const schedule: Sale["schedule"] = [];
  if (mode === "SINGLE") schedule.push({ number: 1, dueDate: baseDueDate, opening: money(principal), interest: money(accrued), capital: money(principal), amount: money(principal.plus(accrued)), closing: "0.00" });
  else {
    const monthly = rate.plus(1).pow(decimal(1).div(12)).minus(1);
    const fixed = monthly.isZero() ? committed.div(installments) : committed.mul(monthly).div(decimal(1).minus(monthly.plus(1).pow(-installments)));
    if (fixed.toDecimalPlaces(2).lte(0)) throw new Error("Reduce el número de cuotas para que cada pago sea mayor a cero.");
    let balance = committed;
    for (let i = 1; i <= installments; i++) {
      const interest = balance.mul(monthly).toDecimalPlaces(2);
      const amount = i === installments ? balance.plus(interest) : fixed.toDecimalPlaces(2);
      const capital = amount.minus(interest);
      const closing = balance.minus(capital).toDecimalPlaces(2);
      schedule.push({ number: i, dueDate: addMonths(baseDueDate, i, customer.payDay), opening: money(balance), interest: money(interest), capital: money(capital), amount: money(amount), closing: money(closing) });
      balance = closing;
    }
  }
  return { currency: customer.currency ?? "PEN", date, mode, items, total: money(total), downPayment: money(initial), principal: money(principal), graceInterest: mode === "SINGLE" ? "0.00" : money(accrued), committed: money(committed), annualRate: customer.annualRate, annualLateRate: customer.annualLateRate, cutDate, baseDueDate, graceDays, schedule };
}
export function capitalPending(workspace: Workspace, customerId: string) { return sum(workspace.obligations.filter((item) => item.customerId === customerId && !item.paid).map((item) => item.capital)); }
export function availableCredit(workspace: Workspace, customer: Customer) { return decimal(customer.limit).minus(capitalPending(workspace, customer.id)); }
export function obligationState(obligation: Obligation, date = today()) { return obligation.paid ? "PAID" : obligation.dueDate < date ? "OVERDUE" : obligation.dueDate === date ? "TODAY" : "PENDING"; }
export function settle(obligation: Obligation, date: string) {
  const days = commercialDays(obligation.dueDate, date);
  const original = decimal(obligation.amount);
  const lateInterest = original.mul(decimal(obligation.annualLateRate).div(100).plus(1).pow(decimal(days).div(360)).minus(1)).toDecimalPlaces(2);
  const extraInterest = original.mul(decimal(obligation.annualRate).div(100).plus(1).pow(decimal(days).div(360)).minus(1)).toDecimalPlaces(2);
  return { capital: obligation.capital, ordinaryInterest: obligation.interest, lateInterest: money(lateInterest), extraInterest: money(extraInterest), amount: money(original.plus(lateInterest).plus(extraInterest)), days };
}
// Settle all unpaid obligations of the customer up to the selected due cycle together.
export function paymentGroup(workspace: Workspace, selected: Obligation, date: string) {
  const obligations = workspace.obligations.filter((item) => item.customerId === selected.customerId && !item.paid && item.dueDate <= date);
  const rows = obligations.map((obligation) => ({ obligation, ...settle(obligation, date) }));
  return { rows, capital: money(sum(rows.map((row) => row.capital))), ordinaryInterest: money(sum(rows.map((row) => row.ordinaryInterest))), extraInterest: money(sum(rows.map((row) => row.extraInterest))), lateInterest: money(sum(rows.map((row) => row.lateInterest))), amount: money(sum(rows.map((row) => row.amount))) };
}
