import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

export function checkOrigin(request: NextRequest) {
  if (request.headers.get("origin") !== new URL(process.env.APP_URL || request.url).origin) {
    throw new HttpError("Origen de solicitud no autorizado.", 403);
  }
}

export function checkDatabase(error: { code?: string; message: string } | null) {
  if (!error) return;
  if (/invalid api key/i.test(error.message)) throw new HttpError("Supabase rechazó la conexión por una clave API inválida. El administrador debe corregir la configuración antes de reintentar.", 503);
  if (error.code === "42501") throw new HttpError("No tienes autorización para esta operación.", 403);
  if (error.code === "23505") throw new HttpError("El documento, código, RUC o clave de solicitud ya están registrados.", 409);
  if (error.code === "22023") throw new HttpError(error.message, 422);
  if (["23514", "23502", "22P02", "22003", "22007", "22008"].includes(error.code ?? "")) throw new HttpError("Los datos no cumplen las restricciones del modelo. Revisa importes, fechas, tasas y campos obligatorios.", 422);
  if (error.code === "23P01") throw new HttpError("La vigencia se superpone con un periodo ya registrado.", 409);
  if (error.code === "23503") throw new HttpError("La operación referencia datos que no pertenecen a este negocio o cliente.", 422);
  if (error.code === "P0002") throw new HttpError("No se encontró el negocio.", 404);
  throw new HttpError("No se pudo completar la operación en Supabase. Comprueba la configuración y reintenta.", 503);
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export function failure(error: unknown) {
  if (error instanceof ZodError) return json({ error: error.issues[0]?.message || "Datos inválidos." }, 400);
  if (error instanceof SyntaxError) return json({ error: "Solicitud inválida." }, 400);
  if (error instanceof HttpError) return json({ error: error.message }, error.status);
  return json({ error: "No se pudo acceder al backend. Revisa la configuración de Supabase e inténtalo nuevamente." }, 503);
}
