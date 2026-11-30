import { MerchantProvider } from "@/modules/merchant/presentation/merchant-provider";
import type { Metadata } from "next";
import { CustomersPage as CustomersView } from "@/modules/merchant/presentation/customers-page";

export const metadata: Metadata = { title: "Clientes" };

export default function CustomersPage() {
  return <MerchantProvider><CustomersView /></MerchantProvider>;
}
