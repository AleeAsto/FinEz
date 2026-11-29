import type { Metadata } from "next";
import { ModulePage } from "@/components/ui/module-page";

export const metadata: Metadata = { title: "Inicio" };

export default function HomePage() {
  return <ModulePage title="Inicio" />;
}
