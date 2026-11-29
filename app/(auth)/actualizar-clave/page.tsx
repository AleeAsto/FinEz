import { Suspense } from "react";
import { redirect } from "next/navigation";
import { readSession } from "@/modules/auth/application/server-session";
import { UpdatePasswordForm } from "@/modules/auth/presentation/update-password-form";

async function Password() {
  if (!await readSession()) redirect("/login");
  return <UpdatePasswordForm />;
}
export default function PasswordPage() {
  return <Suspense fallback={<p role="status">Verificando enlace…</p>}><Password /></Suspense>;
}
