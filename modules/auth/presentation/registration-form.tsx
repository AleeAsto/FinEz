"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Info, LoaderCircle, LockKeyhole, Mail, MapPin } from "lucide-react";
import { authService } from "../application/auth-service";
import { businessTypes, fieldErrors, personalSchema, storeSchema } from "../application/validation";
import { roleHome } from "../domain/auth";
import { useAuth } from "./auth-provider";
import { AuthDialog, AuthFrame, DemoNotice, Field, FieldHelp, focusError, PasswordField, PasswordStrength } from "./auth-ui";

const emptyPersonal = { firstName: "", lastName: "", email: "", phone: "", password: "", confirmPassword: "", acceptedTerms: false };
const emptyStore = { commercialName: "", legalName: "", ruc: "", businessType: "", phone: "", address: "", currency: "PEN" as const };

export function RegistrationForm() {
  const router = useRouter();
  const { session, ready } = useAuth();
  const [step, setStep] = useState<1 | 2>(1);
  const [personal, setPersonal] = useState(emptyPersonal);
  const [store, setStore] = useState(emptyStore);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [legal, setLegal] = useState<"terms" | "privacy" | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const personalField = (key: keyof typeof emptyPersonal, value: string | boolean) => { setPersonal((previous) => ({ ...previous, [key]: value })); setErrors((previous) => ({ ...previous, [key]: "" })); };
  const storeField = (key: keyof typeof emptyStore, value: string) => { setStore((previous) => ({ ...previous, [key]: value })); setErrors((previous) => ({ ...previous, [key]: "" })); };
  useEffect(() => { if (ready && session) router.replace(roleHome[session.user.role]); }, [ready, session, router]);

  function move(next: 1 | 2) { setStep(next); setErrors({}); setError(""); window.requestAnimationFrame(() => heading.current?.focus()); }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (pending) return;
    setError("");
    const person = personalSchema.safeParse(personal);
    if (!person.success) { if (step !== 1) setStep(1); const next = fieldErrors(person.error); setErrors(next); window.requestAnimationFrame(() => focusError(next)); return; }
    if (step === 1) { move(2); return; }
    const business = storeSchema.safeParse(store);
    if (!business.success) { const next = fieldErrors(business.error); setErrors(next); focusError(next); return; }
    setErrors({}); setPending(true);
    try {
      await authService.register({ ...person.data, store: business.data });
      setPersonal((previous) => ({ ...previous, password: "", confirmPassword: "" }));
      setCompleted(true);
      window.requestAnimationFrame(() => heading.current?.focus());
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No pudimos registrar la solicitud. Inténtalo nuevamente."); }
    finally { setPending(false); }
  }

  return <AuthFrame step={step} name={`${personal.firstName} ${personal.lastName}`.trim()}>
    {completed ? <div className="auth-success"><CheckCircle2 size={48} /><span className="auth-step-badge">SOLICITUD REGISTRADA</span><h1 ref={heading} tabIndex={-1}>Tu negocio está un paso más cerca</h1><p>Registramos la solicitud de <strong>{store.commercialName}</strong> para <strong>{personal.email}</strong>.</p><div className="auth-info"><Info size={19} /><span>El administrador global debe activar el establecimiento antes de que puedas iniciar sesión. En esta demostración la solicitud queda guardada únicamente en este navegador.</span></div><Link className="auth-primary" href="/login">Volver al inicio de sesión <ArrowRight size={18} /></Link><DemoNotice /></div> : <>
      <div className="auth-progress-heading"><span className="auth-step-badge">PASO {step}: {step === 1 ? "CREAR CUENTA PERSONAL" : "REGISTRAR NEGOCIO"}</span><span>Paso {step} de 2</span></div>
      <div className="auth-progress" role="progressbar" aria-label="Avance del registro" aria-valuemin={0} aria-valuemax={2} aria-valuenow={step}><span style={{ width: `${step * 50}%` }} /></div>
      <h1 ref={heading} tabIndex={-1}>{step === 1 ? "Crea tu cuenta en FinEz" : "Registra tu primer negocio"}</h1>
      <p className="auth-description">{step === 1 ? "Ingresa tus datos personales para administrar tu comercio y solicitar su acceso a la plataforma." : "Ingresa los datos comerciales de tu establecimiento para preparar su registro en FinEz."}</p>
      <form noValidate onSubmit={submit} className="auth-form" aria-busy={pending}>
        <fieldset disabled={pending}>
          {step === 1 ? <>
            <div className="auth-grid"><Field name="firstName" label="Nombres" required autoComplete="given-name" placeholder="Carlos Alberto" value={personal.firstName} onChange={(e) => personalField("firstName", e.target.value)} error={errors.firstName} hint="Tal como figuran en tu documento." maxLength={120} /><Field name="lastName" label="Apellidos completos" required autoComplete="family-name" placeholder="Mendoza Quispe" value={personal.lastName} onChange={(e) => personalField("lastName", e.target.value)} error={errors.lastName} hint="Incluye todos tus apellidos." maxLength={120} /></div>
            <Field name="email" label="Correo electrónico" required type="email" autoComplete="email" placeholder="carlos.mendoza@ejemplo.pe" value={personal.email} onChange={(e) => personalField("email", e.target.value)} error={errors.email} hint="Será tu usuario para iniciar sesión." icon={<Mail size={18} />} />
            <Field name="phone" label="Teléfono celular" optional type="tel" inputMode="tel" autoComplete="tel-national" placeholder="987 654 321" maxLength={9} value={personal.phone} onChange={(e) => personalField("phone", e.target.value.replace(/\D/g, ""))} error={errors.phone} hint="9 dígitos, sin el prefijo +51." icon={<span className="auth-country">🇵🇪 +51</span>} className="auth-phone" />
            <div className="auth-grid"><PasswordField name="password" required autoComplete="new-password" placeholder="Crea una contraseña" value={personal.password} onChange={(e) => personalField("password", e.target.value)} error={errors.password} hint="8 caracteres: mayúscula, minúscula y número." maxLength={128} /><PasswordField name="confirmPassword" label="Confirmar contraseña" required autoComplete="new-password" placeholder="Repite tu contraseña" value={personal.confirmPassword} onChange={(e) => personalField("confirmPassword", e.target.value)} error={errors.confirmPassword} hint="Repite exactamente la contraseña." maxLength={128} /></div>
            <PasswordStrength password={personal.password} />
            <div><div className="auth-consent"><input id="acceptedTerms" type="checkbox" checked={personal.acceptedTerms} onChange={(e) => personalField("acceptedTerms", e.target.checked)} aria-invalid={!!errors.acceptedTerms} aria-describedby={`acceptedTerms-hint${errors.acceptedTerms ? " acceptedTerms-error" : ""}`} /><label htmlFor="acceptedTerms">Acepto las condiciones de esta demostración y utilizaré únicamente datos ficticios.</label><FieldHelp id="acceptedTerms-hint" label="condiciones de la demostración" text="Esta demo guarda los datos en tu navegador." /></div><p className="auth-consent-links"><button type="button" onClick={() => setLegal("terms")}>Condiciones de uso</button><span>·</span><button type="button" onClick={() => setLegal("privacy")}>Información sobre los datos</button></p>{errors.acceptedTerms && <p className="auth-field-error" id="acceptedTerms-error">{errors.acceptedTerms}</p>}</div>
            <button className="auth-primary" type="submit" disabled={!ready}>Continuar al paso 2 <ArrowRight size={18} /></button>
          </> : <>
            <div className="auth-grid"><Field name="commercialName" label="Nombre comercial" required placeholder="Ej. Bodega Don José" value={store.commercialName} onChange={(e) => storeField("commercialName", e.target.value)} error={errors.commercialName} hint="El nombre con el que conocen tu negocio." maxLength={120} /><Field name="legalName" label="Razón social" optional placeholder="Ej. Inversiones Don José S.A.C." value={store.legalName} onChange={(e) => storeField("legalName", e.target.value)} error={errors.legalName} hint="Nombre legal, si corresponde." maxLength={160} /></div>
            <div className="auth-grid"><Field name="ruc" label="RUC" optional inputMode="numeric" placeholder="Ej. 20608945231" maxLength={11} value={store.ruc} onChange={(e) => storeField("ruc", e.target.value.replace(/\D/g, ""))} error={errors.ruc} hint="11 dígitos. No se verifica con SUNAT en esta etapa." /><div className="auth-field"><div className="auth-field-label"><label htmlFor="businessType">Giro comercial<span className="auth-required"> *</span></label><FieldHelp id="businessType-hint" label="giro comercial" text="Elige la actividad principal del negocio." /></div><select id="businessType" name="businessType" required value={store.businessType} onChange={(e) => storeField("businessType", e.target.value)} aria-invalid={!!errors.businessType} aria-describedby={`businessType-hint${errors.businessType ? " businessType-error" : ""}`}><option value="">Selecciona el giro comercial</option>{businessTypes.map((type) => <option key={type}>{type}</option>)}</select>{errors.businessType && <p className="auth-field-error" id="businessType-error">{errors.businessType}</p>}</div></div>
            <div className="auth-grid"><Field name="phone" label="Teléfono del negocio" required type="tel" autoComplete="tel-national" placeholder="991 428 900" value={store.phone} onChange={(e) => storeField("phone", e.target.value)} error={errors.phone} hint="De 7 a 9 dígitos, sin el prefijo +51." icon={<span className="auth-country">+51</span>} className="auth-phone" /><Field name="currency" label="Moneda predeterminada" required value="Soles peruanos (PEN - S/)" readOnly icon={<LockKeyhole size={16} />} hint="Moneda inicial del establecimiento." /></div>
            <Field name="address" label="Dirección comercial" optional autoComplete="street-address" placeholder="Ej. Av. Los Próceres 452, San Carlos, Lima" value={store.address} onChange={(e) => storeField("address", e.target.value)} error={errors.address} hint="Ubicación del local, si corresponde." icon={<MapPin size={17} />} maxLength={240} />
            <div className="auth-info"><Info size={19} /><span><strong>Nota:</strong> Tu cuenta tendrá el perfil de administrador de negocio. El alta del establecimiento requiere la activación del administrador global.</span></div>
            {error && <p role="alert" className="auth-error">{error}</p>}
            <div className="auth-actions"><button type="button" className="auth-secondary" onClick={() => move(1)}><ArrowLeft size={17} />Volver al paso 1</button><button type="submit" className="auth-primary" disabled={pending}>{pending ? <><LoaderCircle size={17} className="auth-spin" />Registrando…</> : <>Finalizar registro <ArrowRight size={18} /></>}</button></div>
          </>}
        </fieldset>
      </form>
      {step === 1 && <p className="auth-login-link">¿Ya tienes una cuenta registrada? <Link href="/login">Inicia sesión aquí</Link></p>}
      <DemoNotice />
    </>}
    {legal && <AuthDialog title={legal === "terms" ? "Condiciones de la demostración" : "Información sobre los datos"} onClose={() => setLegal(null)}><p>Esta versión permite explorar el flujo de FinEz con datos ficticios. No otorga créditos ni registra operaciones reales.</p><p>Las solicitudes y la sesión de prueba se guardan en este navegador. No se envían a un servidor. La recuperación de acceso y la aprobación de establecimientos aún requieren el backend.</p><p>Antes de usar datos reales se deberán publicar los términos y el aviso de privacidad definitivos del proyecto.</p><button type="button" className="auth-primary" onClick={() => setLegal(null)}>Entendido</button></AuthDialog>}
  </AuthFrame>;
}
