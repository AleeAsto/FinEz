import { NextRequest } from "next/server";
import { z } from "zod";
import { checkDatabase, checkOrigin, failure, HttpError, json } from "@/lib/http";
import { requireSession } from "@/modules/auth/application/server-session";
import { administrativeSupabase, serverSupabase } from "@/lib/supabase/server";
import { signCustomerLink, verifyCustomerLink } from "@/modules/auth/application/customer-link-token";

export async function POST(request: NextRequest) {
  try {
    checkOrigin(request);
    const session = await requireSession();
    const input = z.object({ storeId: z.uuid(), customerId: z.uuid(), userId: z.uuid(), identityVerified: z.literal(true) }).parse(await request.json());
    if (!session.contexts.some((c) => c.role === "STORE_ADMIN" && c.store?.id === input.storeId)) throw new HttpError("No administras este negocio.", 403);
    const db = await serverSupabase(true);
    const { data, error } = await db.from("customer").select("id,user_id,status").eq("store_id", input.storeId).eq("id", input.customerId).single();
    checkDatabase(error);
    if (!data || data.status !== "ACTIVE" || (data.user_id && data.user_id !== input.userId)) throw new HttpError("La ficha no está disponible para vincularse.", 409);
    const token = signCustomerLink({ ...input, issuerId: session.user.id, expiresAt: Date.now() + 10 * 60_000 }, process.env.SUPABASE_SECRET_KEY || "");
    return json({ token, expiresInSeconds: 600 });
  } catch (error) { return failure(error); }
}

export async function PUT(request: NextRequest) {
  try {
    checkOrigin(request);
    const session = await requireSession();
    const { token } = z.object({ token: z.string().max(2048) }).parse(await request.json());
    let payload;
    try { payload = verifyCustomerLink(token, process.env.SUPABASE_SECRET_KEY || ""); }
    catch { throw new HttpError("Código de vinculación inválido o vencido.", 422); }
    if (payload.userId !== session.user.id) throw new HttpError("El código pertenece a otra identidad.", 403);
    const db = administrativeSupabase();
    const { error } = await db.rpc("link_customer_verified", { sid: payload.storeId, cid: payload.customerId, target_user: session.user.id, issuer: payload.issuerId });
    checkDatabase(error);
    return json({ ok: true });
  } catch (error) { return failure(error); }
}
