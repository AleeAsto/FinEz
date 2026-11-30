import { Suspense } from "react";
import { ServerAccess } from "@/modules/auth/presentation/server-access";
import { AdminShell } from "@/components/layouts/admin-shell";
import { AuthGuard } from "@/modules/auth/presentation/auth-provider";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <Suspense fallback={<p role="status">Verificando acceso…</p>}><ServerAccess role="SYSTEM_ADMIN"><AuthGuard role="SYSTEM_ADMIN"><AdminShell>{children}</AdminShell></AuthGuard></ServerAccess></Suspense>;
}
