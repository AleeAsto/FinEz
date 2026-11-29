import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/modules/auth/presentation/login-form";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function LoginPage() {
  return <Suspense fallback={<p role="status">Preparando acceso…</p>}><LoginForm /></Suspense>;
}
