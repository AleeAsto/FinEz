import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/ui/brand";

export function ReferenceShell({ children, role, home }: { children: ReactNode; role: string; home: string }) {
  return (
    <div className="min-h-dvh">
      <header className="flex min-h-(--header-height) flex-wrap items-center justify-between gap-4 bg-surface px-6 py-4 shadow-header sm:px-8">
        <Brand href={home} subtitle={role} />
        <Link href="/login" className="rounded-lg px-3 py-2 text-sm text-muted hover:bg-soft">Ir al inicio de sesión</Link>
      </header>
      <main className="mx-auto max-w-7xl space-y-6 p-6 sm:p-8">
        <p className="text-[11px] font-bold tracking-wide text-accent uppercase">{role}</p>
        {children}
      </main>
    </div>
  );
}
