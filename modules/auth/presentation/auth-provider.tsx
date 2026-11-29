"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { authService } from "../application/auth-service";
import { sessionHome, type AuthSession, type UserRole } from "../domain/auth";

interface AuthContextValue {
  session: AuthSession | null;
  ready: boolean;
  setSession: (session: AuthSession | null) => void;
  logout: () => Promise<void>;
}
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  useEffect(() => {
    let active = true;
    async function restore() {
      try { const restored = await authService.restoreSession(); if (active) { setSession(restored); setError(""); } }
      catch (cause) { if (active) { setSession(null); setError(cause instanceof Error ? cause.message : "No se pudo verificar la sesión."); } }
      finally { if (active) setReady(true); }
    }
    void restore();
    const channel = new BroadcastChannel("finez-auth");
    channel.onmessage = restore;
    window.addEventListener("focus", restore);
    const timer = window.setInterval(restore, 60_000);
    return () => { active = false; channel.close(); window.clearInterval(timer); window.removeEventListener("focus", restore); };
  }, []);
  const logout = useCallback(async () => {
    try {
      await authService.logout(); setSession(null); setError("");
      const channel = new BroadcastChannel("finez-auth"); channel.postMessage("logout"); channel.close();
      router.replace("/login"); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo cerrar la sesión."); }
  }, [router]);
  return <AuthContext value={{ session, ready, setSession, logout }}>{error && <p role="alert" className="auth-error">{error}</p>}{children}</AuthContext>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("AuthProvider is required.");
  return context;
}

// UX-only guard. Real authorization must also be enforced by the backend.
export function AuthGuard({ role, children }: { role: UserRole; children: ReactNode }) {
  const { session, ready } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!ready) return;
    if (!session) router.replace("/login");
    else if (!session.activeContextId || session.user.role !== role) router.replace(sessionHome(session));
  }, [session, ready, role, router]);
  if (!ready || !session || !session.activeContextId || session.user.role !== role) return <main className="auth-loading" role="status">Preparando tu espacio…</main>;
  return children;
}
