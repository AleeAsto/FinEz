import type { Metadata } from "next";
import { ModulePage } from "@/components/ui/module-page";

export const metadata: Metadata = { title: "Cobros" };

export default function PaymentsPage() {
  return <ModulePage title="Cobros" />;
}
