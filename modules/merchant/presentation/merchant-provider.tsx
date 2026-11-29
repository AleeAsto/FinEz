"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/modules/auth/presentation/auth-provider";
import { merchantPersistenceAvailable, merchantService } from "../application/merchant-service";
import type { Workspace } from "../domain/models";

const MerchantContext = createContext<{ data: Workspace | null; error: string; reload: () => Promise<void>; canPersist: boolean } | null>(null);
export function useMerchant() {
  const value = useContext(MerchantContext);
  if (!value) throw new Error("MerchantProvider is required.");
  return value;
}

export function MerchantProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const storeId = session?.user.storeId;
  const contextKey = session ? session.user.id + ":" + session.activeContextId : "";
  const [state, setState] = useState<{ key: string; data: Workspace | null; error: string } | null>(null);
  useEffect(() => {
    if (!storeId) return;
    let active = true;
    async function read() {
      try {
        const data = await merchantService.load(storeId!);
        if (active) setState({ key: contextKey, data, error: "" });
      } catch (cause) {
        if (active) setState({ key: contextKey, data: null, error: cause instanceof Error ? cause.message : "No se pudieron cargar los datos." });
      }
    }
    void read();
    return () => { active = false; };
  }, [storeId, contextKey]);
  async function reload() {
    if (!storeId) return;
    const data = await merchantService.load(storeId);
    setState({ key: contextKey, data, error: "" });
  }
  if (!state || state.key !== contextKey) return <div className="m-loading" role="status">Preparando la información del negocio…</div>;
  if (state.error) return <section role="alert" className="m-error"><h1>No se pudo verificar el acceso</h1><p>{state.error}</p><button type="button" onClick={() => void reload().catch((cause) => setState({ key: contextKey, data: null, error: cause instanceof Error ? cause.message : "No se pudieron cargar los datos." }))}>Reintentar</button></section>;
  if (!state.data || state.data.storeId !== storeId) return <div role="alert" className="m-error">No se recibió información autorizada para este negocio.</div>;
  return <MerchantContext value={{ data: state.data, error: state.error, reload, canPersist: merchantPersistenceAvailable }}>
    {!merchantPersistenceAvailable && <p className="m-info" role="status">Vista previa con listas vacías. Puedes explorar las pantallas y formularios; el guardado de estos módulos aún no está habilitado.</p>}
    {children}
  </MerchantContext>;
}
