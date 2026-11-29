import type { Metadata } from "next";
import { ModulePage } from "@/components/ui/module-page";

export const metadata: Metadata = { title: "Mi cuenta" };

export default function CustomerPage() {
  return <ModulePage title="Mi cuenta" />;
}
