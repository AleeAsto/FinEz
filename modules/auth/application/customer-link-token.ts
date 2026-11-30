import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const payloadSchema = z.object({ storeId: z.uuid(), customerId: z.uuid(), userId: z.uuid(), issuerId: z.uuid(), expiresAt: z.number().int() });
export type CustomerLink = z.infer<typeof payloadSchema>;

export function signCustomerLink(payload: CustomerLink, secret: string) {
  if (!secret) throw new Error("Falta la clave privada de servidor.");
  const body = Buffer.from(JSON.stringify(payloadSchema.parse(payload))).toString("base64url");
  return `${body}.${createHmac("sha256", secret).update(`finez-customer-link:${body}`).digest("base64url")}`;
}
export function verifyCustomerLink(token: string, secret: string, now = Date.now()) {
  if (!secret || token.length > 2048) throw new Error("Código de vinculación inválido.");
  const parts = token.split(".");
  if (parts.length !== 2) throw new Error("Código de vinculación inválido.");
  const [body, signature] = parts;
  const expected = createHmac("sha256", secret).update(`finez-customer-link:${body}`).digest();
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new Error("Código de vinculación inválido.");
  const payload = payloadSchema.parse(JSON.parse(Buffer.from(body, "base64url").toString("utf8")));
  if (payload.expiresAt <= now || payload.expiresAt > now + 10 * 60_000) throw new Error("El código de vinculación ha vencido.");
  return payload;
}
