import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@utils/supabase/server";

/**
 * Landing URL for Supabase email links (password reset).
 * Supabase redirects here with `?code=…` (PKCE flow); we exchange it for a
 * session cookie, then continue to `next` (internal paths only).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/admin";
  // Only allow internal admin paths, never an external redirect.
  const next =
    nextParam.startsWith("/admin") && !nextParam.startsWith("//")
      ? nextParam
      : "/admin";

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/admin/login?error=lien-invalide`);
}
