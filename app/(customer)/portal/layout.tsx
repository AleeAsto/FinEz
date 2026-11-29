import { Suspense } from "react";
import { ServerAccess } from "@/modules/auth/presentation/server-access";
import { ReferenceShell } from "@/components/layouts/reference-shell";
import { AuthGuard } from "@/modules/auth/presentation/auth-provider";

export default function CustomerLayout({ children }: LayoutProps<"/portal">) {
  return <Suspense fallback={<p role="status">Verificando acceso…</p>}><ServerAccess role="CUSTOMER"><AuthGuard role="CUSTOMER"><ReferenceShell role="Portal del cliente" home="/portal">{children}</ReferenceShell></AuthGuard></ServerAccess></Suspense>;
}
