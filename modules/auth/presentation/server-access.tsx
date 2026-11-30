import type { ReactNode } from "react";
import { connection } from "next/server";
import type { UserRole } from "../domain/auth";
import { protectPage } from "../application/server-session";

export async function ServerAccess({ role, children }: { role: UserRole; children: ReactNode }) {
  await connection();
  await protectPage(role);
  return children;
}
