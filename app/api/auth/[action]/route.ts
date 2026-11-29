import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { z } from "zod";
import { checkOrigin, failure, HttpError, json } from "@/lib/http";
import { administrativeSupabase, serverSupabase } from "@/lib/supabase/server";
import { firstPasswordSchema, loginSchema, registrationSchema } from "@/modules/auth/application/validation";
import { readSession, requireSession } from "@/modules/auth/application/server-session";
import { loginError } from "@/modules/auth/application/login-error";

const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };

export async function GET(_request: NextRequest, { params }: RouteContext<"/api/auth/[action]">) {
  try {
    if ((await params).action !== "session") throw new HttpError("Ruta no encontrada.", 404);
    return json(await readSession(true));
  } catch (error) { return failure(error); }
}

export async function POST(request: NextRequest, { params }: RouteContext<"/api/auth/[action]">) {
  try {
    checkOrigin(request);
    const { action } = await params;
    const jar = await cookies();
    if (action === "first-password") {
      const session = await readSession(true);
      if (!session) throw new HttpError("Inicia sesión para continuar.", 401);
      if (!session.mustChangePassword) throw new HttpError("Tu cuenta ya tiene una contraseña personal.", 409);
      const input = firstPasswordSchema.parse(await request.json());
      const supabase = await serverSupabase(true);
      const verified = await supabase.auth.signInWithPassword({ email: session.user.email, password: input.currentPassword });
      if (verified.error || verified.data.user?.id !== session.user.id) throw new HttpError("La contraseña provisional no es correcta.", 400);
      const changed = await supabase.auth.updateUser({ password: input.password });
      if (changed.error) throw new HttpError("No se pudo cambiar la contraseña. Revisa los requisitos e inténtalo de nuevo.", 400);
      const revoked = await supabase.auth.signOut({ scope: "others" });
      if (revoked.error) throw new HttpError("La contraseña cambió, pero falta cerrar otras sesiones. Reintenta con tu contraseña nueva como la actual.", 503);
      const { error } = await administrativeSupabase().from("user").update({ must_change_password: false, updated_at: new Date().toISOString() }).eq("user_id", session.user.id);
      if (error) throw new HttpError("La contraseña cambió, pero falta habilitar el acceso. Reintenta indicando tu contraseña nueva como la actual.", 503);
      return json(await readSession(true));
    }
    if (action === "login") {
      const input = loginSchema.parse(await request.json());
      jar.set("finez-remember", input.rememberMe ? "1" : "0", { ...cookieOptions, ...(input.rememberMe ? { maxAge: 60 * 60 * 24 * 365 } : {}) });
      jar.delete("finez-context");
      const supabase = await serverSupabase(true);
      const { error } = await supabase.auth.signInWithPassword({ email: input.identifier, password: input.password });
      if (error) {
        console.warn("Supabase login failed", { code: error.code, status: error.status });
        throw loginError(error);
      }
      return json(await readSession(true));
    }
    if (action === "register") {
      const input = registrationSchema.parse(await request.json());
      const supabase = await serverSupabase(true);
      const { data, error } = await supabase.auth.signUp({ email: input.email, password: input.password,
        options: { emailRedirectTo: `${process.env.APP_URL || request.nextUrl.origin}/auth/confirm`, data: {
          first_name: input.firstName, last_name: input.lastName, phone: input.phone,
          initial_store: input.store, registration_key: input.requestId,
        } },
      });
      if (error) throw new HttpError("No se pudo completar el registro. Revisa si el correo o RUC ya están registrados; si hubo un error de conexión, intenta iniciar sesión antes de repetirlo.", 400);
      if (!data.user || data.user.identities?.length === 0) throw new HttpError("Si ya tienes una cuenta, inicia sesión o contacta al administrador. No se creó otro negocio.", 409);
      if (data.session) await supabase.auth.signOut({ scope: "local" });
      return json({ email: input.email, status: "PENDING_APPROVAL" }, 201);
    }
    if (action === "logout") {
      const supabase = await serverSupabase(true);
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw new HttpError("No se pudo cerrar la sesión. Reintenta.", 503);
      jar.delete("finez-context"); jar.delete("finez-remember");
      return json({ ok: true });
    }
    if (action === "context") {
      const session = await requireSession();
      const { id } = z.object({ id: z.string().max(100) }).parse(await request.json());
      if (!session.contexts.some((context) => context.id === id)) throw new HttpError("Este contexto ya no está autorizado.", 403);
      jar.set("finez-context", id, { ...cookieOptions, ...(jar.get("finez-remember")?.value === "1" ? { maxAge: 60 * 60 * 24 * 365 } : {}) });
      return json(await readSession(true));
    }
    throw new HttpError("Ruta no encontrada.", 404);
  } catch (error) { return failure(error); }
}
