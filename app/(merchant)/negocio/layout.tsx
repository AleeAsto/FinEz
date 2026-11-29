import { MerchantShell } from "@/components/layouts/merchant-shell";
import { AuthGuard } from "@/modules/auth/presentation/auth-provider";

export default function MerchantLayout({ children }: LayoutProps<"/negocio">) {
  return <AuthGuard role="STORE_ADMIN"><MerchantShell>{children}</MerchantShell></AuthGuard>;
}
