"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { BusinessSelector } from "@/components/layouts/business-selector";
import { FigmaIcon } from "@/components/ui/figma-icon";
import { useAuth } from "@/modules/auth/presentation/auth-provider";

export function CustomerShell({ children, name, document }: { children: ReactNode; name?: string; document?: string }) {
  const { session, logout } = useAuth();
  return <div className="c-shell">
    <a href="#customer-content" className="c-skip">Saltar al contenido</a>
    <header className="c-header"><div className="c-header-inner">
      <Link href="/portal" className="c-brand" aria-label="FinEz, mi cuenta"><span className="c-brand-symbol"><FigmaIcon name="portalBrand" /></span><span><strong>FinEz</strong><small>Portal de clientes</small></span></Link>
      <div className="c-header-actions"><BusinessSelector compact /><div className="c-identity"><div><strong>{name ?? `${session?.user.firstName ?? ""} ${session?.user.lastName ?? ""}`}</strong>{document && <small>DNI {document}</small>}</div><span className="c-avatar"><FigmaIcon name="avatar" /></span></div><button type="button" onClick={() => void logout()} className="c-logout"><FigmaIcon name="portalLogout" />Salir</button></div>
    </div></header>
    <main id="customer-content" className="c-content">{children}</main>
    <footer className="c-footer"><div>FinEz — Portal de consulta de clientes. Los registros y pagos son administrados directamente por el establecimiento comercial.</div></footer>
  </div>;
}
