import { MerchantProvider } from "@/modules/merchant/presentation/merchant-provider";
import type { Metadata } from "next";
import { ProductsPage as ProductsView } from "@/modules/merchant/presentation/products-page";

export const metadata: Metadata = { title: "Productos y servicios" };

export default function ProductsPage() {
  return <MerchantProvider><ProductsView /></MerchantProvider>;
}
