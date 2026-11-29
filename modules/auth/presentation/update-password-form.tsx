"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api-client";
import { passwordSchema } from "../application/validation";
import { AuthFrame, PasswordField } from "./auth-ui";
import { useAuth } from "./auth-provider";

export function UpdatePasswordForm() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const { setSession } = useAuth();
  async function submit(event: FormEvent) {
    event.preventDefault(); if (pending) return;
    const parsed = passwordSchema.safeParse(password);
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    if (confirmation !== password) { setError("Las contraseñas no coinciden."); return; }
    setPending(true); setError("");
    try {
      await apiRequest("/api/auth/password", "POST", { password });
      setPassword(""); setConfirmation("");
      setSession(null);
      router.replace("/login?password=updated"); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo actualizar la contraseña."); }
    finally { setPending(false); }
  }
  return <AuthFrame><h1>Actualizar contraseña</h1><p className="auth-description">Elige tu nueva contraseña. Después deberás iniciar sesión nuevamente.</p><form className="auth-form" onSubmit={submit}>
    <fieldset disabled={pending}><PasswordField name="new-password" label="Nueva contraseña" autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} hint="Usa al menos 8 caracteres, mayúsculas, minúsculas y números." />
      <PasswordField name="confirm-password" label="Confirmar contraseña" autoComplete="new-password" required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} hint="Repite exactamente la nueva contraseña." />
      {error && <p role="alert" className="auth-error">{error}</p>}<button className="auth-primary" disabled={pending}>{pending ? "Guardando…" : "Guardar contraseña"}</button>
    </fieldset></form></AuthFrame>;
}
