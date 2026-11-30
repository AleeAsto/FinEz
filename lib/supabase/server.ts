import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { supabaseConfig } from "./config";

export async function serverSupabase(writable = false) {
  const jar = await cookies();
  const { url, key } = supabaseConfig();
  const persistent = jar.get("finez-remember")?.value === "1";
  return createServerClient(url, key, {
    cookieOptions: { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        if (!writable) return;
        values.forEach(({ name, value, options }) => {
          const expires = options.maxAge === 0 ? { maxAge: 0 } : persistent ? {} : { maxAge: undefined, expires: undefined };
          jar.set(name, value, { ...options, ...expires });
        });
      },
    },
  });
}

export function administrativeSupabase() {
  const { url } = supabaseConfig();
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("El alta global requiere SUPABASE_SECRET_KEY solo en el servidor.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}
