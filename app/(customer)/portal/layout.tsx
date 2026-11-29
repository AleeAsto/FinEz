import { ReferenceShell } from "@/components/layouts/reference-shell";
import { AuthGuard } from "@/modules/auth/presentation/auth-provider";

export default function CustomerLayout({ children }: LayoutProps<"/portal">) {
  return <AuthGuard role="CUSTOMER"><ReferenceShell role="Portal del cliente" home="/portal">{children}</ReferenceShell></AuthGuard>;
}
