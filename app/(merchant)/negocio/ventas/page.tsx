import type { Metadata } from "next";
import { SalesPage as SalesView } from "@/modules/merchant/presentation/sales-page";

export const metadata: Metadata = { title: "Ventas a crédito" };

export default function SalesPage() {
  return <SalesView />;
}
