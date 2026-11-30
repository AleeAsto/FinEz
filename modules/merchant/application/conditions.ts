import type { CreditConditions, Customer } from "../domain/models";
import { annualEffective } from "../domain/finance";

export const emptyConditions: CreditConditions = {
  currency: "PEN", credit_limit: "", max_installments: 1, cutoff_day: 10, cutoff_time: "23:59", payment_day: 25,
  comp_rate_type: "EFFECTIVE", comp_rate_value: "0", comp_period_days: 360, comp_capitalization_days: null,
  mora_rate_type: "EFFECTIVE", mora_rate_value: "0", mora_period_days: 360, mora_capitalization_days: null,
};
export function normalizeConditions(value: CreditConditions): CreditConditions {
  return { ...value, max_installments: Number(value.max_installments), cutoff_day: Number(value.cutoff_day), payment_day: Number(value.payment_day),
    cutoff_time: value.cutoff_time.slice(0, 5), comp_period_days: Number(value.comp_period_days), mora_period_days: Number(value.mora_period_days),
    comp_capitalization_days: value.comp_capitalization_days == null ? null : Number(value.comp_capitalization_days),
    mora_capitalization_days: value.mora_capitalization_days == null ? null : Number(value.mora_capitalization_days) };
}
export function customerWithConditions(customer: Omit<Customer, "id">, conditions: CreditConditions): Omit<Customer, "id"> {
  let annualRate = customer.annualRate, annualLateRate = customer.annualLateRate;
  try { annualRate = annualEffective(conditions.comp_rate_type, conditions.comp_rate_value, conditions.comp_period_days, conditions.comp_capitalization_days).mul(100).toFixed(12); } catch {}
  try { annualLateRate = annualEffective(conditions.mora_rate_type, conditions.mora_rate_value, conditions.mora_period_days, conditions.mora_capitalization_days).mul(100).toFixed(12); } catch {}
  return { ...customer, conditions, currency: conditions.currency, limit: conditions.credit_limit, maxInstallments: conditions.max_installments,
    cutDay: conditions.cutoff_day, cutoffTime: conditions.cutoff_time, payDay: conditions.payment_day, annualRate, annualLateRate };
}
export const periodLabel = (days: number | null) => days == null ? "No aplica" : ({ 1: "Diaria", 30: "Mensual", 60: "Bimestral", 90: "Trimestral", 180: "Semestral", 360: "Anual" }[days] ?? `${days} días`);
