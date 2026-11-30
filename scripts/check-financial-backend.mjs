// Read-only: probe schema existence with LIMIT 0. Never print keys or customer data.
import nextEnv from "@next/env";
import { createClient } from "@supabase/supabase-js";

nextEnv.loadEnvConfig(process.cwd());
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key || /YOUR_|placeholder/i.test(url + key)) {
  throw new Error("Configura la URL y la clave privada de Supabase en .env.local. No las pegues en la consola ni en el chat.");
}
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(10_000) }) } });
const tables = ["user", "store", "store_memberships", "customer", "store_defaults", "credit_conditions", "product_service", "credit_sale", "credit_sale_item", "payment_schedule", "payment_statement", "statement_item", "payment", "payment_allocations", "rate_cap"];
for (const table of tables) {
  const column = table === "user" ? "user_id" : ["store_defaults", "store_memberships"].includes(table) ? "store_id" : "id";
  const { error, status } = await db.from(table).select(column).limit(0);
  console.log(`${error ? "PENDIENTE" : "OK"} ${table}: HTTP ${status}${error ? ` (${status === 401 ? "clave rechazada; no se pudo comprobar el esquema" : error.code || "servicio no disponible"})` : ""}`);
  if (error) process.exitCode = 1;
}
