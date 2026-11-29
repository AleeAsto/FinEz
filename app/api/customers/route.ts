import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { checkDatabase, checkOrigin, failure, HttpError, json } from "@/lib/http";
import { administrativeSupabase, serverSupabase } from "@/lib/supabase/server";
import { requireSession } from "@/modules/auth/application/server-session";
import { customerSchema } from "@/modules/merchant/application/financial-validation";

async function merchant(storeId: string) {
  const session = await requireSession();
  if (!session.contexts.some((c) => c.role === "STORE_ADMIN" && c.store?.id === storeId)) throw new HttpError("No administras este negocio.", 403);
  return session;
}

export async function GET(request: NextRequest) {
  try {
    const storeId = z.uuid().parse(request.nextUrl.searchParams.get("storeId"));
    const document = z.string().regex(/^\d{8}$/, "Ingresa un DNI de ocho dígitos.").parse(request.nextUrl.searchParams.get("dni"));
    await merchant(storeId);
    const db = await serverSupabase(true);
    const { data, error } = await db.rpc("customer_identity_lookup", { sid: storeId, document });
    checkDatabase(error);
    return json(data);
  } catch (error) { return failure(error); }
}

export async function POST(request: NextRequest) {
  try {
    checkOrigin(request);
    const input = z.object({ storeId: z.uuid(), requestId: z.uuid(), identityConfirmed: z.literal(true), data: customerSchema }).parse(await request.json());
    const session = await merchant(input.storeId);
    const db = await serverSupabase(true);
    const probe = await db.rpc("customer_identity_lookup", { sid: input.storeId, document: input.data.document_number });
    checkDatabase(probe.error);
    const validation = await db.rpc("check_customer_registration", { sid: input.storeId, details: input.data });
    checkDatabase(validation.error);
    const admin = administrativeSupabase();
    const findIdentity = () => admin.from("user").select("user_id,status,must_change_password,customer_provisioning_key,customer_provisioned_by").eq("dni", input.data.document_number).maybeSingle();
    let identity = await findIdentity();
    checkDatabase(identity.error);
    const sameAttempt = identity.data?.customer_provisioning_key === input.requestId && identity.data?.customer_provisioned_by === session.user.id;
    if (probe.data.customerId && probe.data.customerId !== input.data.id && !sameAttempt) throw new HttpError("Este cliente ya está registrado en el negocio. Abre su ficha para editarlo.", 409);
    // A retry of the same authorized registration derives the same initial password.
    // It is never stored in application tables and never resets an existing account.
    const interruptedRegistration = !probe.data.customerId && identity.data?.must_change_password && identity.data.customer_provisioned_by === session.user.id && identity.data.customer_provisioning_key;
    const passwordRequestId = interruptedRegistration ? identity.data!.customer_provisioning_key : input.requestId;
    const password = `Fz!7${createHmac("sha256", process.env.SUPABASE_SECRET_KEY!).update(`customer-password:${session.user.id}:${passwordRequestId}:${input.data.document_number}`).digest("base64url").slice(0, 20)}`;
    if (!identity.data) {
      const email = z.email("Ingresa el correo del cliente para crear su cuenta.").parse(input.data.email?.trim().toLowerCase());
      const parts = input.data.full_name.trim().split(/\s+/);
      const created = await admin.auth.admin.createUser({
        email, password, email_confirm: true,
        user_metadata: { first_name: parts[0], last_name: parts.slice(1).join(" "), phone: input.data.phone },
        app_metadata: { customer_dni: input.data.document_number, customer_provisioning_key: input.requestId, customer_provisioned_by: session.user.id },
      });
      // The unique DNI resolves concurrent creation and ambiguous network retries.
      identity = await findIdentity();
      checkDatabase(identity.error);
      if (!identity.data) {
        if (!created.error) throw new HttpError("La cuenta se creó, pero no se completó su perfil. Reintenta sin cerrar este formulario.", 503);
        const code = created.error.code ?? "auth_error";
        const messages: Record<string, string> = {
          email_exists: "Ese correo ya tiene una cuenta sin este DNI. Contacta al administrador global; no se cambió su contraseña.",
          email_exists_in_identity: "Ese correo ya tiene una cuenta sin este DNI. Contacta al administrador global; no se cambió su contraseña.",
          email_address_invalid: "Supabase rechazó el formato del correo. Comprueba la dirección ingresada.",
          email_address_not_authorized: "La configuración de Supabase no permite crear una cuenta con ese correo.",
          weak_password: "Supabase rechazó la contraseña provisional por su política de seguridad. Contacta al administrador.",
          unexpected_failure: "Supabase no pudo guardar la cuenta. El administrador debe revisar el registro de errores de Auth.",
        };
        throw new HttpError(`${messages[code] ?? "Supabase rechazó la creación de la cuenta. Reintenta sin cerrar el formulario."} (${code})`, 409);
      }
    }
    if (identity.data.status !== "ACTIVE") throw new HttpError("La cuenta está deshabilitada.", 409);
    const details = sameAttempt && probe.data.customerId ? { ...input.data, id: probe.data.customerId } : input.data;
    const { data, error } = await db.rpc("register_customer_by_dni", { sid: input.storeId, details });
    checkDatabase(error);
    const credentialsAvailable = identity.data.must_change_password && (identity.data.customer_provisioning_key === input.requestId || interruptedRegistration) && identity.data.customer_provisioned_by === session.user.id;
    let credentials;
    if (credentialsAvailable) {
      const account = await admin.auth.admin.getUserById(identity.data.user_id);
      if (account.error || !account.data.user.email) throw new HttpError("La ficha quedó guardada, pero no se recuperaron las credenciales. Reintenta con los mismos datos.", 503);
      credentials = { email: account.data.user.email, password };
    }
    return json({ ...data, credentials, existingAccount: !credentialsAvailable });
  } catch (error) { return failure(error); }
}

export async function DELETE(request: NextRequest) {
  try {
    checkOrigin(request);
    const input = z.object({ storeId: z.uuid(), customerId: z.uuid() }).parse(await request.json());
    await merchant(input.storeId);
    const db = await serverSupabase(true);
    const { error } = await db.rpc("delete_customer_file", { sid: input.storeId, cid: input.customerId });
    checkDatabase(error);
    return json({ ok: true });
  } catch (error) { return failure(error); }
}
