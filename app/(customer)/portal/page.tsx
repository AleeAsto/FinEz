import type { Metadata } from "next";
import { protectPage } from "@/modules/auth/application/server-session";
import { serverSupabase } from "@/lib/supabase/server";
import { checkDatabase } from "@/lib/http";
import { today } from "@/modules/merchant/domain/finance";
import type { Workspace } from "@/modules/merchant/domain/models";
import { CustomerPortal } from "@/modules/customer/presentation/customer-portal";

export const metadata: Metadata = { title: "Mi cuenta" };

export default async function CustomerPage() {
  const session = await protectPage("CUSTOMER");
  const context = session.contexts.find((item) => item.id === session.activeContextId)!;
  const db = await serverSupabase();
  const { data, error } = await db.rpc("financial_workspace", { sid: context.store!.id, cid: context.customerId });
  checkDatabase(error);
  return <CustomerPortal key={`${context.store!.id}:${context.customerId}`} workspace={data as Workspace} store={context.store!} date={today()} />;
}
