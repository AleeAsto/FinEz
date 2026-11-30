import { NextRequest } from "next/server";
import { checkDatabase, checkOrigin, failure, HttpError, json } from "@/lib/http";
import { serverSupabase } from "@/lib/supabase/server";
import { readSession, requireSession } from "@/modules/auth/application/server-session";
import { changePasswordSchema, profileSchema } from "@/modules/auth/application/validation";

export async function PATCH(request: NextRequest) {
  try {
    checkOrigin(request); await requireSession();
    const details = profileSchema.parse(await request.json());
    const db = await serverSupabase(true);
    const { error } = await db.rpc("update_own_profile", { details });
    checkDatabase(error);
    return json(await readSession(true));
  } catch (error) { return failure(error); }
}

export async function POST(request: NextRequest) {
  try {
    checkOrigin(request);
    const session = await requireSession();
    const input = changePasswordSchema.parse(await request.json());
    const db = await serverSupabase(true);
    const verified = await db.auth.signInWithPassword({ email: session.user.email, password: input.currentPassword });
    if (verified.error || verified.data.user?.id !== session.user.id) throw new HttpError("La contraseña actual no es correcta.", 400);
    const changed = await db.auth.updateUser({ password: input.password });
    if (changed.error) throw new HttpError("No se pudo cambiar la contraseña. Revisa los requisitos y reintenta.", 400);
    const revoked = await db.auth.signOut({ scope: "others" });
    return json({ warning: revoked.error ? "La contraseña cambió, pero no se pudieron cerrar las otras sesiones. Cierra esas sesiones manualmente." : null });
  } catch (error) { return failure(error); }
}
