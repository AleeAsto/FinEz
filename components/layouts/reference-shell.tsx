"use client";

import { BusinessSelector } from "./business-selector";
import type { ReactNode } from "react";
import { Brand } from "@/components/ui/brand";
import { useAuth } from "@/modules/auth/presentation/auth-provider";

export function ReferenceShell({ children, role, home }: { children: ReactNode; role: string; home: string }) {
  const { session, logout } = useAuth();
  return (
    <div className="min-h-dvh">
      <header className="flex min-h-(--header-height) flex-wrap items-center justify-between gap-4 bg-surface px-6 py-4 shadow-header sm:px-8">
        <Brand href={home} subtitle={role} />
        <div className="flex items-center gap-4 text-sm"><span>{session?.user.firstName} {session?.user.lastName}</span><button type="button" onClick={() => void logout()} className="cursor-pointer rounded-lg px-3 py-2 text-sm text-muted hover:bg-soft">Cerrar sesión</button></div>
      </header>
      <main className="mx-auto max-w-7xl space-y-6 p-6 sm:p-8">
        <p className="text-[11px] font-bold tracking-wide text-accent uppercase">{role}</p>
        <BusinessSelector />{children}
      </main>
    </div>
  );
}
