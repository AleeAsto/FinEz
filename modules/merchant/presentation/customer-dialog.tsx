"use client";

import { useEffect, useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/api-client";
import { AuthDialog, Field, FieldHelp } from "@/modules/auth/presentation/auth-ui";
import type { CreditConditions, Customer, CustomerIdentity, CustomerSaveResult } from "../domain/models";
import { useMerchant } from "./merchant-provider";
import { merchantBackendMessage, merchantService } from "../application/merchant-service";
import { availableCredit, capitalPending, decimal, currency as formatCurrency } from "../domain/finance";

import { emptyConditions, normalizeConditions, customerWithConditions } from "../application/conditions";
import { conditionsSchema } from "../application/financial-validation";
import { ConditionsEditor } from "./conditions-editor";
import { CustomerActivity } from "./customer-activity";

const defaults: Omit<Customer, "id"> = { name: "", document: "", phone: "", email: "", active: true, limit: "", maxInstallments: 1, cutDay: 10, payDay: 25, annualRate: "0", annualLateRate: "0", note: "Condiciones de crédito", currency: "PEN", cutoffTime: "23:59", conditions: emptyConditions };
const editableCustomer = (customer: Omit<Customer, "id">) => ({
  ...customer, conditions: customer.conditions ? normalizeConditions(customer.conditions) : { ...emptyConditions, currency: customer.currency ?? "PEN", credit_limit: customer.limit, max_installments: customer.maxInstallments, cutoff_day: customer.cutDay, cutoff_time: customer.cutoffTime ?? "23:59", payment_day: customer.payDay, comp_rate_value: decimal(customer.annualRate).div(100).toFixed(), mora_rate_value: decimal(customer.annualLateRate).div(100).toFixed() }, annualRate: decimal(customer.annualRate).toFixed(), annualLateRate: decimal(customer.annualLateRate).toFixed(),
});

export function CustomerDialog({ customer: initialCustomer, detail: initialDetail, onClose }: { customer?: Customer; detail?: boolean; onClose: () => void }) {
  const { data, reload, canPersist } = useMerchant();
  const [customer, setCustomer] = useState(initialCustomer);
  const [detail, setDetail] = useState(initialDetail);
  const [draft, setDraft] = useState<Omit<Customer, "id">>(() => editableCustomer(initialCustomer ?? defaults));
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [identity, setIdentity] = useState<CustomerIdentity | null>(null);
  const [checkedDni, setCheckedDni] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [saved, setSaved] = useState<CustomerSaveResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [defaultsReady, setDefaultsReady] = useState(!!initialCustomer);
  const [defaultsError, setDefaultsError] = useState("");
  const [defaultsAttempt, setDefaultsAttempt] = useState(0);
  useEffect(() => {
    if (initialCustomer || customer || !data?.storeId) return;
    let active = true;
    apiRequest<CreditConditions[]>(`/api/finance/store_defaults?storeId=${data.storeId}`).then((rows) => {
      if (active) { const conditions = rows[0] ? normalizeConditions(rows[0]) : { ...emptyConditions }; setDraft((previous) => customerWithConditions(previous, conditions)); setDefaultsReady(true); setDefaultsError(""); }
    }).catch((e) => { if (active) setDefaultsError(e.message); });
    return () => { active = false; };
  }, [initialCustomer, customer, data?.storeId, defaultsAttempt]);
  const needsAccount = !customer?.portalLinked;
  const identified = !needsAccount || checkedDni === draft.document;
  const canDelete = customer && data && !data.sales.some((s) => s.customerId === customer.id)
    && !data.payments.some((p) => p.customerId === customer.id) && !data.statements?.some((s) => s.customer_id === customer.id);
  const currency = (v: Parameters<typeof formatCurrency>[0]) => formatCurrency(v, draft.currency);
  function change(field: keyof typeof draft, value: string | number) {
    setDraft((previous) => ({ ...previous, [field]: value })); setError("");
    if (field === "document") { setIdentity(null); setCheckedDni(""); setConfirmed(false); setRequestId(crypto.randomUUID()); }
  }
  async function lookup() {
    if (!data || pending) return;
    if (!/^\d{8}$/.test(draft.document)) { setError("Ingresa un DNI de ocho dígitos."); return; }
    setPending(true); setError("");
    try {
      const found = await apiRequest<CustomerIdentity>(`/api/customers?storeId=${encodeURIComponent(data.storeId)}&dni=${draft.document}`);
      const existing = data.customers.find((item) => item.id === found.customerId);
      if (existing) { setCustomer(existing); setDraft(editableCustomer(existing)); setDefaultsReady(true); }
      setDraft((previous) => ({ ...previous, name: found.name ?? previous.name, phone: found.phone ?? previous.phone, email: found.email ?? previous.email ?? "" }));
      setIdentity(found); setCheckedDni(draft.document); setConfirmed(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo buscar el DNI."); }
    finally { setPending(false); }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!data || pending) return;
    if (!identified || (needsAccount && !confirmed)) { setError("Busca el DNI y confirma la identidad del cliente antes de guardar."); return; }
    if (!draft.name.trim() || !/^\d{8}$/.test(draft.document) || !/^\d{7,9}$/.test(draft.phone)) { setError("Completa el nombre, DNI y teléfono de 7 a 9 dígitos."); return; }
    const conditions = conditionsSchema.safeParse(draft.conditions);
    if (!conditions.success) { setError(conditions.error.issues[0].message); return; }
    setPending(true); setError("");
    try {
      const result = await merchantService.saveCustomer(data.storeId, draft, customer?.id, needsAccount ? { requestId, identityConfirmed: confirmed } : undefined);
      setSaved(result); await reload();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo guardar el cliente."); }
    finally { setPending(false); }
  }
  async function copyCredentials() {
    if (!saved?.credentials) return;
    try { await navigator.clipboard.writeText(`FinEz\nCorreo: ${saved.credentials.email}\nContraseña provisional: ${saved.credentials.password}`); setCopied(true); }
    catch { setError("No se pudo copiar. Puedes seleccionar y copiar las credenciales manualmente."); }
  }
  async function deleteFile() {
    if (!data || !customer || pending) return;
    setPending(true); setError("");
    try { await apiRequest("/api/customers", "DELETE", { storeId: data.storeId, customerId: customer.id }); await reload(); onClose(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo eliminar la ficha."); }
    finally { setPending(false); }
  }

  return <AuthDialog className="m-wide-dialog" title={saved ? "Cliente guardado" : detail ? "Detalle del cliente" : customer ? "Editar cliente" : "Nuevo cliente"} onClose={() => { if (!pending) onClose(); }}>
    {saved ? <div className="space-y-4"><p>La ficha y sus condiciones quedaron guardadas en este negocio.</p>
      {saved.credentials ? <><p>Entrega estas credenciales al cliente. Tendrá que cambiar la contraseña antes de consultar su información.</p><dl className="m-detail-grid"><div><dt>Correo de acceso</dt><dd>{saved.credentials.email}</dd></div><div><dt>Contraseña provisional</dt><dd className="break-all font-mono select-all">{saved.credentials.password}</dd></div></dl><p className="auth-hint">Copia las credenciales antes de cerrar. No se guardan en el navegador ni se vuelven a mostrar al abrir la ficha.</p><button type="button" className="m-button outline" onClick={() => void copyCredentials()}>{copied ? "Credenciales copiadas" : "Copiar credenciales"}</button></> : <p>El cliente conserva su correo y contraseña. Al entrar, podrá seleccionar este negocio junto con los demás que tenga vinculados.</p>}
      {error && <p role="alert" className="m-error">{error}</p>}<div className="m-dialog-actions"><button type="button" disabled={pending} className="m-button" onClick={onClose}>Cerrar</button></div>
    </div> : deleting ? <><p>Se eliminará la ficha de {customer?.name} en este negocio. Su cuenta personal y las fichas de otros negocios se conservan.</p>{error && <p role="alert" className="m-error">{error}</p>}<div className="m-dialog-actions"><button type="button" disabled={pending} className="m-button secondary" onClick={() => setDeleting(false)}>Cancelar</button><button type="button" disabled={pending} className="m-button danger" onClick={() => void deleteFile()}>{pending ? "Eliminando…" : "Confirmar eliminación"}</button></div></> : detail && customer && data ? <>
      <div className="m-customer-summary"><strong>{customer.name}</strong><p>DNI {customer.document} · {customer.phone}</p><p>{customer.portalLinked ? "Cuenta vinculada al portal" : "Todavía no tiene acceso al portal"}</p></div>
      <div className="m-summary-three"><div><small>Límite aprobado</small><strong>{currency(customer.limit)}</strong></div><div><small>Capital pendiente</small><strong>{currency(capitalPending(data, customer.id))}</strong></div><div><small>Crédito disponible</small><strong>{currency(availableCredit(data, customer))}</strong></div></div>
      <dl className="m-detail-grid"><div><dt>Día de corte</dt><dd>{customer.cutDay} de cada mes, {customer.cutoffTime ?? "23:59"}</dd></div><div><dt>Día de pago</dt><dd>{customer.payDay} de cada mes</dd></div><div><dt>Tasa compensatoria</dt><dd>TEA {decimal(customer.annualRate).toFixed(7)}%</dd></div><div><dt>Tasa moratoria</dt><dd>TEA {decimal(customer.annualLateRate).toFixed(7)}%</dd></div><div><dt>Plazo máximo</dt><dd>{customer.maxInstallments} cuotas</dd></div><div><dt>Estado</dt><dd>{customer.active ? "Activo" : "Inactivo"}</dd></div></dl>
      <CustomerActivity customer={customer} />
      <div className="m-dialog-actions">{canDelete && <button type="button" className="m-button soft-danger" onClick={() => setDeleting(true)}>Eliminar ficha sin movimientos</button>}{!customer.portalLinked && customer.active && <button type="button" className="m-button outline" onClick={() => setDetail(false)}>Habilitar acceso al portal</button>}<button type="button" className="m-button" onClick={onClose}>Cerrar detalle</button></div>
    </> : <form onSubmit={save} noValidate><fieldset disabled={pending} className="m-form-grid">
      <Field id="customer-document" label="DNI" hint="Busca primero al cliente. Una cuenta personal puede tener una ficha independiente en cada negocio." required inputMode="numeric" maxLength={8} readOnly={!!customer} value={draft.document} onChange={(e) => change("document", e.target.value.replace(/\D/g, ""))} />
      {needsAccount && <div className="flex items-end"><button type="button" className="m-button outline" onClick={() => void lookup()}>{pending ? "Buscando…" : "Buscar DNI"}</button></div>}
      {identity && <p role="status" className="m-info m-span-all">{identity.customerId ? "Este DNI ya tiene una ficha en el negocio. Estás editando esa ficha." : identity.exists ? "Cuenta encontrada. Solo se crearán la ficha y las condiciones de este negocio; su contraseña no cambia." : "Cliente nuevo. Se creará su cuenta y una contraseña provisional."}</p>}
      {identified && <>
        <Field id="customer-name" label="Nombres y apellidos" hint="Comprueba que el nombre corresponde al DNI. Una cuenta existente conserva sus datos personales." required readOnly={!!(needsAccount && identity?.exists && identity.name?.trim())} maxLength={120} value={draft.name} onChange={(e) => change("name", e.target.value)} />
        <Field id="customer-phone" label="Teléfono" hint="Teléfono de contacto, de 7 a 9 dígitos sin prefijo del país." required readOnly={!!(needsAccount && identity?.exists && identity.phone)} type="tel" value={draft.phone} onChange={(e) => change("phone", e.target.value)} />
        {(!identity?.exists || customer?.portalLinked) && <Field id="customer-email" label="Correo de acceso" hint="Para una cuenta nueva, ingresa el correo del cliente. El correo de una cuenta vinculada no se cambia desde esta ficha." required type="email" readOnly={!!customer?.portalLinked} value={draft.email ?? ""} onChange={(e) => change("email", e.target.value)} />}
        <div className="m-span-all">{!defaultsReady && !defaultsError && <p role="status">Cargando condiciones predeterminadas…</p>}{defaultsError && <p className="m-error" role="alert">{defaultsError} <button type="button" className="m-button small outline" onClick={() => setDefaultsAttempt((n) => n + 1)}>Reintentar carga</button></p>}{defaultsReady && <><p className="m-info">Las condiciones se pactan para esta ficha. Las ventas anteriores conservan sus tasas y cronogramas. Cambiar moneda o calendario requiere no tener obligaciones pendientes; el calendario también queda protegido si ya cerró el corte mensual.</p><ConditionsEditor key={customer?.id ?? `new-${defaultsAttempt}`} prefix="customer" value={draft.conditions!} onChange={(conditions) => { setDraft((previous) => customerWithConditions(previous, conditions)); setError(""); }} /></>}</div>
        {needsAccount && <div className="m-span-all"><label className="auth-checkbox"><input type="checkbox" aria-describedby="identity-confirmation-hint" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />He comprobado el DNI y confirmo que los datos corresponden a este cliente.</label><FieldHelp id="identity-confirmation-hint" label="Comprobación de identidad" text="Comprueba presencialmente el DNI y los datos antes de asociar una cuenta al negocio." /></div>}
      </>}
      {error && <p role="alert" className="m-error m-span-all">{error}</p>}
      <div className="m-dialog-actions m-span-all"><button type="button" className="m-button secondary" onClick={onClose}>Cancelar</button><button type="submit" className="m-button" disabled={!canPersist || !identified || !defaultsReady || pending || (needsAccount && !confirmed)} title={!canPersist ? merchantBackendMessage : undefined}>{pending ? "Guardando…" : "Guardar cliente"}</button></div>
    </fieldset></form>}
  </AuthDialog>;
}
