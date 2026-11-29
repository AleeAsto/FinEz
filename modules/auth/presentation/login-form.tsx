"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BadgeCheck, IdCard, LoaderCircle } from "lucide-react";
import { authService } from "../application/auth-service";
import { emailSchema, fieldErrors, loginSchema } from "../application/validation";
import { roleHome, roleLabel } from "../domain/auth";
import { demoAccounts, DEMO_PASSWORD } from "../infrastructure/demo-auth-service";
import { useAuth } from "./auth-provider";
import { AuthDialog, AuthFrame, DemoNotice, Field, FieldHelp, focusError, PasswordField } from "./auth-ui";

export function LoginForm() {
  const router = useRouter();
  const { session, ready, setSession } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [recover, setRecover] = useState(false);
  const [email, setEmail] = useState("");
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [recovering, setRecovering] = useState(false);
  useEffect(() => { if (ready && session) router.replace(roleHome[session.user.role]); }, [ready, session, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (pending) return;
    setError("");
    const result = loginSchema.safeParse({ identifier, password, rememberMe });
    if (!result.success) { const next = fieldErrors(result.error); setErrors(next); focusError(next, "login-"); return; }
    setErrors({}); setPending(true);
    try { const next = await authService.login(result.data); setPassword(""); setSession(next); router.replace(roleHome[next.user.role]); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No pudimos iniciar sesión. Inténtalo nuevamente."); }
    finally { setPending(false); }
  }

  async function reset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (recovering) return;
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) { setRecoveryMessage("Ingresa un correo electrónico válido."); return; }
    setRecovering(true); setRecoveryMessage("");
    try { await authService.requestPasswordReset(parsed.data); setRecoveryMessage("Si existe una cuenta, recibirás las instrucciones de recuperación."); }
    catch (cause) { setRecoveryMessage(cause instanceof Error ? cause.message : "No pudimos solicitar la recuperación."); }
    finally { setRecovering(false); }
  }

  return <AuthFrame>
    <div className="auth-role-badge"><span />Identificación automática de perfil</div>
    <h1>Inicia sesión en FinEz</h1>
    <p className="auth-description">Ingresa tus credenciales para acceder a tu panel de control o portal de cliente.</p>
    <form noValidate onSubmit={submit} className="auth-form" aria-busy={pending}>
      <fieldset disabled={pending}>
        <Field id="login-identifier" name="identifier" label="Correo electrónico o DNI / RUC" required autoComplete="username" placeholder="ejemplo@comercio.pe o número de documento" value={identifier} onChange={(e) => setIdentifier(e.target.value)} error={errors.identifier} hint="Acepta correo, DNI de 8 dígitos o RUC de 11 dígitos." icon={<IdCard size={18} />} />
        <div className="auth-login-password"><button type="button" className="auth-link auth-forgot" onClick={() => { setRecoveryMessage(""); setEmail(""); setRecover(true); }}>¿Olvidaste tu contraseña?</button><PasswordField id="login-password" name="password" required autoComplete="current-password" placeholder="Ingresa tu contraseña" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} hint="Usa la contraseña de tu cuenta." /></div>
        <div className="auth-access-note"><BadgeCheck size={18} /><span>Un acceso para tus tres perfiles</span><small>FinEz</small></div>
        <div className="auth-checkbox-row"><label className="auth-checkbox"><input id="rememberMe" type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} aria-describedby="rememberMe-hint" />Mantener mi sesión iniciada en este dispositivo</label><FieldHelp id="rememberMe-hint" label="mantener la sesión" text="Mantiene tu sesión durante 7 días." /></div>
        {error && <p role="alert" className="auth-error">{error}</p>}
        <button type="submit" className="auth-primary" disabled={pending || !ready}>{pending ? <><LoaderCircle className="auth-spin" size={17} />Iniciando sesión…</> : <>Iniciar sesión <ArrowRight size={18} /></>}</button>
      </fieldset>
    </form>
    <div className="auth-register-link"><p>¿Aún no administras las ventas de tu negocio con FinEz?</p><Link href="/registro">Crear cuenta de administrador de negocio <span aria-hidden="true">›</span></Link></div>
    <details className="auth-demo-accounts"><summary>Probar con una cuenta de demostración</summary><p>Contraseña para los tres perfiles: <strong>{DEMO_PASSWORD}</strong></p>{demoAccounts.map((account) => <button type="button" key={account.role} onClick={() => { setIdentifier(account.email); setPassword(DEMO_PASSWORD); setError(""); setErrors({}); }}><strong>{roleLabel[account.role]}</strong><span>{account.email}</span></button>)}</details>
    <DemoNotice />
    {recover && <AuthDialog title="Recuperar contraseña" onClose={() => setRecover(false)}><p>Ingresa el correo asociado a tu cuenta.</p><form onSubmit={reset} noValidate><Field name="recovery-email" label="Correo electrónico" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} hint="Usa el correo con el que creaste tu cuenta." />{recoveryMessage && <p className="auth-info" role="status">{recoveryMessage}</p>}<button className="auth-primary" disabled={recovering}>{recovering ? "Solicitando…" : "Solicitar recuperación"}<ArrowRight size={17} /></button></form></AuthDialog>}
  </AuthFrame>;
}
