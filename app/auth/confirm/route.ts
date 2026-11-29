import { NextRequest, NextResponse } from "next/server";
import { serverSupabase } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  if (token && (type === "email" || type === "recovery" || type === "signup" || type === "invite")) {
    try {
      const supabase = await serverSupabase(true);
      const { error } = await supabase.auth.verifyOtp({ token_hash: token, type });
      if (!error) return NextResponse.redirect(new URL(type === "recovery" || type === "invite" ? "/actualizar-clave" : "/acceso", request.url));
    } catch {
      return NextResponse.redirect(new URL("/login?confirmation=failed", request.url));
    }
  }
  return NextResponse.redirect(new URL("/login?confirmation=failed", request.url));
}
