"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, BadgeCheck, IdCard, LoaderCircle } from "lucide-react";
import { authService } from "../application/auth-service";
import { fieldErrors, loginSchema } from "../application/validation";
import { sessionHome } from "../domain/auth";
import { useAuth } from "./auth-provider";
import { AuthFrame, Field, FieldHelp, focusError, PasswordField } from "./auth-ui";

export function LoginForm() {
  const router = useRouter();
  const query = useSearchParams();
  const confirmationError = query.get("confirmation") === "failed" ? "El enlace es inválido, venció o no se pudo verificar. Solicita un enlace nuevo." : "";
  const { session, ready, setSession } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  useEffect(() => { if (ready && session) router.replace(sessionHome(session)); }, [ready, session, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (pending) return;
    setError("");
    const result = loginSchema.safeParse({ identifier, password, rememberMe });
    if (!result.success) { const next = fieldErrors(result.error); setErrors(next); focusError(next, "login-"); return; }
    setErrors({}); setPending(true);
    try { const next = await authService.login(result.data); setPassword(""); setSession(next); router.replace(next.contexts.length > 1 ? "/acceso" : sessionHome(next)); router.refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No pudimos iniciar sesión. Inténtalo nuevamente."); }
    finally { setPending(false); }
  }

  return <AuthFrame>
    <div className="auth-role-badge"><span />Identificación automática de perfil</div>
    <h1>Inicia sesión en FinEz</h1>
    <p className="auth-description">Ingresa tus credenciales para acceder a tu panel de control o portal de cliente.</p>
    <form noValidate onSubmit={submit} className="auth-form" aria-busy={pending}>
      <fieldset disabled={pending}>
        <Field id="login-identifier" name="identifier" label="Correo electrónico" required autoComplete="username" placeholder="ejemplo@comercio.pe" value={identifier} onChange={(e) => setIdentifier(e.target.value)} error={errors.identifier} hint="Usa el correo verificado de tu cuenta de FinEz." icon={<IdCard size={18} />} />
        <div className="auth-login-password"><PasswordField id="login-password" name="password" required autoComplete="current-password" placeholder="Ingresa tu contraseña" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} hint="Usa la contraseña de tu cuenta." /></div>
        <div className="auth-access-note"><BadgeCheck size={18} /><span>Un acceso para tus tres perfiles</span><small>FinEz</small></div>
        <div className="auth-checkbox-row"><label className="auth-checkbox"><input id="rememberMe" type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} aria-describedby="rememberMe-hint" />Mantener mi sesión iniciada en este dispositivo</label><FieldHelp id="rememberMe-hint" label="mantener la sesión" text="Conserva la sesión entre visitas. Sin marcarlo, las cookies duran la sesión del navegador; su restauración depende del navegador." /></div>
        {(error || confirmationError) && <p role="alert" className="auth-error">{error || confirmationError}</p>}
        <button type="submit" className="auth-primary" disabled={pending || !ready}>{pending ? <><LoaderCircle className="auth-spin" size={17} />Iniciando sesión…</> : <>Iniciar sesión <ArrowRight size={18} /></>}</button>
      </fieldset>
    </form>
    <div className="auth-register-link"><p>¿Aún no administras las ventas de tu negocio con FinEz?</p><Link href="/registro">Crear cuenta de administrador de negocio <span aria-hidden="true">›</span></Link></div>
  </AuthFrame>;
}
