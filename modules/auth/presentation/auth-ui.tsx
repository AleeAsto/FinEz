"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { BadgeCheck, ChartNoAxesCombined, Check, Eye, EyeOff, Info, LockKeyhole, ShieldCheck, Store, WalletCards, X } from "lucide-react";

export function AuthFrame({ children, step, name }: { children: ReactNode; step?: 1 | 2; name?: string }) {
  const register = !!step;
  return <section className={`auth-card ${register ? "auth-card-register" : "auth-card-login"}`}>
    <aside className="auth-aside">
      <Link href="/login" className="auth-brand" aria-label="FinEz, inicio de sesión"><span className="auth-brand-icon"><Store size={23} /></span><span><strong>FinEz {!register && <small>PRO</small>}</strong><span>{register ? "GESTIÓN CREDITICIA" : "GESTIÓN FINANCIERA Y CRÉDITO"}</span></span></Link>
      <div className="auth-aside-main">
        <h2>{!register ? "Simplifica la gestión de créditos de tu negocio." : step === 1 ? "Comienza a gestionar los créditos de tu negocio." : "Configura la identidad de tu primer establecimiento comercial."}</h2>
        <p>{step === 2 ? "Preparamos el entorno de tu negocio para organizar créditos, cronogramas y cobranzas." : "Digitaliza tus cuentas por cobrar, automatiza el cálculo de intereses y cronogramas, y administra tus ventas a crédito desde un solo lugar."}</p>
        {!register ? <div className="auth-benefits">
          <div><ChartNoAxesCombined /><span><strong>Control de créditos</strong><p>Gestiona deudas, límites autorizados y cartera activa en un solo lugar.</p></span></div>
          <div><WalletCards /><span><strong>Financiamiento automatizado</strong><p>Calcula cuotas bajo el método francés y consulta las condiciones pactadas.</p></span></div>
          <div><ShieldCheck /><span><strong>Seguimiento de cobranzas</strong><p>Consulta vencimientos, pagos e historial de tus clientes.</p></span></div>
        </div> : <ol className="auth-steps" aria-label="Pasos del registro">
          <li className={step === 1 ? "current" : "complete"} aria-current={step === 1 ? "step" : undefined}><span>{step === 2 ? <Check size={18} /> : "1"}</span><div><strong>1. Cuenta personal</strong><p>{step === 2 ? `${name} (Listo)` : "Tus datos como administrador del negocio"}</p></div></li>
          <li className={step === 2 ? "current" : ""} aria-current={step === 2 ? "step" : undefined}><span>2</span><div><strong>2. Datos del negocio</strong><p>Nombre comercial, RUC y moneda</p></div></li>
        </ol>}
      </div>
      <div className="auth-aside-footer">{register ? <><div className="auth-aside-note"><ShieldCheck size={22} /><p><strong>{step === 2 ? "Gestión por negocio" : "Tu información, organizada"}</strong>{step === 2 ? "Cada establecimiento mantiene sus clientes, catálogo y condiciones de crédito independientes." : "Una cuenta personal para administrar el comercio y consultar tu información."}</p></div><p className="auth-aside-caption">{step === 2 ? "El administrador global revisará y activará tu establecimiento." : "Los clientes reciben su acceso a través del administrador de su negocio."}</p></> : <p className="auth-aside-caption"><LockKeyhole size={16} /> Acceso para administradores y clientes.<br />Identificación automática de perfil.</p>}</div>
    </aside>
    <div className="auth-content">{children}</div>
  </section>;
}

