import { MerchantProvider } from "@/modules/merchant/presentation/merchant-provider";
import type { Metadata } from "next";
import { Dashboard } from "@/modules/merchant/presentation/dashboard";

export const metadata: Metadata = { title: "Inicio" };

export default function HomePage() {
  return <MerchantProvider><Dashboard /></MerchantProvider>;
}
