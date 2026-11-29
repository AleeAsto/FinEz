"use client";

import { useState, type FormEvent } from "react";
import { AlertTriangle, Building2, Check, LoaderCircle, ShieldAlert } from "lucide-react";
import { AuthDialog, Field, focusError } from "@/modules/auth/presentation/auth-ui";
import { businessTypes, fieldErrors, storeSchema } from "@/modules/auth/application/validation";
import type { BusinessRegistration, BusinessUpdateInput } from "../domain/administration";
import { businessAdministrationService } from "../application/administration-service";

export type BusinessAction = "summary" | "edit" | "deactivate";

const statusLabel = { ACTIVE: "Activo", INACTIVE: "Inactivo", PENDING_APPROVAL: "Pendiente de activación" };
const formatDate = (value?: string | null) => value ? new Date(value).toLocaleString("es-PE", { timeZone: "America/Lima", dateStyle: "medium", timeStyle: "short" }) : "No registrado";

export function BusinessActionDialog({ action, registration, onClose, onSaved }: {
  action: BusinessAction;
  registration: BusinessRegistration;
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
}) {
  const { store, owner } = registration;
  const [draft, setDraft] = useState<BusinessUpdateInput>({ commercialName: store.commercialName, legalName: store.legalName, ruc: store.ruc, businessType: store.businessType, phone: store.phone, address: store.address, currency: store.currency });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const change = (field: keyof BusinessUpdateInput, value: string) => setDraft((previous) => ({ ...previous, [field]: value }));

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (pending) return;
    const parsed = storeSchema.safeParse(draft);
    if (!parsed.success) { const next = fieldErrors(parsed.error); setErrors(next); focusError(next, "edit-"); return; }
    setPending(true); setErrors({}); setError("");
    try { await businessAdministrationService.updateStore(store.id, parsed.data); await onSaved(`Los datos de ${parsed.data.commercialName} se actualizaron correctamente.`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudieron guardar los cambios."); }
    finally { setPending(false); }
  }

  async function deactivate() {
    if (pending) return;
    setPending(true); setError("");
    try { await businessAdministrationService.deactivateStore(store.id); await onSaved(`${store.commercialName} se desactivó. Sus datos se conservan y puedes volver a activarlo.`); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo desactivar el negocio."); }
    finally { setPending(false); }
  }

  return <AuthDialog
    title={action === "summary" ? "Resumen del negocio" : action === "edit" ? "Editar negocio" : "¿Desactivar establecimiento comercial?"}
    className={action === "deactivate" ? "admin-deactivate-dialog" : "admin-business-dialog"}
    onClose={() => { if (!pending) onClose(); }}
  >
    <div className="admin-dialog-business"><span className="admin-store-icon"><Building2 size={20} /></span><div><strong>{store.commercialName}</strong><small>{store.ruc ? `RUC: ${store.ruc}` : "RUC no registrado"}</small></div><span className={`admin-status admin-status-${store.status.toLowerCase()}`}>{statusLabel[store.status]}</span></div>
    {action === "summary" && <>
      <dl className="admin-summary-grid">
        <div><dt>Nombre comercial</dt><dd>{store.commercialName}</dd></div><div><dt>Razón social</dt><dd>{store.legalName || "No registrada"}</dd></div>
        <div><dt>Giro comercial</dt><dd>{store.businessType}</dd></div><div><dt>Moneda</dt><dd>Soles peruanos (PEN - S/)</dd></div>
        <div><dt>Teléfono del negocio</dt><dd>{store.phone}</dd></div><div><dt>Dirección comercial</dt><dd>{store.address || "No registrada"}</dd></div>
        <div><dt>Administrador responsable</dt><dd>{owner.firstName} {owner.lastName}</dd></div><div><dt>Correo del administrador</dt><dd>{owner.email}</dd></div>
        <div><dt>Solicitud recibida</dt><dd>{formatDate(registration.requestedAt)}</dd></div><div><dt>Última activación</dt><dd>{formatDate(registration.activatedAt)}</dd></div>
        {registration.deactivatedAt && <div><dt>Última desactivación</dt><dd>{formatDate(registration.deactivatedAt)}</dd></div>}
        {registration.updatedAt && <div><dt>Última edición</dt><dd>{formatDate(registration.updatedAt)}</dd></div>}
      </dl>
      <div className="admin-dialog-footer"><button type="button" className="admin-button" onClick={onClose}>Cerrar resumen</button></div>
    </>}
    {action === "edit" && <form noValidate onSubmit={save} aria-busy={pending}><fieldset disabled={pending} className="admin-create-fields">
      <div className="auth-grid"><Field id="edit-commercialName" hint="Nombre con el que se identifica el establecimiento." label="Nombre comercial" required maxLength={120} value={draft.commercialName} onChange={(event) => change("commercialName", event.target.value)} error={errors.commercialName} /><Field id="edit-legalName" hint="Razón social registrada, si corresponde." label="Razón social" optional maxLength={160} value={draft.legalName} onChange={(event) => change("legalName", event.target.value)} error={errors.legalName} /></div>
      <div className="auth-grid"><Field id="edit-ruc" hint="Documento de 11 dígitos. No se valida con SUNAT en esta demostración." label="RUC (11 dígitos)" optional inputMode="numeric" maxLength={11} value={draft.ruc} onChange={(event) => change("ruc", event.target.value.replace(/\D/g, ""))} error={errors.ruc} /><div className="auth-field"><label htmlFor="edit-businessType">Giro comercial<span className="auth-required"> *</span></label><select id="edit-businessType" required value={draft.businessType} onChange={(event) => change("businessType", event.target.value)} aria-invalid={!!errors.businessType} aria-describedby={errors.businessType ? "edit-businessType-error" : undefined}>{businessTypes.map((type) => <option key={type}>{type}</option>)}</select>{errors.businessType && <p id="edit-businessType-error" className="auth-field-error">{errors.businessType}</p>}</div></div>
      <div className="auth-grid"><Field id="edit-phone" hint="Teléfono de contacto de 7 a 9 dígitos, sin el prefijo +51." label="Teléfono del negocio" required type="tel" value={draft.phone} onChange={(event) => change("phone", event.target.value)} error={errors.phone} /><Field id="edit-currency" hint="Moneda predeterminada del negocio." label="Moneda predeterminada" value="Soles peruanos (PEN - S/)" readOnly /></div>
      <Field id="edit-address" hint="Dirección del local comercial." label="Dirección comercial" optional maxLength={240} value={draft.address} onChange={(event) => change("address", event.target.value)} error={errors.address} />
      <div className="admin-edit-owner"><strong>Administrador responsable</strong><p>{owner.firstName} {owner.lastName} · {owner.email}</p></div>
      {error && <p role="alert" className="auth-error">{error}</p>}
      <div className="admin-dialog-footer"><button type="button" className="auth-secondary" onClick={onClose}>Cancelar</button><button type="submit" className="admin-button">{pending ? <LoaderCircle size={16} className="auth-spin" /> : <Check size={16} />}{pending ? "Guardando…" : "Guardar cambios"}</button></div>
    </fieldset></form>}
    {action === "deactivate" && <>
      <div className="admin-deactivate-owner"><span>ADMINISTRADOR ASIGNADO</span><strong>{owner.firstName} {owner.lastName}</strong><small>{owner.email}</small></div>
      <div className="admin-deactivate-warning"><ShieldAlert size={21} /><p>El administrador del negocio y sus clientes no podrán iniciar sesión mientras el establecimiento esté inactivo. Los datos y registros del negocio se conservarán.</p></div>
      {error && <p role="alert" className="auth-error">{error}</p>}
      <div className="admin-dialog-footer"><button type="button" className="auth-secondary" disabled={pending} onClick={onClose}>Cancelar</button><button type="button" className="admin-danger-button" disabled={pending} onClick={() => void deactivate()}>{pending ? <LoaderCircle size={16} className="auth-spin" /> : <AlertTriangle size={16} />}{pending ? "Desactivando…" : "Confirmar desactivación"}</button></div>
    </>}
  </AuthDialog>;
}
