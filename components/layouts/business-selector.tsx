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
  const selectId = `${helpId}-select`;
  const helpText = "Elige uno de tus contextos autorizados. Cada negocio conserva sus propios clientes y operaciones.";
  return <div className={`business-context ${compact ? "business-context--compact c-business-selector" : "business-context--sidebar"}`}>
    {!compact && <div className="business-context-caption"><label htmlFor={selectId}>Negocio activo</label><FieldHelp id={helpId} label="Negocio activo" text={helpText} /></div>}
    <div className={compact ? "business-context-control c-business-control" : "business-context-control"}>
      <FigmaIcon name={compact ? "portalHeaderStore" : "store"} />
      <select id={selectId} aria-label="Negocio activo" aria-describedby={helpId} aria-busy={pending} value={session?.activeContextId ?? ""} disabled={pending || (session?.contexts.length ?? 0) < 2} onChange={(event) => void select(event.target.value)}>
        {!session?.contexts.length && <option value="">Sin contextos habilitados</option>}
        {session?.contexts.map((context) => <option key={context.id} value={context.id} hidden={context.id === session?.activeContextId}>{context.role === "SYSTEM_ADMIN" ? "Administración global" : context.store?.commercialName + " · " + (context.role === "STORE_ADMIN" ? "Administrador" : "Cliente")}</option>)}
      </select>
      {compact && <FieldHelp id={helpId} label="Negocio activo" text={helpText} />}
    </div>
    {pending && <p className="business-context-status" role="status">Cambiando de negocio…</p>}
    {error && <p role="alert" className="auth-error">{error}</p>}
  </div>;
}
