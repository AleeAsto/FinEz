"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { authService } from "../application/auth-service";
import { roleHome, type AuthSession, type UserRole } from "../domain/auth";

interface AuthContextValue {
  session: AuthSession | null;
  ready: boolean;
  setSession: (session: AuthSession) => void;
  logout: () => Promise<void>;
}
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();
  useEffect(() => {
    let active = true;
    async function restore() {
      try { const restored = await authService.restoreSession(); if (active) setSession(restored); }
      catch { if (active) setSession(null); }
      finally { if (active) setReady(true); }
    }
    void restore();
    const onStorage = (event: StorageEvent) => { if (event.key === null || ["finez.demo.session.v1", "finez.demo.registrations.v1", "finez.demo.primary-business.v1"].includes(event.key)) void restore(); };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", restore);
    return () => { active = false; window.removeEventListener("storage", onStorage); window.removeEventListener("focus", restore); };
  }, []);
  useEffect(() => {
    if (!session) return;
    const timeout = window.setTimeout(() => { void authService.logout().finally(() => setSession(null)); }, Math.max(0, session.expiresAt - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [session]);
  const logout = useCallback(async () => {
    await authService.logout(); setSession(null); router.replace("/login");
  }, [router]);
  return <AuthContext value={{ session, ready, setSession, logout }}>{children}</AuthContext>;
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
    else if (session.user.role !== role) router.replace(roleHome[session.user.role]);
  }, [session, ready, role, router]);
  if (!ready || !session || session.user.role !== role) return <main className="auth-loading" role="status">Preparando tu espacio…</main>;
  return children;
}
