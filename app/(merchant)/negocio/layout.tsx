import { Suspense } from "react";
import { ServerAccess } from "@/modules/auth/presentation/server-access";
import { MerchantShell } from "@/components/layouts/merchant-shell";
import { AuthGuard } from "@/modules/auth/presentation/auth-provider";
import { MerchantProvider } from "@/modules/merchant/presentation/merchant-provider";

export default function MerchantLayout({ children }: LayoutProps<"/negocio">) {
  return (
    <Suspense fallback={<p role="status">Verificando acceso…</p>}>
      <ServerAccess role="STORE_ADMIN">
        <AuthGuard role="STORE_ADMIN">
          <MerchantProvider>
            <MerchantShell>{children}</MerchantShell>
          </MerchantProvider>
        </AuthGuard>
      </ServerAccess>
    </Suspense>
  );
