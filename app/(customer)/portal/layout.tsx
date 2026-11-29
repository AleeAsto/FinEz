import { ReferenceShell } from "@/components/layouts/reference-shell";

export default function CustomerLayout({ children }: LayoutProps<"/portal">) {
  return <ReferenceShell role="Portal del cliente" home="/portal">{children}</ReferenceShell>;
}