export function FieldHelp({ id, label, text }: { id: string; label: string; text: string }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const tooltip = useRef<HTMLSpanElement>(null);
  const focused = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function show() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(true);
  }

  function leave() {
    if (!focused.current) closeTimer.current = setTimeout(() => setOpen(false), 120);
  }

  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);

  useEffect(() => {
    const tip = tooltip.current;
    const button = trigger.current;
    if (!tip || !button) return;
    if (!open) { tip.hidePopover(); return; }

    tip.showPopover();
    const anchor = button.getBoundingClientRect();
    const bounds = tip.getBoundingClientRect();
    tip.style.left = `${Math.max(8, Math.min(anchor.left, window.innerWidth - bounds.width - 8))}px`;
    tip.style.top = `${anchor.bottom + 8 + bounds.height <= window.innerHeight ? anchor.bottom + 8 : Math.max(8, anchor.top - bounds.height - 8)}px`;

    const dismiss = () => setOpen(false);
    const outside = (event: PointerEvent) => {
      if (!button.contains(event.target as Node) && !tip.contains(event.target as Node)) dismiss();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); dismiss(); }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", dismiss);
    window.addEventListener("scroll", dismiss, true);
    return () => {
      tip.hidePopover();
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", dismiss);
      window.removeEventListener("scroll", dismiss, true);
    };
  }, [open]);

  return <>
    <button ref={trigger} type="button" className="auth-help-trigger" aria-label={`Ayuda sobre ${label.toLowerCase()}`} aria-describedby={id} onMouseEnter={show} onMouseLeave={leave} onFocus={() => { focused.current = true; show(); }} onBlur={() => { focused.current = false; setOpen(false); }} onClick={show}><Info size={14} aria-hidden="true" /></button>
    <span ref={tooltip} id={id} role="tooltip" popover="manual" className="auth-tooltip" onMouseEnter={show} onMouseLeave={leave}>{text}</span>
  </>;
}

export function Field({ label, error, hint, optional, icon, className = "", ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint: string; optional?: boolean; icon?: ReactNode }) {
  const id = props.id ?? props.name;
  const describedBy = [props["aria-describedby"], `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return <div className={`auth-field ${className}`}><div className="auth-field-label"><label htmlFor={id}>{label}{props.required ? <span className="auth-required"> *</span> : optional ? <span className="auth-optional"> (Opcional)</span> : null}</label><FieldHelp id={`${id}-hint`} label={label} text={hint} /></div><div className={`auth-input-wrap ${icon ? "with-icon" : ""}`}>{icon && <span className="auth-input-icon">{icon}</span>}<input {...props} id={id} aria-invalid={!!error} aria-describedby={describedBy} /></div>{error && <p id={`${id}-error`} className="auth-field-error">{error}</p>}</div>;
}

export function PasswordField({ label = "Contraseña", ...props }: InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string; hint: string }) {
  const [visible, setVisible] = useState(false);
  const id = props.id ?? props.name;
  return <div className="auth-password"><Field {...props} label={label} type={visible ? "text" : "password"} /><button type="button" aria-label={`${visible ? "Ocultar" : "Mostrar"} ${label.toLowerCase()}`} aria-pressed={visible} aria-controls={id} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>;
}

export function PasswordStrength({ password }: { password: string }) {
  const score = [password.length >= 8, /[a-z]/.test(password) && /[A-Z]/.test(password), /\d/.test(password), /[^\w\s]/.test(password)].filter(Boolean).length;
  const label = !password ? "Sin contraseña" : score < 2 ? "Débil" : score < 3 ? "Media" : score < 4 ? "Buena" : "Segura";
  return <div className="auth-strength" data-score={score}><span>Nivel de seguridad:</span><span className="auth-strength-bars">{[1, 2, 3, 4].map((i) => <i key={i} className={i <= score ? "filled" : ""} />)}</span><span className="auth-strength-label"><BadgeCheck size={14} />{label}</span></div>;
}

export function AuthDialog({ title, children, onClose, className = "" }: { title: string; children: ReactNode; onClose: () => void; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} className={`auth-dialog ${className}`} aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}><div className="auth-dialog-heading"><h2 id={titleId}>{title}</h2><button type="button" onClick={onClose} aria-label="Cerrar diálogo"><X size={20} /></button></div>{children}</dialog>;
}

export function AccessNotice() { return <p className="auth-access-notice">Acceso seguro · cada negocio requiere habilitación del administrador global.</p>; }

export function focusError(errors: Record<string, string>, prefix = "") {
  const first = Object.keys(errors)[0];
  document.getElementById(`${prefix}${first}`)?.focus();
}
