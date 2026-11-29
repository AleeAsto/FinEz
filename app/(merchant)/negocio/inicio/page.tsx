import type { Metadata } from "next";
import { Dashboard } from "@/modules/merchant/presentation/dashboard";

export const metadata: Metadata = { title: "Inicio" };

export default function HomePage() {
  return <Dashboard />;
}
