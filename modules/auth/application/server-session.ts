import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { serverSupabase } from "@/lib/supabase/server";
import { checkDatabase, HttpError } from "@/lib/http";
import { sessionHome, type AccessContext, type AuthSession, type UserRole } from "../domain/auth";

export async function readSession(writable = false): Promise<AuthSession | null> {
  const supabase = await serverSupabase(writable);
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) {
    if (error.status === 400 || error.status === 401 || error.status === 403 || error.name === "AuthSessionMissingError") return null;
    throw new HttpError("No se pudo verificar tu identidad con Supabase.", 503);
  }
  if (!user) return null;
  const { data: profile, error: profileError } = await supabase.from("user").select("first_name,last_name,phone,status,is_global_admin,must_change_password").eq("user_id", user.id).single();
  checkDatabase(profileError);
  if (!profile || profile.status !== "ACTIVE") throw new HttpError("Tu cuenta está deshabilitada. Contacta al administrador.", 403);
  const { data, error: contextsError } = await supabase.rpc("access_contexts");
  checkDatabase(contextsError);
  const contexts = profile.must_change_password ? [] : data as AccessContext[];
  const selected = (await cookies()).get("finez-context")?.value;
  const active = contexts.find((item) => item.id === selected) ?? contexts[0];
  const { data: tokenData } = await supabase.auth.getSession();
  return {
    mustChangePassword: profile.must_change_password,
    user: { id: user.id, email: user.email || "", firstName: profile.first_name, lastName: profile.last_name,
      phone: profile.phone || "", role: active?.role ?? "STORE_ADMIN", storeId: active?.store?.id ?? null, customerId: active?.customerId },
    store: active?.store ?? null, contexts, activeContextId: active?.id ?? null,
    expiresAt: (tokenData.session?.expires_at ?? 0) * 1000,
  };
}

export async function requireSession() {
  const session = await readSession(true);
  if (!session) throw new HttpError("Inicia sesión para continuar.", 401);
  if (session.mustChangePassword) throw new HttpError("Cambia tu contraseña provisional antes de continuar.", 403);
  return session;
}

export async function requireGlobalAdmin() {
  const session = await requireSession();
  if (!session.contexts.some((item) => item.role === "SYSTEM_ADMIN")) throw new HttpError("Acceso reservado al administrador global.", 403);
  return session;
}

export async function protectPage(role: UserRole) {
  const session = await readSession();
  if (!session) redirect("/login");
  if (session.mustChangePassword) redirect("/cambiar-contrasena");
  const active = session.contexts.find((item) => item.id === session.activeContextId);
  if (active?.role !== role) redirect(sessionHome(session));
  return session;
}
