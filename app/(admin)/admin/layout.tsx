import { AdminShell } from "@/components/layouts/admin-shell";
import { AuthGuard } from "@/modules/auth/presentation/auth-provider";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AuthGuard role="SYSTEM_ADMIN"><AdminShell>{children}</AdminShell></AuthGuard>;
}
