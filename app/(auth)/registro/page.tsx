import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Registro" };

export default function RegistrationPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl leading-8 font-bold tracking-tight">Crea tu primer negocio</h1>
      <p className="text-sm leading-6 text-muted">El registro de tu cuenta y negocio estará disponible próximamente.</p>
      <Link href="/login" className="inline-flex rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover">Volver al inicio de sesión</Link>
    </div>
  );
}
