"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { AuthDialog } from "@/modules/auth/presentation/auth-ui";
import { useMerchant } from "./merchant-provider";
import { capitalPending, currency, decimal, obligationState, today } from "../domain/finance";
import type { Customer, CustomerSaveResult } from "../domain/models";
import { merchantService } from "../application/merchant-service";
import { Badge, ConfirmDialogContent, EmptyRow, matches, PageHeading, Pagination, Progress, SearchBox, Tabs } from "./ui";
import { CustomerDialog } from "./customer-dialog";

export function CustomersPage() {
  const { data, reload } = useMerchant(); const [query, setQuery] = useState(""); const [filter, setFilter] = useState("ALL"); const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<{ customer?: Customer; detail?: boolean } | null>(null); const [toggle, setToggle] = useState<Customer | null>(null); const [pending, setPending] = useState(false); const [error, setError] = useState("");
  const [saved, setSaved] = useState<CustomerSaveResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [copyError, setCopyError] = useState("");
  async function copyCredentials() {
    if (!saved?.credentials) return;
    setCopyError("");
    try {
      await navigator.clipboard.writeText(`FinEz\nCorreo: ${saved.credentials.email}\nContraseña provisional: ${saved.credentials.password}`);
      setCopied(true);
    } catch { setCopyError("No se pudo copiar. Puedes seleccionar y copiar las credenciales manualmente."); }
  }
  if (!data) return null;
  const state = (customer: Customer) => !customer.active ? "INACTIVE" : data.obligations.some((item) => item.customerId === customer.id && obligationState(item) === "OVERDUE") ? "OVERDUE" : Math.abs(customer.cutDay - Number(today().slice(8))) <= 3 ? "NEAR" : "CURRENT";
  const rows = data.customers.filter((customer) => matches(query, customer.name, customer.document, customer.phone) && (filter === "ALL" || state(customer) === filter));
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / 4)));
  async function toggleCustomer() { if (!toggle || !data || pending) return; setPending(true); setError(""); try { await merchantService.toggleCustomer(data.storeId, toggle.id); await reload(); setToggle(null); } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo cambiar el estado."); } finally { setPending(false); } }
  return <div className="m-customers"><PageHeading title="Clientes" description="Gestiona tus clientes y sus condiciones de crédito"><button className="m-button" onClick={() => setDialog({})}><UserPlus size={18} />+ Nuevo cliente</button></PageHeading><div className="m-filter-panel"><SearchBox label="Buscar cliente" placeholder="Buscar por DNI, nombres o número…" value={query} onChange={(value) => { setQuery(value); setPage(1); }} /><Tabs label="Estado del cliente" value={filter} onChange={(value) => { setFilter(value); setPage(1); }} options={[{ value: "ALL", label: "Todos", count: data.customers.length }, { value: "CURRENT", label: "Al día", count: data.customers.filter((item) => state(item) === "CURRENT").length }, { value: "NEAR", label: "Corte próximo", count: data.customers.filter((item) => state(item) === "NEAR").length }, { value: "OVERDUE", label: "En mora", count: data.customers.filter((item) => state(item) === "OVERDUE").length }, { value: "INACTIVE", label: "Inactivos", count: data.customers.filter((item) => !item.active).length }]} /></div>
    {saveError && <p role="alert" className="m-error">{saveError}</p>}
    {saved?.credentials && <section className="m-panel space-y-4" aria-label="Credenciales del cliente">
      <h2>Acceso del cliente</h2>
      <p>Entrega estas credenciales al cliente. Tendrá que cambiar la contraseña antes de consultar su información.</p>
      <dl className="m-detail-grid"><div><dt>Correo de acceso</dt><dd>{saved.credentials.email}</dd></div><div><dt>Contraseña provisional</dt><dd className="break-all font-mono select-all">{saved.credentials.password}</dd></div></dl>
      <p className="auth-hint">Copia las credenciales antes de cerrar este aviso o salir de la página. No se guardan en el navegador ni se vuelven a mostrar al abrir la ficha.</p>
      {copyError && <p role="alert" className="m-error">{copyError}</p>}
      <div className="m-dialog-actions"><button type="button" className="m-button outline" onClick={() => void copyCredentials()}>{copied ? "Credenciales copiadas" : "Copiar credenciales"}</button><button type="button" className="m-button secondary" onClick={() => setSaved(null)}>Cerrar aviso</button></div>
    </section>}
    <section className="m-table-panel"><div className="m-table-scroll"><table className="m-table m-customer-table"><thead><tr><th>CLIENTE / DOCUMENTO</th><th>LÍMITE APROBADO</th><th>CONSUMO</th><th>ESTADO</th><th className="m-center">ACCIONES</th></tr></thead><tbody>{rows.length ? rows.slice((current - 1) * 4, current * 4).map((customer) => {
      const consumed = decimal(customer.limit).isZero() ? 0 : capitalPending(data, customer.id).div(customer.limit).mul(100).toNumber(); const status = state(customer);
      return <tr key={customer.id} aria-label={`Cliente ${customer.name}`}><td><strong>{customer.name}</strong><small>DNI / RUC {customer.document}</small><small>Cel. {customer.phone}</small></td><td><strong>{currency(customer.limit, customer.currency)}</strong><small>{customer.note}</small></td><td><div className="m-consumption"><span>{consumed.toFixed(1)}%</span><span>{consumed > 75 ? "Atención" : consumed === 0 ? "Totalmente libre" : "Moderado"}</span></div><Progress value={consumed} /></td><td><Badge tone={status === "OVERDUE" ? "red" : status === "NEAR" ? "amber" : status === "INACTIVE" ? "gray" : "green"}>● {status === "OVERDUE" ? "En mora" : status === "NEAR" ? "Corte próx." : status === "INACTIVE" ? "Inactivo" : "Al día"}</Badge></td><td><div className="m-row-actions"><button className="m-button small" onClick={() => setDialog({ customer, detail: true })}>Detalle</button><button className="m-button small outline" onClick={() => setDialog({ customer })}>Editar</button><button className={`m-button small ${customer.active ? "soft-danger" : "soft-success"}`} onClick={() => { setToggle(customer); setError(""); }}>{customer.active ? "Desactivar" : "Activar"}</button></div></td></tr>;
    }) : <EmptyRow columns={5}>No hay clientes que coincidan con la búsqueda.</EmptyRow>}</tbody></table></div><Pagination page={current} total={rows.length} size={4} onChange={setPage} noun="clientes registrados" /></section>
    {dialog && <CustomerDialog customer={dialog.customer} detail={dialog.detail} onSaved={(result, refreshError) => { setSaved(result); setCopied(false); setCopyError(""); setSaveError(refreshError ?? ""); setDialog(null); }} onClose={() => setDialog(null)} />}
    {toggle && <AuthDialog title={toggle.active ? "Desactivar cliente" : "Activar cliente"} onClose={() => { if (!pending) setToggle(null); }}>{error && <p role="alert" className="m-error">{error}</p>}<ConfirmDialogContent text={`${toggle.active ? "Desactivar" : "Activar"} a ${toggle.name}. Sus ventas y obligaciones se conservarán.`} pending={pending} onCancel={() => setToggle(null)} onConfirm={() => void toggleCustomer()} /></AuthDialog>}
  </div>;
}
