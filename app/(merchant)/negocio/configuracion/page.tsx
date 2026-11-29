import type { Metadata } from "next";
import { ModulePage } from "@/components/ui/module-page";
import { BusinessSelector } from "@/components/layouts/business-selector";
import { RequestBusiness } from "@/modules/businesses/presentation/request-business";
import { RateCapAdministration } from "@/modules/rate-caps/presentation/rate-cap-administration";

export const metadata: Metadata = { title: "Configuración" };

export default function SettingsPage() {
  return <div className="space-y-6"><ModulePage title="Configuración" /><section className="rounded-lg bg-surface p-4 shadow-panel"><h2 className="font-semibold">Mis negocios y accesos</h2><BusinessSelector /><RequestBusiness /></section><RateCapAdministration readOnly /></div>;
}
