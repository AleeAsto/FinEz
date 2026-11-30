import { MerchantProvider } from "@/modules/merchant/presentation/merchant-provider";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentPage } from "@/modules/merchant/presentation/payment-page";
export const metadata: Metadata = { title: "Registro de cobro" };
export default function Page() { return <MerchantProvider><Suspense fallback={<p role="status">Preparando el cobro…</p>}><PaymentPage /></Suspense></MerchantProvider>; }
