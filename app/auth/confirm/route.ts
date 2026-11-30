import { NextRequest, NextResponse } from "next/server";
import { serverSupabase } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  if (token && (type === "email" || type === "signup")) {
    try {
      const supabase = await serverSupabase(true);
      const { error } = await supabase.auth.verifyOtp({ token_hash: token, type });
      if (!error) return NextResponse.redirect(new URL("/acceso", request.url));
    } catch {
      return NextResponse.redirect(new URL("/login?confirmation=failed", request.url));
    }
  }
  return NextResponse.redirect(new URL("/login?confirmation=failed", request.url));
}
