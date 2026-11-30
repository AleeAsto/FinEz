import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import "./auth.css";
import "./admin.css";
import "./merchant.css";
import "./customer.css";
import "./select.css";
import { AuthProvider } from "@/modules/auth/presentation/auth-provider";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "FinEz", template: "%s | FinEz" },
  description: "Gestión comercial de créditos para pequeños negocios.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full"><AuthProvider>{children}</AuthProvider></body>
    </html>
  );
}
