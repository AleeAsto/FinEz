import type { Metadata } from "next";
import { BusinessAdministration } from "@/modules/businesses/presentation/business-administration";

export const metadata: Metadata = { title: "Negocios registrados" };

export default function BusinessesPage() {
  return <BusinessAdministration />;
}
