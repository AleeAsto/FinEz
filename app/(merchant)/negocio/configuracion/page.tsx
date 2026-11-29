import type { Metadata } from "next";
import { MerchantSettings } from "@/modules/businesses/presentation/merchant-settings";
export const metadata: Metadata = { title: "Configuración" };
export default function SettingsPage() { return <MerchantSettings />; }
