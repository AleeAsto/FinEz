import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function LoginPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl leading-8 font-bold tracking-tight">Inicia sesión en FinEz</h1>
      <p className="text-sm leading-6 text-muted">El acceso a tu cuenta estará disponible próximamente.</p>
      <Link href="/registro" className="inline-flex rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary-hover">Crear cuenta</Link>
    </div>
  );
}
