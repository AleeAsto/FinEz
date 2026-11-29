"use client";

import { useRef, useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/api-client";
import { storeSchema, businessTypes, fieldErrors } from "@/modules/auth/application/validation";
import { AuthDialog, Field, FieldHelp, focusError } from "@/modules/auth/presentation/auth-ui";

export function RequestBusiness({ onSaved }: { onSaved?: () => void } = {}) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");
  return <div><button type="button" className="auth-secondary" onClick={() => setOpen(true)}>Registrar otro negocio</button>
    {notice && <p role="status" className="auth-info">{notice}</p>}
    {open && <RequestForm onClose={() => setOpen(false)} onSaved={() => { setOpen(false); setNotice("Solicitud registrada. El administrador global debe habilitar el nuevo negocio."); onSaved?.(); }} />}
  </div>;
}

function RequestForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [store, setStore] = useState({ commercialName: "", legalName: "", ruc: "", businessType: "", phone: "", address: "", currency: "PEN" as const });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const attempt = useRef<{ fingerprint: string; id: string } | null>(null);
  async function submit(event: FormEvent) {
    event.preventDefault(); if (pending) return;
    const parsed = storeSchema.safeParse(store);
    if (!parsed.success) { const next = fieldErrors(parsed.error); setErrors(next); focusError(next, "request-"); return; }
    const fingerprint = JSON.stringify(parsed.data);
    if (attempt.current?.fingerprint !== fingerprint) attempt.current = { fingerprint, id: crypto.randomUUID() };
    setPending(true); setError(""); setErrors({});
    try { await apiRequest("/api/businesses", "PUT", { store: parsed.data, requestId: attempt.current.id }); onSaved(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo registrar el negocio."); }
    finally { setPending(false); }
  }
  return <AuthDialog title="Registrar otro negocio" onClose={() => { if (!pending) onClose(); }}><p>El nuevo negocio se asociará a tu identidad actual y quedará pendiente de habilitación global.</p>
    <form onSubmit={submit} noValidate><fieldset disabled={pending}>
      <Field id="request-commercialName" label="Nombre comercial" hint="Nombre con el que se conoce el negocio." required value={store.commercialName} onChange={(event) => setStore({ ...store, commercialName: event.target.value })} error={errors.commercialName} />
      <Field id="request-legalName" label="Razón social" hint="Nombre legal, si corresponde." optional value={store.legalName} onChange={(event) => setStore({ ...store, legalName: event.target.value })} error={errors.legalName} />
      <Field id="request-ruc" label="RUC" hint="11 dígitos, único por negocio; puedes dejarlo vacío." optional inputMode="numeric" maxLength={11} value={store.ruc} onChange={(event) => setStore({ ...store, ruc: event.target.value })} error={errors.ruc} />
      <div className="auth-field"><div className="auth-field-label"><label htmlFor="request-businessType">Giro comercial</label><FieldHelp id="request-businessType-hint" label="Giro comercial" text="Selecciona la actividad principal del negocio." /></div><select id="request-businessType" aria-describedby="request-businessType-hint request-businessType-error" aria-invalid={!!errors.businessType} value={store.businessType} onChange={(event) => setStore({ ...store, businessType: event.target.value })}><option value="">Selecciona un giro</option>{businessTypes.map((type) => <option key={type}>{type}</option>)}</select>{errors.businessType && <p id="request-businessType-error" className="auth-field-error">{errors.businessType}</p>}</div>
      <Field id="request-phone" label="Teléfono del negocio" hint="De 7 a 9 dígitos, sin +51." required value={store.phone} onChange={(event) => setStore({ ...store, phone: event.target.value })} error={errors.phone} />
      <Field id="request-address" label="Dirección" hint="Ubicación del establecimiento, si corresponde." optional value={store.address} onChange={(event) => setStore({ ...store, address: event.target.value })} error={errors.address} />
      <Field id="request-currency" label="Moneda inicial" hint="El alta utiliza soles peruanos." readOnly value="PEN" />
      {error && <p role="alert" className="auth-error">{error}</p>}<button className="auth-primary" disabled={pending}>{pending ? "Registrando…" : "Solicitar alta"}</button>
    </fieldset></form>
  </AuthDialog>;
}
