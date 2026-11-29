"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, Banknote, CheckCircle2, ChevronLeft, ChevronRight, Eye, Info, ListFilter, LoaderCircle, PauseCircle, Pencil, Plus, RefreshCw, Search, Shapes, Store, X } from "lucide-react";
import { useAdminSearch } from "@/components/layouts/admin-shell";
import { businessAdministrationService } from "../application/administration-service";
import type { BusinessRegistration } from "../domain/administration";
import { AdminBusinessForm } from "./admin-business-form";
import { BusinessActionDialog, type BusinessAction } from "./business-action-dialog";

const PAGE_SIZE = 5;
const normalize = (value: string) => value.trim().toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function BusinessAdministration() {
  const { search: globalSearch } = useAdminSearch();
  const [registrations, setRegistrations] = useState<BusinessRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [businessType, setBusinessType] = useState("ALL");
  const [applied, setApplied] = useState({ query: "", filter: "ALL", businessType: "ALL" });
  const [page, setPage] = useState(1);
  const [updated, setUpdated] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [selection, setSelection] = useState<{ action: BusinessAction; registration: BusinessRegistration } | null>(null);

  useEffect(() => {
    let current = true;
    async function load() {
      try {
        const result = await businessAdministrationService.listRegistrations();
        if (current) { setRegistrations(result); setError(""); setUpdated(new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", timeZone: "America/Lima" })); }
      } catch (cause) { if (current) setError(cause instanceof Error ? cause.message : "No se pudieron cargar los negocios."); }
      finally { if (current) setLoading(false); }
    }
    void load();
    const onStorage = (event: StorageEvent) => { if (event.key === null || ["finez.demo.registrations.v1", "finez.demo.primary-business.v1"].includes(event.key)) void load(); };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", load);
    return () => { current = false; window.removeEventListener("storage", onStorage); window.removeEventListener("focus", load); };
  }, []);

  async function refresh() {
    setLoading(true); setError("");
    try {
      setRegistrations(await businessAdministrationService.listRegistrations());
      setUpdated(new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", timeZone: "America/Lima" }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudieron cargar los negocios."); }
    finally { setLoading(false); }
  }

  async function activate(registration: BusinessRegistration) {
    if (activating) return;
    setActivating(registration.store.id); setError(""); setNotice("");
    try {
      await businessAdministrationService.activateStore(registration.store.id);
      setRegistrations(await businessAdministrationService.listRegistrations());
      setNotice(`${registration.store.commercialName} está activo. ${registration.owner.email} ya puede iniciar sesión con su contraseña de registro.`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo activar el negocio."); }
    finally { setActivating(null); }
  }

  const pending = registrations.filter((item) => item.store.status === "PENDING_APPROVAL").length;
  const active = registrations.filter((item) => item.store.status === "ACTIVE").length;
  const inactive = registrations.filter((item) => item.store.status === "INACTIVE").length;
  const percentage = (value: number) => registrations.length ? `${(value / registrations.length * 100).toFixed(1)}%` : "0%";
  const visible = registrations.map((registration, index) => ({ ...registration, code: `NEG-${String(index + 1).padStart(3, "0")}` })).filter(({ store, owner }) => {
    const text = normalize(`${store.commercialName} ${store.ruc} ${owner.firstName} ${owner.lastName} ${owner.email}`);
    return (applied.filter === "ALL" || store.status === applied.filter) && (applied.businessType === "ALL" || store.businessType === applied.businessType) && text.includes(normalize(applied.query)) && text.includes(normalize(globalSearch));
  });
  const pages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const offset = (currentPage - 1) * PAGE_SIZE;
  const rows = visible.slice(offset, offset + PAGE_SIZE);
  const pageStart = Math.max(1, Math.min(currentPage - 2, pages - 4));
  const pageNumbers = Array.from({ length: Math.min(5, pages) }, (_, index) => pageStart + index);

  function clearFilters() {
    setQuery(""); setFilter("ALL"); setBusinessType("ALL");
    setApplied({ query: "", filter: "ALL", businessType: "ALL" }); setPage(1);
  }

  return <section className="admin-businesses" aria-busy={loading}>
    <div className="admin-breadcrumb">SUPERVISIÓN CENTRAL <span>• <b>FinEz Perú Hub</b></span></div>
    <div className="admin-title-row"><div><h1 className="admin-page-title">Negocios registrados</h1><p className="admin-page-description">Administra los establecimientos habilitados en FinEz.</p></div><button type="button" className="admin-button" onClick={() => setCreateOpen(true)}><Plus size={18} />Nuevo negocio</button></div>
    <div className="admin-statistics">
      <section className="admin-stat admin-stat-total" aria-label="Total de negocios registrados"><span className="admin-stat-icon"><Store size={23} /></span><h2>TOTAL DE NEGOCIOS REGISTRADOS</h2><div className="admin-stat-number">{loading ? "—" : registrations.length}<small>establecimientos</small></div><p><span className="admin-country-badge">Nacional • PE</span> Datos de la plataforma</p></section>
      <section className="admin-stat admin-stat-active" aria-label="Negocios activos"><span className="admin-stat-icon"><BadgeCheck size={24} /></span><h2>NEGOCIOS ACTIVOS</h2><div className="admin-stat-number">{loading ? "—" : active}<small className="admin-percent">● {percentage(active)} operativos</small></div><p>Emisión de créditos<br />y gestión comercial</p></section>
      <section className="admin-stat admin-stat-inactive" aria-label="Negocios inactivos"><span className="admin-stat-icon"><PauseCircle size={24} /></span><h2>NEGOCIOS INACTIVOS</h2><div className="admin-stat-number">{loading ? "—" : inactive}<small className="admin-percent">● {percentage(inactive)} suspendidos</small></div><p>{pending > 0 ? <><span className="admin-pending-count">{pending} {pending === 1 ? "solicitud pendiente" : "solicitudes pendientes"}</span><br />de activación</> : <>Cuentas congeladas o<br />en revisión</>}</p></section>
    </div>
    <form className="admin-filter-bar" onSubmit={(event) => { event.preventDefault(); setApplied({ query, filter, businessType }); setPage(1); }}>
      <div className="admin-filter-search"><Search size={18} /><input type="search" aria-label="Buscar negocio" placeholder="Buscar por nombre comercial, RUC o administrador…" value={query} onChange={(event) => setQuery(event.target.value)} />{query && <button type="button" aria-label="Limpiar búsqueda" onClick={() => { setQuery(""); setApplied((previous) => ({ ...previous, query: "" })); setPage(1); }}><X size={16} /></button>}</div>
      <label className="admin-filter-select"><Shapes size={16} /><select aria-label="Giro comercial" value={businessType} onChange={(event) => setBusinessType(event.target.value)}><option value="ALL">Todos los giros</option>{[...new Set(registrations.map((item) => item.store.businessType))].sort().map((type) => <option key={type}>{type}</option>)}</select></label>
      <label className="admin-filter-select"><Banknote size={16} /><select aria-label="Estado del negocio" value={filter} onChange={(event) => setFilter(event.target.value)}><option value="ALL">Todos los estados</option><option value="PENDING_APPROVAL">Pendientes</option><option value="ACTIVE">Activos</option><option value="INACTIVE">Inactivos</option></select></label>
      <button type="submit" className="admin-button admin-filter-button"><ListFilter size={16} />Filtrar</button><button type="button" className="admin-reset" aria-label="Restablecer filtros y actualizar" title="Restablecer filtros y actualizar" disabled={loading || !!activating} onClick={() => { clearFilters(); void refresh(); }}><RefreshCw size={16} className={loading ? "auth-spin" : ""} /></button>
    </form>
    {error && <p role="alert" className="auth-error">{error}</p>}
    {notice && <p role="status" className="admin-notice"><CheckCircle2 size={17} />{notice}</p>}
    <section className="admin-table-panel" aria-labelledby="admin-table-title"><div className="admin-table-heading"><h2 id="admin-table-title">Comercios Afiliados <span>{rows.length} registros mostrados</span></h2><p><RefreshCw size={13} />{updated ? `Actualizado a las ${updated}` : "Cargando registros…"}</p></div>
      <div className="admin-table-scroll" tabIndex={0} role="region" aria-label="Tabla de negocios registrados"><table className="admin-business-table"><thead><tr><th scope="col">CÓDIGO</th><th scope="col">NOMBRE COMERCIAL</th><th scope="col">RUC</th><th scope="col">GIRO COMERCIAL</th><th scope="col">ADMINISTRADOR RESPONSABLE</th><th scope="col">CORREO ADMINISTRADOR</th><th scope="col">ESTADO</th><th scope="col">ACCIONES</th></tr></thead><tbody>
        {loading ? <tr><td colSpan={8} className="admin-table-empty" role="status">Cargando negocios…</td></tr> : rows.length === 0 ? <tr><td colSpan={8} className="admin-table-empty">No hay negocios que coincidan con los filtros.</td></tr> : rows.map((registration) => {
          const { store, owner, code } = registration;
          return <tr key={store.id} aria-label={`Negocio ${store.commercialName}`}><td><span className="admin-code">{code}</span></td><td><div className="admin-store-cell"><span className="admin-store-icon"><Store size={17} /></span><div><strong>{store.commercialName}</strong><small>{store.address || "Dirección no registrada"}</small></div></div></td><td>{store.ruc || "No registrado"}</td><td><span className="admin-category"><Shapes size={11} />{store.businessType}</span></td><td className="admin-owner-name">{owner.firstName} {owner.lastName}</td><td className="admin-owner-email">{owner.email}</td><td><span className={`admin-status admin-status-${store.status.toLowerCase()}`}>{store.status === "ACTIVE" ? "Activo" : store.status === "INACTIVE" ? "Inactivo" : "Pendiente"}</span></td><td><div className="admin-row-actions"><button type="button" className="admin-icon-action" title="Visualizar resumen" aria-label={`Visualizar resumen de ${store.commercialName}`} disabled={!!activating} onClick={() => setSelection({ action: "summary", registration })}><Eye size={15} /></button><button type="button" className="admin-icon-action" title="Editar negocio" aria-label={`Editar ${store.commercialName}`} disabled={!!activating} onClick={() => setSelection({ action: "edit", registration })}><Pencil size={15} /></button>{store.status === "ACTIVE" ? <button type="button" className="admin-text-action danger" disabled={!!activating} onClick={() => setSelection({ action: "deactivate", registration })}>Desactivar</button> : <button type="button" className="admin-text-action success" aria-label="Activar negocio" disabled={!!activating} onClick={() => void activate(registration)}>{activating === store.id ? <LoaderCircle size={13} className="auth-spin" /> : "Activar"}</button>}</div></td></tr>;
        })}
      </tbody></table></div>
      <div className="admin-table-footer"><p>Mostrando <strong>{visible.length ? offset + 1 : 0} – {offset + rows.length}</strong> de <strong>{visible.length}</strong> negocios registrados</p><nav aria-label="Paginación de negocios"><button type="button" onClick={() => setPage(currentPage - 1)} disabled={currentPage === 1}><ChevronLeft size={13} />Anterior</button>{pageNumbers.map((number) => <button type="button" key={number} className={number === currentPage ? "current" : ""} aria-current={number === currentPage ? "page" : undefined} aria-label={`Página ${number}`} onClick={() => setPage(number)}>{number}</button>)}<button type="button" onClick={() => setPage(currentPage + 1)} disabled={currentPage === pages}>Siguiente<ChevronRight size={13} /></button></nav></div>
    </section>
    <div className="admin-bottom-note"><Info size={20} /><p>Los comercios registrados gestionan sus créditos en soles (S/), con las condiciones y tasas pactadas para cada cliente.</p><span>ENTORNO DE DEMOSTRACIÓN <i /></span></div>
    {createOpen && <AdminBusinessForm onClose={() => setCreateOpen(false)} onCreated={async () => { setCreateOpen(false); clearFilters(); await refresh(); setNotice("Negocio registrado y activado. Su administrador ya puede iniciar sesión."); }} />}
    {selection && <BusinessActionDialog key={`${selection.action}-${selection.registration.store.id}`} action={selection.action} registration={selection.registration} onClose={() => setSelection(null)} onSaved={async (message) => { setSelection(null); await refresh(); setNotice(message); }} />}
  </section>;
}
