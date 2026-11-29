"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/modules/auth/presentation/auth-provider";
import { merchantService } from "../application/merchant-service";
import type { Workspace } from "../domain/models";

const MerchantContext = createContext<{ data: Workspace | null; error: string; reload: () => Promise<void> }>({ data: null, error: "", reload: async () => {} });
export const useMerchant = () => useContext(MerchantContext);

export function MerchantProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const storeId = session?.user.storeId;
  const [data, setData] = useState<Workspace | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!storeId) return;
    let active = true;
    async function read() {
      try { const result = await merchantService.load(storeId!); if (active) { setData(result); setError(""); } }
      catch (cause) { if (active) setError(cause instanceof Error ? cause.message : "No se pudieron cargar los datos."); }
    }
    void read();
    const storage = (event: StorageEvent) => { if (event.key === null || event.key === `finez.demo.merchant.v1.${storeId}`) void read(); };
    window.addEventListener("storage", storage);
    return () => { active = false; window.removeEventListener("storage", storage); };
  }, [storeId]);
  async function reload() {
    if (!storeId) return;
    const result = await merchantService.load(storeId); setData(result); setError("");
  }
  if (error) return <div role="alert" className="m-error">{error}<button type="button" onClick={() => void reload().catch((cause) => setError(cause.message))}>Reintentar</button></div>;
  if (!data || data.storeId !== storeId) return <div className="m-loading" role="status">Preparando la información del negocio…</div>;
  return <MerchantContext value={{ data, error, reload }}>{children}</MerchantContext>;
}
