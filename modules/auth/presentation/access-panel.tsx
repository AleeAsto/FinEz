"use client";

import Link from "next/link";
import { BusinessSelector } from "@/components/layouts/business-selector";
import { useAuth } from "./auth-provider";
import { sessionHome } from "../domain/auth";
import { RequestBusiness } from "@/modules/businesses/presentation/request-business";

export function AccessPanel() {
  const { session, ready, logout } = useAuth();
  if (!ready) return <p role="status">Verificando acceso…</p>;
  if (!session) return <Link href="/login">Iniciar sesión</Link>;
  return <section className="space-y-4"><h1 className="text-2xl font-bold">Tus espacios en FinEz</h1>
    {session.contexts.length ? <><BusinessSelector /><Link className="auth-primary" href={sessionHome(session)}>Abrir espacio seleccionado</Link></> : <p role="status">No tienes espacios habilitados. Si registraste un negocio, el administrador global debe revisar y activar tu solicitud. Confirma también tu correo si recibiste un enlace.</p>}
    <RequestBusiness /><button type="button" className="auth-secondary" onClick={() => void logout()}>Cerrar sesión</button>
  </section>;
}
