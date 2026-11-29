import { NextRequest } from "next/server";
import { z } from "zod";
import { administrativeSupabase, serverSupabase } from "@/lib/supabase/server";
import { checkDatabase, checkOrigin, failure, HttpError, json } from "@/lib/http";
import { requireGlobalAdmin, requireSession } from "@/modules/auth/application/server-session";
import { registrationSchema, storeSchema } from "@/modules/auth/application/validation";

export async function GET() {
  try {
    await requireGlobalAdmin();
    const supabase = await serverSupabase(true);
    const { data, error } = await supabase.rpc("admin_registrations");
    checkDatabase(error);
    return json(data);
  } catch (error) { return failure(error); }
}

export async function POST(request: NextRequest) {
  try {
    checkOrigin(request);
    const session = await requireGlobalAdmin();
    const input = registrationSchema.parse(await request.json());
    const supabase = await serverSupabase(true);
    const { data: previous, error: lookupError } = await supabase.from("store").select("id,created_by").eq("registration_key", input.requestId).maybeSingle();
    checkDatabase(lookupError);
    if (previous) {
      if (previous.created_by !== session.user.id) throw new HttpError("La solicitud pertenece a otro administrador.", 409);
      return json({ ok: true });
    }
    const admin = administrativeSupabase();
    const { error } = await admin.auth.admin.createUser({ email: input.email, password: input.password,
      email_confirm: true, app_metadata: { provisioned_by: session.user.id },
      user_metadata: { first_name: input.firstName, last_name: input.lastName, phone: input.phone, initial_store: input.store, registration_key: input.requestId },
    });
    if (error) {
      const { data: committed, error: retryError } = await supabase.from("store").select("id,created_by").eq("registration_key", input.requestId).maybeSingle();
      checkDatabase(retryError);
      if (committed?.created_by === session.user.id) return json({ ok: true });
      throw new HttpError("No se pudo crear el responsable y su negocio. El correo debe corresponder a una identidad nueva y el RUC no debe estar registrado. Puedes reintentar la misma solicitud.", 409);
    }
    return json({ ok: true }, 201);
  } catch (error) { return failure(error); }
}

export async function PATCH(request: NextRequest) {
  try {
    checkOrigin(request);
    await requireGlobalAdmin();
    const input = z.object({ storeId: z.uuid(), details: storeSchema.optional(), enabled: z.boolean().optional() })
      .refine((v) => v.details !== undefined || v.enabled !== undefined).parse(await request.json());
    const supabase = await serverSupabase(true);
    const { error } = await supabase.rpc("admin_update_store", { sid: input.storeId, details: input.details ?? null, enabled: input.enabled ?? null });
    checkDatabase(error);
    return json({ ok: true });
  } catch (error) { return failure(error); }
}

export async function PUT(request: NextRequest) {
  try {
    checkOrigin(request);
    await requireSession();
    const input = z.object({ store: storeSchema, requestId: z.uuid() }).parse(await request.json());
    const supabase = await serverSupabase(true);
    const { data, error } = await supabase.rpc("request_store", { details: input.store, request_key: input.requestId });
    checkDatabase(error);
    return json({ id: data }, 201);
  } catch (error) { return failure(error); }
}
