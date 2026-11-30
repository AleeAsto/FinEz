"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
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
  const [session, updateSession] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const revision = useRef(0);
  const signingOut = useRef(false);
  const authChannel = useRef<BroadcastChannel | null>(null);
  const setSession = useCallback((next: AuthSession | null) => {
    // Explicit login/context changes supersede any pending session restoration.
    revision.current += 1;
    updateSession(next);
  }, []);
  useEffect(() => {
    let active = true;
    async function restore() {
      if (signingOut.current) return;
      const requestRevision = ++revision.current;
      const isCurrent = () => active && !signingOut.current && requestRevision === revision.current;
      try { const restored = await authService.restoreSession(); if (isCurrent()) { updateSession(restored); setError(""); } }
      catch (cause) { if (isCurrent()) { updateSession(null); setError(cause instanceof Error ? cause.message : "No se pudo verificar la sesión."); } }
      finally { if (isCurrent()) setReady(true); }
    }
    function signedOut() {
      signingOut.current = true;
      revision.current += 1;
      updateSession(null); setReady(false); setError("");
      // Discard protected RSC/router cache and remount with the cleared cookies.
      window.location.replace("/login");
    }
    void restore();
    const channel = new BroadcastChannel("finez-auth");
    authChannel.current = channel;
    channel.onmessage = (event) => { if (event.data === "logout") signedOut(); else void restore(); };
    window.addEventListener("focus", restore);
    const timer = window.setInterval(restore, 60_000);
    return () => { active = false; authChannel.current = null; channel.close(); window.clearInterval(timer); window.removeEventListener("focus", restore); };
  }, []);
  const logout = useCallback(async () => {
    if (signingOut.current) return;
    signingOut.current = true;
    revision.current += 1;
    try {
      await authService.logout(); updateSession(null); setReady(false); setError("");
      authChannel.current?.postMessage("logout");
      window.location.replace("/login");
    } catch (cause) { signingOut.current = false; setError(cause instanceof Error ? cause.message : "No se pudo cerrar la sesión."); }
  }, []);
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
    else if (session.mustChangePassword || !session.activeContextId || session.user.role !== role) router.replace(sessionHome(session));
  }, [session, ready, role, router]);
  if (!ready || !session || session.mustChangePassword || !session.activeContextId || session.user.role !== role) return <main className="auth-loading" role="status">Preparando tu espacio…</main>;
  return children;
}
