import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { readSession } from "@/modules/auth/application/server-session";
import { sessionHome } from "@/modules/auth/domain/auth";
import { FirstPasswordForm } from "@/modules/auth/presentation/first-password-form";

export const metadata: Metadata = { title: "Cambia tu contraseña provisional" };

async function PasswordAccess() {
  const session = await readSession();
  if (!session) redirect("/login");
  if (!session.mustChangePassword) redirect(sessionHome(session));
  return <FirstPasswordForm />;
}

export default function FirstPasswordPage() {
  return <Suspense fallback={<p role="status">Verificando acceso…</p>}><PasswordAccess /></Suspense>;
}
