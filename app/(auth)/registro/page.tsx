import type { Metadata } from "next";
import { RegistrationForm } from "@/modules/auth/presentation/registration-form";

export const metadata: Metadata = { title: "Registro" };

export default function RegistrationPage() {
  return <RegistrationForm />;
}
