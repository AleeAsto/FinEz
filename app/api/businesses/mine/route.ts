import { NextRequest } from "next/server";
import { z } from "zod";
import { checkDatabase, checkOrigin, failure, json } from "@/lib/http";
import { serverSupabase } from "@/lib/supabase/server";
import { requireSession } from "@/modules/auth/application/server-session";
import { storeSchema } from "@/modules/auth/application/validation";

export async function GET() {
  try {
    await requireSession();
    const db = await serverSupabase(true);
    const { data, error } = await db.rpc("merchant_stores");
    checkDatabase(error); return json(data);
  } catch (error) { return failure(error); }
}

export async function PATCH(request: NextRequest) {
  try {
    checkOrigin(request); await requireSession();
    const input = z.object({ storeId: z.uuid(), details: storeSchema.omit({ currency: true }) }).parse(await request.json());
    const db = await serverSupabase(true);
    const { error } = await db.rpc("merchant_update_store", { sid: input.storeId, details: input.details });
    checkDatabase(error); return json({ ok: true });
  } catch (error) { return failure(error); }
}
