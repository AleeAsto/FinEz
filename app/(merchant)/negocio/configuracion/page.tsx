import type { Metadata } from "next";
import { ModulePage } from "@/components/ui/module-page";

export const metadata: Metadata = { title: "Configuración" };

export default function SettingsPage() {
  return <ModulePage title="Configuración" />;
}
