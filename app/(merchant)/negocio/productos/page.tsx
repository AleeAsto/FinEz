import type { Metadata } from "next";
import { ModulePage } from "@/components/ui/module-page";

export const metadata: Metadata = { title: "Productos y servicios" };

export default function ProductsPage() {
  return <ModulePage title="Productos y servicios" />;
}
