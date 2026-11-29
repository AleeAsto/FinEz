import { HttpError } from "../../../lib/http";

export function loginError(error: { code?: string; status?: number }) {
  if (error.code === "invalid_credentials") return new HttpError("El correo o la contraseña no son correctos.", 401);
  if (error.code === "email_not_confirmed") return new HttpError("Confirma tu correo antes de iniciar sesión.", 401);
  if (error.status === 429) return new HttpError("Se realizaron demasiados intentos. Espera unos minutos y vuelve a ingresar.", 429);
  if (error.code === "user_banned") return new HttpError("Tu cuenta está deshabilitada. Contacta al administrador.", 403);
  return new HttpError("No se pudo completar el inicio de sesión con Supabase. Reintenta; si persiste, revisa la configuración del servicio.", 503);
}
