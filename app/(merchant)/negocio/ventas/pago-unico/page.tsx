import type { Metadata } from "next";
import { NewSalePage } from "@/modules/merchant/presentation/new-sale-page";
export const metadata: Metadata = { title: "Venta con pago único" };
export default function Page() { return <NewSalePage initialMode="SINGLE" />; }
