"use client";
import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { FieldHelp } from "@/modules/auth/presentation/auth-ui";
import { FigmaIcon } from "@/components/ui/figma-icon";
import { useAuth } from "@/modules/auth/presentation/auth-provider";
import { apiRequest } from "@/lib/api-client";
import { sessionHome, type AuthSession } from "@/modules/auth/domain/auth";

export function BusinessSelector({ compact = false }: { compact?: boolean }) {
  const { session, setSession } = useAuth();
  const helpId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  async function select(id: string) {
    setPending(true); setError("");
    try {
      const next = await apiRequest<AuthSession>("/api/auth/context", "POST", { id });
      setSession(next); router.replace(sessionHome(next)); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo cambiar de contexto."); }
    finally { setPending(false); }
  }
  return <div className={compact ? "c-business-selector" : "px-3 py-2"}>
    <label className={compact ? "c-business-control" : "relative block rounded-lg bg-soft p-2 shadow-panel"}>
      {compact && <FigmaIcon name="portalHeaderStore" />}
      <span className={compact ? "sr-only" : "block text-[11px] leading-[14px] font-bold tracking-[0.55px] text-muted uppercase"}>Contexto activo</span>
      <select aria-label="Negocio activo" aria-describedby={helpId} value={session?.activeContextId ?? ""} disabled={pending || !session?.contexts.length} onChange={(event) => void select(event.target.value)} className="block w-full cursor-pointer appearance-none bg-transparent pr-5 text-sm leading-5 font-semibold text-foreground">
        {!session?.contexts.length && <option value="">Sin contextos habilitados</option>}
        {session?.contexts.map((context) => <option key={context.id} value={context.id}>{context.role === "SYSTEM_ADMIN" ? "Administración global" : context.store?.commercialName + " · " + (context.role === "STORE_ADMIN" ? "Administrador" : "Cliente")}</option>)}
      </select>
      <span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2"><FigmaIcon name={compact ? "portalChevron" : "selector"} /></span>
    </label>
    <FieldHelp id={helpId} label="Negocio activo" text="Elige uno de tus contextos autorizados. Cada negocio conserva sus propios clientes y operaciones." />
    {error && <p role="alert" className="auth-error">{error}</p>}
  </div>;
}
