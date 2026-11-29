import type { Metadata } from "next";
import { ModulePage } from "@/components/ui/module-page";

export const metadata: Metadata = { title: "Negocios registrados" };

export default function BusinessesPage() {
  return <ModulePage title="Negocios registrados" />;
}
