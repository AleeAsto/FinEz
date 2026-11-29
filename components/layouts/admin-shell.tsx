"use client";

import { BusinessSelector } from "./business-selector";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";
import { LogOut, Menu, Network, Search, ShieldCheck, Store, UserRound, UserRoundCog, X } from "lucide-react";
import { useAuth } from "@/modules/auth/presentation/auth-provider";

const AdminSearchContext = createContext<{ search: string; setSearch: (value: string) => void }>({ search: "", setSearch: () => {} });
export const useAdminSearch = () => useContext(AdminSearchContext);

export function AdminShell({ children }: { children: ReactNode }) {
  const { session, logout } = useAuth();
  const pathname = usePathname();
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  return <AdminSearchContext value={{ search, setSearch }}><div className="admin-workspace">
    {menuOpen && <button type="button" className="admin-menu-backdrop" onClick={() => setMenuOpen(false)} aria-label="Cerrar menú" />}
    <aside className={`admin-sidebar ${menuOpen ? "is-open" : ""}`} aria-label="Administración global">
      <Link href="/admin/negocios" className="admin-brand"><span><Network size={23} /></span><strong>FinEz</strong></Link>
      <span className="admin-role">ADMINISTRACIÓN GLOBAL</span>
      <div className="admin-environment"><ShieldCheck size={17} /><span><small>ENTORNO</small>Panel Plataforma</span></div>
      <BusinessSelector /><nav aria-label="Navegación de administración"><Link href="/admin/negocios" aria-current={pathname === "/admin/negocios" ? "page" : undefined} onClick={() => setMenuOpen(false)}><Store size={18} />Negocios registrados</Link><Link href="/admin/cuenta" aria-current={pathname === "/admin/cuenta" ? "page" : undefined} onClick={() => setMenuOpen(false)}><UserRoundCog size={18} />Mi cuenta</Link></nav>
      <button type="button" className="admin-logout" onClick={() => void logout()}><LogOut size={18} />Cerrar sesión</button>
    </aside>
    <div className="admin-main-column"><header className="admin-header"><button type="button" className="admin-menu-toggle" aria-label={menuOpen ? "Cerrar menú de administración" : "Abrir menú de administración"} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button><div className="admin-global-search"><Search size={17} /><input type="search" aria-label="Búsqueda global de negocios" placeholder="Buscar negocios, RUC, o comercios…" value={search} onChange={(event) => setSearch(event.target.value)} /></div><Link href="/admin/cuenta" className="admin-user"><span><strong>{`${session?.user.firstName} ${session?.user.lastName}`}</strong><small>Superadministrador</small></span><i><UserRound size={17} /></i></Link></header><main className="admin-content">{children}</main></div>
  </div></AdminSearchContext>;
}
