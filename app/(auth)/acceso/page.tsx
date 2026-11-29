import { Suspense } from "react";
import { redirect } from "next/navigation";
import { readSession } from "@/modules/auth/application/server-session";
import { AccessPanel } from "@/modules/auth/presentation/access-panel";

async function Access() {
  if (!await readSession()) redirect("/login");
  return <AccessPanel />;
}

export default function AccessPage() {
  return <Suspense fallback={<p role="status">Verificando acceso…</p>}><Access /></Suspense>;
}
