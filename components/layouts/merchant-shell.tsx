"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { Header } from "@/components/layouts/header";
import { Sidebar } from "@/components/layouts/sidebar";

export function MerchantShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (menuOpen) menu.current?.showModal();
    else menu.current?.close();
  }, [menuOpen]);

  return (
    <div className="merchant-workspace min-h-dvh">
      <a href="#contenido" className="sr-only fixed top-2 left-2 z-50 rounded-lg bg-primary p-3 text-white focus:not-sr-only">Saltar al contenido</a>
      <aside aria-label="Menú del negocio" className="fixed inset-y-0 left-0 z-30 hidden w-(--sidebar-width) lg:block"><Sidebar onNavigate={() => setMenuOpen(false)} /></aside>
      <dialog ref={menu} aria-label="Menú del negocio" onCancel={() => setMenuOpen(false)} onClose={() => setMenuOpen(false)} onClick={(event) => { if (event.target === event.currentTarget) setMenuOpen(false); }} className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-transparent backdrop:bg-foreground/30">
        <div className="relative h-full w-(--sidebar-width)">
          <Sidebar onNavigate={() => setMenuOpen(false)} />
          <button type="button" autoFocus aria-label="Cerrar menú" onClick={() => setMenuOpen(false)} className="absolute top-4 left-[calc(var(--sidebar-width)+12px)] rounded-lg bg-surface p-2 shadow-panel"><X size={20} aria-hidden="true" /></button>
        </div>
      </dialog>
      <div className="min-w-0 lg:ml-(--sidebar-width)">
        <Header onOpenMenu={() => setMenuOpen(true)} />
        <main id="contenido" tabIndex={-1} className="merchant-content mx-auto max-w-360 p-4 outline-none sm:p-8">{children}</main>
      </div>
    </div>
  );
}
