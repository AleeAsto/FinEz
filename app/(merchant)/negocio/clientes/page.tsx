import type { Metadata } from "next";
import { ModulePage } from "@/components/ui/module-page";

export const metadata: Metadata = { title: "Clientes" };

export default function CustomersPage() {
  return <ModulePage title="Clientes" />;
}
