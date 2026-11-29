import type { Metadata } from "next";
import { NewSalePage } from "@/modules/merchant/presentation/new-sale-page";
export const metadata: Metadata = { title: "Nueva venta a crédito" };
export default function Page() { return <NewSalePage />; }
