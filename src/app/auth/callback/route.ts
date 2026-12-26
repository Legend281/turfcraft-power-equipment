import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPublicOrigin } from "@/lib/supabase/origin";

const VALID_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

/**
 * Exchanges Supabase Auth PKCE codes or Email OTP token hashes (email confirmation,
 * password reset) for HTTP-only session cookies and redirects safely to the real public origin.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const publicOrigin = getPublicOrigin(request);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type") as EmailOtpType | null;
  const rawNext = searchParams.get("next") ?? "/account";
  const safeNext =
    rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/account";

  const supabase = await createServerSupabaseClient();
  if (supabase) {
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(`${publicOrigin}${safeNext}`);
      }
    } else if (tokenHash && rawType && VALID_OTP_TYPES.has(rawType)) {
      const { error } = await supabase.auth.verifyOtp({
        type: rawType,
        token_hash: tokenHash,
      });
      if (!error) {
        return NextResponse.redirect(`${publicOrigin}${safeNext}`);
      }
    }
  }

  return NextResponse.redirect(
    `${publicOrigin}/login?error=auth_callback_failed`
  );
}
