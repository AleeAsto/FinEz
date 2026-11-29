import { ReferenceShell } from "@/components/layouts/reference-shell";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <ReferenceShell role="Administración global" home="/admin/negocios">{children}</ReferenceShell>;
}
