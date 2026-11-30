import { MerchantProvider } from "@/modules/merchant/presentation/merchant-provider";
import type { Metadata } from "next";
import { NewSalePage } from "@/modules/merchant/presentation/new-sale-page";
export const metadata: Metadata = { title: "Venta con pago único" };
export default function Page() { return <MerchantProvider><NewSalePage initialMode="SINGLE" /></MerchantProvider>; }
