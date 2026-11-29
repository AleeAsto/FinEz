import { MerchantProvider } from "@/modules/merchant/presentation/merchant-provider";
import type { Metadata } from "next";
import { CollectionsPage } from "@/modules/merchant/presentation/collections-page";

export const metadata: Metadata = { title: "Cobros" };

export default function PaymentsPage() {
  return <MerchantProvider><CollectionsPage /></MerchantProvider>;
}
