import { ReferenceShell } from "@/components/layouts/reference-shell";
import { AuthGuard } from "@/modules/auth/presentation/auth-provider";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AuthGuard role="SYSTEM_ADMIN"><ReferenceShell role="Administración global" home="/admin/negocios">{children}</ReferenceShell></AuthGuard>;
}
