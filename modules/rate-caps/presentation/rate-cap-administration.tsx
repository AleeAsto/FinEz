"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { AuthDialog, Field, FieldHelp } from "@/modules/auth/presentation/auth-ui";
import { dateLabel, decimal, today } from "@/modules/merchant/domain/finance";
import { capStatus, percentage, rateCapFormSchema, rateCapService, type RateCap } from "../application/rate-cap-service";

function RateCapForm({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const [draft, setDraft] = useState({ currency: "PEN", valid_from: "", valid_until: "", compensatoryPercent: "", source_url: "", source_reference: "", published_at: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  function change(key: keyof typeof draft, value: string) {
    setDraft((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => {
      const next = { ...previous };
      delete next[key];
      return next;
    });
    setError("");
  }
  const moratory = /^\d{1,3}(\.\d{1,12})?$/.test(draft.compensatoryPercent) ? decimal(draft.compensatoryPercent).mul("0.15").toString() : "";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError("");
    const result = rateCapFormSchema.safeParse(draft);
    const nextErrors: Record<string, string> = {};
    if (!result.success) {
      for (const issue of result.error.issues) nextErrors[String(issue.path[0])] ??= issue.message;
      setErrors(nextErrors);
      document.getElementById(`cap-${Object.keys(nextErrors)[0]}`)?.focus();
      return;
    }
    setErrors({}); setPending(true);
    try {
      const { id } = await rateCapService.create(result.data);
      onCreated(id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo registrar el tope.");
    } finally { setPending(false); }
  }

  return <AuthDialog title="Registrar tope de tasas" className="admin-business-dialog" onClose={() => { if (!pending) onClose(); }}>
    <p>Los máximos se aplican a todos los negocios según la moneda y la fecha. Registra los valores de la publicación correspondiente.</p>
    <form onSubmit={submit} noValidate aria-busy={pending}><fieldset disabled={pending} className="admin-create-fields">
      <div className="auth-grid">
        <div className="auth-field"><div className="auth-field-label"><label htmlFor="cap-currency">Moneda<span className="auth-required"> *</span></label><FieldHelp id="cap-currency-hint" label="Moneda" text="El tope solo se aplica a créditos de esta moneda." /></div><select id="cap-currency" value={draft.currency} onChange={(e) => change("currency", e.target.value)} aria-describedby="cap-currency-hint"><option value="PEN">Soles (PEN)</option><option value="USD">Dólares (USD)</option></select></div>
        <Field id="cap-published_at" label="Fecha de publicación" hint="Fecha del documento de origen, si está disponible." optional type="date" value={draft.published_at} onChange={(e) => change("published_at", e.target.value)} error={errors.published_at} />
      </div>
      <div className="auth-grid">
        <Field id="cap-valid_from" label="Vigente desde" hint="Primer día incluido en esta vigencia, según fecha de Lima." required type="date" value={draft.valid_from} onChange={(e) => change("valid_from", e.target.value)} error={errors.valid_from} />
        <Field id="cap-valid_until" label="Vigente hasta (sin incluir)" hint="Primer día en que deja de aplicarse. Para cubrir hasta el 30 de abril, indica 1 de mayo. No debe superponerse con otra vigencia de la misma moneda." required type="date" value={draft.valid_until} onChange={(e) => change("valid_until", e.target.value)} error={errors.valid_until} />
      </div>
      <div className="auth-grid">
        <Field id="cap-compensatoryPercent" label="Máximo compensatorio (% TEA)" hint="Porcentaje anual máximo de la fuente. Ingresa 114.13 para representar 114.13 %." required type="number" min="0" max="999.999999999999" step="any" value={draft.compensatoryPercent} onChange={(e) => change("compensatoryPercent", e.target.value)} error={errors.compensatoryPercent} />
        <Field id="cap-moratory" label="Máximo moratorio (% TEA)" hint="Se calcula como el 15 % del máximo compensatorio, según el modelo del proyecto. No es el 15 % de la tasa pactada con el cliente." readOnly value={moratory} />
      </div>
      <Field id="cap-source_reference" label="Documento o publicación de origen" hint="Identifica la publicación y el periodo que sustenta estos máximos." required maxLength={160} value={draft.source_reference} onChange={(e) => change("source_reference", e.target.value)} error={errors.source_reference} />
      <Field id="cap-source_url" label="Enlace a la fuente" hint="URL HTTPS del documento que permite comprobar los valores y su vigencia." required type="url" value={draft.source_url} onChange={(e) => change("source_url", e.target.value)} error={errors.source_url} />
      <p className="auth-hint">Revisa moneda, fechas y fuente antes de guardar. Las vigencias se conservan como historial para las condiciones y ventas que las utilizan.</p>
      {error && <p role="alert" className="auth-error">{error}</p>}
      <div className="admin-create-footer"><button type="button" className="auth-secondary" onClick={onClose}>Cancelar</button><button type="submit" className="admin-button">{pending ? "Guardando…" : "Registrar tope"}</button></div>
    </fieldset></form>
  </AuthDialog>;
}

export function RateCapAdministration({ readOnly = false }: { readOnly?: boolean }) {
  const [caps, setCaps] = useState<RateCap[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [creating, setCreating] = useState(false);
  const [date, setDate] = useState("");

  useEffect(() => {
    let current = true;
    async function load() {
      try {
        const rows = await rateCapService.list();
        if (current) { setCaps(rows); setDate(today()); }
      } catch (cause) { if (current) setError(cause instanceof Error ? cause.message : "No se pudieron cargar los topes."); }
      finally { if (current) setLoading(false); }
    }
    void load();
    return () => { current = false; };
  }, []);

  async function refresh() {
    setLoading(true); setError("");
    try { setCaps(await rateCapService.list()); setDate(today()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudieron cargar los topes."); }
    finally { setLoading(false); }
  }

  function created() {
    setCreating(false);
    setNotice("Tope registrado. Los negocios podrán utilizarlo durante su vigencia para validar las tasas de clientes y ventas.");
    void refresh();
  }

  return <section className="admin-rate-caps">
    {!readOnly && <p className="admin-breadcrumb">ADMINISTRACIÓN <span>/</span> <b>Topes de tasas</b></p>}
    <div className="admin-title-row"><div>{readOnly ? <h2 className="admin-page-title">Topes de tasas</h2> : <h1 className="admin-page-title">Topes de tasas</h1>}<p className="admin-page-description">Máximos por moneda y vigencia para todos los negocios de la plataforma.</p>{readOnly && <p className="admin-page-description">El administrador global registra estos límites. Las tasas pactadas con tus clientes deben estar dentro de ellos.</p>}</div>{!readOnly && <button type="button" className="admin-button" onClick={() => setCreating(true)}><Plus size={16} />Registrar tope</button>}</div>
    {notice && <p role="status" className="admin-notice">{notice}</p>}
    {error && <p role="alert" className="auth-error">{error}</p>}
    {!loading && !error && <p className="admin-cap-summary">{["PEN", "USD"].map((currency) => <span key={currency}>{currency}: <strong>{caps.some((cap) => cap.currency === currency && capStatus(cap, date) === "Vigente") ? "Tope vigente registrado" : "Sin tope vigente"}</strong></span>)}</p>}
    <div className="admin-table-panel"><div className="admin-table-heading"><h2>Historial de vigencias <span>{caps.length}</span></h2><button type="button" className="admin-button" disabled={loading} onClick={() => void refresh()}><RefreshCw size={14} />Actualizar</button></div>
      <div className="admin-table-scroll" tabIndex={0} aria-label="Historial de topes por moneda" aria-busy={loading}><table className="admin-cap-table"><thead><tr><th scope="col">Moneda</th><th scope="col">Vigencia</th><th scope="col">Compensatorio</th><th scope="col">Moratorio</th><th scope="col">Estado</th><th scope="col">Fuente</th></tr></thead><tbody>
        {loading ? <tr><td colSpan={6} role="status">Cargando topes…</td></tr> : error ? <tr><td colSpan={6}>No se pudo consultar el historial. Usa Actualizar para reintentar.</td></tr> : !caps.length ? <tr><td colSpan={6}>No hay topes registrados. {readOnly ? "Solicita al administrador global que registre una vigencia para tu moneda." : "Registra la primera vigencia para habilitar el guardado de condiciones crediticias."}</td></tr> : caps.map((cap) => <tr key={cap.id}>
          <td>{cap.currency === "PEN" ? "Soles (PEN)" : "Dólares (USD)"}</td><td>{dateLabel(cap.valid_from)} → {dateLabel(cap.valid_until)}<small>Fecha final sin incluir</small></td><td>{percentage(cap.max_compensatory_tea)} % TEA</td><td>{percentage(cap.max_moratory_tea)} % TEA</td><td><span className={`admin-status ${capStatus(cap, date) === "Vigente" ? "admin-status-active" : "admin-status-pending_approval"}`}>{capStatus(cap, date)}</span></td><td><a href={cap.source_url} target="_blank" rel="noopener noreferrer">{cap.source_reference}</a>{cap.published_at && <small>Publicación: {dateLabel(cap.published_at)}</small>}</td>
        </tr>)}
      </tbody></table></div>
    </div>
    {!readOnly && creating && <RateCapForm onClose={() => setCreating(false)} onCreated={created} />}
  </section>;
}
