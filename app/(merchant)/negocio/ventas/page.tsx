import type { Metadata } from "next";
import { ModulePage } from "@/components/ui/module-page";

export const metadata: Metadata = { title: "Ventas a crédito" };

export default function SalesPage() {
  return <ModulePage title="Ventas a crédito" />;
}
