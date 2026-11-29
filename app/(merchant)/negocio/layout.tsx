import { MerchantShell } from "@/components/layouts/merchant-shell";
import { AuthGuard } from "@/modules/auth/presentation/auth-provider";
import { MerchantProvider } from "@/modules/merchant/presentation/merchant-provider";

export default function MerchantLayout({ children }: LayoutProps<"/negocio">) {
  return <AuthGuard role="STORE_ADMIN"><MerchantProvider><MerchantShell>{children}</MerchantShell></MerchantProvider></AuthGuard>;
}
