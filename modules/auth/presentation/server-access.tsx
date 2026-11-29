import type { ReactNode } from "react";
import type { UserRole } from "../domain/auth";
import { protectPage } from "../application/server-session";

export async function ServerAccess({ role, children }: { role: UserRole; children: ReactNode }) {
  await protectPage(role);
  return children;
}
