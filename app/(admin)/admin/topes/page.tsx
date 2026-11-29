import type { Metadata } from "next";
import { RateCapAdministration } from "@/modules/rate-caps/presentation/rate-cap-administration";

export const metadata: Metadata = { title: "Topes de tasas" };

export default function RateCapsPage() {
  return <RateCapAdministration />;
}
