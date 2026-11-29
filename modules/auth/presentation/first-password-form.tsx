"use client";

import { useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/api-client";
import { firstPasswordSchema, fieldErrors } from "../application/validation";
import { sessionHome, type AuthSession } from "../domain/auth";
import { useAuth } from "./auth-provider";
import { AuthFrame, PasswordField, focusError } from "./auth-ui";

export function FirstPasswordForm() {
  const { session, logout } = useAuth();
  const [draft, setDraft] = useState({ currentPassword: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (pending) return;
    const result = firstPasswordSchema.safeParse(draft);
    if (!result.success) { const next = fieldErrors(result.error); setErrors(next); focusError(next, "first-"); return; }
    setPending(true); setError(""); setErrors({});
    try {
      const next = await apiRequest<AuthSession>("/api/auth/first-password", "POST", result.data);
      window.location.replace(sessionHome(next));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo cambiar la contraseña."); }
    finally { setPending(false); }
  }
  return <AuthFrame><h1>Elige tu contraseña personal</h1><p className="auth-description">Antes de consultar tus negocios, reemplaza la contraseña provisional que te entregó la tienda.</p>{session && <p className="auth-hint">Cuenta: {session.user.email}</p>}
    <form className="auth-form" noValidate onSubmit={submit}><fieldset disabled={pending}>
      <PasswordField id="first-currentPassword" label="Contraseña provisional" hint="La contraseña que te entregó el negocio. Si un intento anterior cambió la contraseña, usa la nueva." required autoComplete="current-password" value={draft.currentPassword} onChange={(e) => setDraft({ ...draft, currentPassword: e.target.value })} error={errors.currentPassword} />
      <PasswordField id="first-password" label="Contraseña nueva" hint="Al menos 8 caracteres con mayúscula, minúscula y número. Debe ser distinta de la provisional." required autoComplete="new-password" value={draft.password} onChange={(e) => setDraft({ ...draft, password: e.target.value })} error={errors.password} />
      <PasswordField id="first-confirmPassword" label="Confirma tu contraseña nueva" hint="Repite la nueva contraseña." required autoComplete="new-password" value={draft.confirmPassword} onChange={(e) => setDraft({ ...draft, confirmPassword: e.target.value })} error={errors.confirmPassword} />
      {error && <p role="alert" className="auth-error">{error}</p>}<button className="auth-primary" type="submit">{pending ? "Guardando…" : "Guardar y entrar"}</button>
    </fieldset></form><button className="auth-secondary" type="button" disabled={pending} onClick={() => void logout()}>Cerrar sesión</button>
  </AuthFrame>;
}
