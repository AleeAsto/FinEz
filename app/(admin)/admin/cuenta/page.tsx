import type { Metadata } from "next";
import { AdminAccount } from "@/modules/businesses/presentation/admin-account";

export const metadata: Metadata = { title: "Mi cuenta" };

export default function AdminAccountPage() { return <AdminAccount />; }
