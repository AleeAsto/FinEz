"use client";

import { useId, useState, type ReactNode, type SelectHTMLAttributes } from "react";
import { Field, FieldHelp } from "@/modules/auth/presentation/auth-ui";
import { annualEffective, decimal } from "../domain/finance";
import type { CreditConditions } from "../domain/models";
import { periodLabel } from "../application/conditions";

export function SelectField({ id, label, hint, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { id: string; label: string; hint: string; children: ReactNode }) {
  return <div className="auth-field"><div className="auth-field-label"><label htmlFor={id}>{label}</label><FieldHelp id={`${id}-hint`} label={label} text={hint} /></div><select {...props} id={id} aria-describedby={`${id}-hint`}>{children}</select></div>;
}
export function HelpSelect({ label, hint, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint: string; children: ReactNode }) {
  const id = useId();
  return <span className="m-help-select"><select {...props} aria-label={label} aria-describedby={`${id}-hint`}>{children}</select><FieldHelp id={`${id}-hint`} label={label} text={hint} /></span>;
}
export function ControlHelp({ id, label, text }: { id: string; label: string; text: string }) { return <FieldHelp id={`${id}-hint`} label={label} text={text} />; }
const periods = [1, 30, 60, 90, 180, 360];
function RateValue({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  const [text, setText] = useState(() => decimal(value || 0).mul(100).toFixed());
  return <Field id={id} label="Valor porcentual (%)" hint="Porcentaje referido al periodo elegido. Se convierte a TEA para comprobar el tope." required type="number" min="0" step="0.0000001" value={text} onChange={(e) => { const value = e.target.value; setText(value); try { onChange(value === "" ? "" : decimal(value).div(100).toFixed()); } catch { onChange(""); } }} />;
}
export function ConditionsEditor({ value, onChange, section = "all", prefix = "conditions" }: { value: CreditConditions; onChange: (value: CreditConditions) => void; section?: "all" | "calendar" | "rates"; prefix?: string }) {
  const change = <K extends keyof CreditConditions>(key: K, next: CreditConditions[K]) => onChange({ ...value, [key]: next });
  return <>
    {section !== "rates" && <div className="m-form-grid">
      <SelectField id={`${prefix}-currency`} label="Moneda del crédito" hint="Moneda de las compras y pagos de la ficha. Cambiarla requiere no tener deuda pendiente." value={value.currency} onChange={(e) => change("currency", e.target.value as "PEN" | "USD")}><option value="PEN">Soles (PEN)</option><option value="USD">Dólares (USD)</option></SelectField>
      <Field id={`${prefix}-limit`} label="Límite de crédito" hint="Capital máximo pendiente. Reducirlo no elimina deuda ni libera capital." required type="number" min="0.01" step="0.01" value={value.credit_limit} onChange={(e) => change("credit_limit", e.target.value)} />
      <Field id={`${prefix}-installments`} label="Máximo de cuotas" hint="Plazo máximo de cada venta: entre 1 y 36 cuotas mensuales." required type="number" min="1" max="36" value={value.max_installments || ""} onChange={(e) => change("max_installments", Number(e.target.value))} />
      <Field id={`${prefix}-cut`} label="Día de corte" hint="Día mensual entre 1 y 30, distinto del día de pago. Los días inexistentes se ajustan al último día del mes." required type="number" min="1" max="30" value={value.cutoff_day || ""} onChange={(e) => change("cutoff_day", Number(e.target.value))} />
      <Field id={`${prefix}-time`} label="Hora de corte (Lima)" hint="Las compras hasta este instante pertenecen al ciclo; las posteriores pasan al siguiente." required type="time" value={value.cutoff_time} onChange={(e) => change("cutoff_time", e.target.value)} />
      <Field id={`${prefix}-pay`} label="Día de pago" hint="Entre 1 y 30, distinto del corte. Si es anterior al corte, vence en el mes siguiente." required type="number" min="1" max="30" value={value.payment_day || ""} onChange={(e) => change("payment_day", Number(e.target.value))} />
    </div>}
    {section !== "calendar" && (["comp", "mora"] as const).map((kind) => {
      const type = value[`${kind}_rate_type`], period = value[`${kind}_period_days`], capitalization = value[`${kind}_capitalization_days`];
      let tea: ReturnType<typeof decimal> | null = null;
      try { if (value[`${kind}_rate_value`] !== "") tea = annualEffective(type, value[`${kind}_rate_value`], period, capitalization); } catch {}
      return <section className="m-rate-editor" key={kind}><h3>{kind === "comp" ? "Tasa compensatoria" : "Tasa moratoria"}</h3><div className="m-form-grid">
        <SelectField id={`${prefix}-${kind}-type`} label="Tipo de tasa" hint="Nominal requiere frecuencia de capitalización; efectiva ya incluye la capitalización de su periodo." value={type} onChange={(e) => onChange({ ...value, [`${kind}_rate_type`]: e.target.value, [`${kind}_capitalization_days`]: e.target.value === "EFFECTIVE" ? null : 1 })}><option value="EFFECTIVE">Efectiva</option><option value="NOMINAL">Nominal</option></SelectField>
        <SelectField id={`${prefix}-${kind}-period`} label="Periodo de la tasa" hint="Periodo comercial al que corresponde el porcentaje ingresado. Año de 360 días y mes de 30." value={period} onChange={(e) => { const next = Number(e.target.value); onChange({ ...value, [`${kind}_period_days`]: next, [`${kind}_capitalization_days`]: type === "NOMINAL" ? Math.min(capitalization ?? 1, next) : null }); }}>{periods.map((p) => <option key={p} value={p}>{periodLabel(p)} ({p} días)</option>)}</SelectField>
        <RateValue id={`${prefix}-${kind}-value`} value={value[`${kind}_rate_value`]} onChange={(next) => change(`${kind}_rate_value`, next)} />
        <SelectField id={`${prefix}-${kind}-capitalization`} label="Capitalización" hint="Solo corresponde a tasas nominales. Debe ser compatible y no mayor al periodo de la tasa." disabled={type === "EFFECTIVE"} value={capitalization ?? ""} onChange={(e) => change(`${kind}_capitalization_days`, Number(e.target.value))}>{type === "EFFECTIVE" ? <option value="">No aplica (tasa efectiva)</option> : periods.filter((p) => p <= period && period % p === 0).map((p) => <option key={p} value={p}>{periodLabel(p)}</option>)}</SelectField>
      </div><div className="m-summary-three" aria-live="polite"><div><small>TEA equivalente</small><strong>{tea ? tea.mul(100).toFixed(7) + "%" : "—"}</strong></div><div><small>TEM equivalente</small><strong>{tea ? tea.plus(1).pow(decimal(30).div(360)).minus(1).mul(100).toFixed(7) + "%" : "—"}</strong></div><div><small>TED equivalente</small><strong>{tea ? tea.plus(1).pow(decimal(1).div(360)).minus(1).mul(100).toFixed(7) + "%" : "—"}</strong></div></div></section>;
    })}
  </>;
}
