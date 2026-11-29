import { NextRequest } from "next/server";
import { z } from "zod";
import { checkDatabase, checkOrigin, failure, HttpError, json } from "@/lib/http";
import { serverSupabase } from "@/lib/supabase/server";
import { requireSession } from "@/modules/auth/application/server-session";
import { financialSchemas } from "@/modules/merchant/application/financial-validation";

const records = new Set(["rate_cap", "credit_conditions", "product_service", "store_defaults", "credit_sale", "payment_schedule", "payment_statement", "statement_item", "payment", "payment_allocations"]);

export async function GET(request: NextRequest, { params }: RouteContext<"/api/finance/[resource]">) {
  try {
    await requireSession();
    const { resource } = await params;
    const sid = resource === "rate_cap" ? null : z.uuid().parse(request.nextUrl.searchParams.get("storeId"));
    const cidValue = request.nextUrl.searchParams.get("customerId");
    const cid = cidValue ? z.uuid().parse(cidValue) : null;
    const db = await serverSupabase(true);
    const response = resource === "workspace" ? await db.rpc("financial_workspace", { sid, cid })
      : resource === "quote" ? await db.rpc("financial_quote", { sid, cid: z.uuid().parse(cid), effective_date: z.iso.date().parse(request.nextUrl.searchParams.get("date")) })
      : records.has(resource) ? await db.rpc("financial_records", { sid, cid, resource }) : null;
    if (!response) throw new HttpError("Ruta no encontrada.", 404);
    checkDatabase(response.error);
    return json(response.data);
  } catch (error) { return failure(error); }
}

export async function POST(request: NextRequest, { params }: RouteContext<"/api/finance/[resource]">) {
  try {
    checkOrigin(request);
    await requireSession();
    const { resource } = await params;
    const schema = Object.hasOwn(financialSchemas, resource) ? financialSchemas[resource as keyof typeof financialSchemas] : undefined;
    if (!schema) throw new HttpError("Ruta no encontrada.", 404);
    const input = z.object({ storeId: z.uuid().optional(), data: z.unknown() }).parse(await request.json());
    const sid = resource === "rate_cap" ? null : z.uuid().parse(input.storeId);
    const db = await serverSupabase(true);
    const { data, error } = await db.rpc("financial_command", { sid, action: resource, details: schema.parse(input.data) });
    checkDatabase(error);
    return json(data);
  } catch (error) { return failure(error); }
}
