import { MerchantShell } from "@/components/layouts/merchant-shell";

export default function MerchantLayout({ children }: LayoutProps<"/negocio">) {
  return <MerchantShell>{children}</MerchantShell>;
}
