import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { enforceRateLimit } from "@/lib/security/rate-limit";

const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  source: z.string().trim().max(64).optional().default("homepage"),
});

export async function POST(request: NextRequest) {
  const limited = enforceRateLimit(request, {
    key: "newsletter",
    limit: 10,
    windowMs: 10 * 60 * 1000,
    message: "Too many signup attempts. Please wait a few minutes and try again.",
  });
  if (limited) return limited;

  const body = await request.json().catch(() => null);
  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const admin = createAdminSupabaseClient();
  const supabase = admin ?? (await createServerSupabaseClient());

  if (!supabase) {
    return NextResponse.json({
      ok: true,
      persisted: false,
      message:
        "Subscribed locally (connect Supabase credentials to save subscribers to PostgreSQL).",
    });
  }

  if (admin) {
    const { error } = await admin
      .from("newsletter_subscribers")
      .upsert(
        { email, source: parsed.data.source, is_active: true },
        { onConflict: "email" }
      );

    if (error) {
      return NextResponse.json(
        { ok: false, message: "Could not save subscription. Please try again." },
        { status: 500 }
      );
    }
  } else {
    // Public anon RLS permits INSERT only; treat duplicate unique violation (23505) as already subscribed
    const { error } = await supabase.from("newsletter_subscribers").insert({
      email,
      source: parsed.data.source,
      is_active: true,
    });

    if (error && error.code !== "23505") {
      return NextResponse.json(
        { ok: false, message: "Could not save subscription. Please try again." },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({
    ok: true,
    persisted: true,
    message: "You're subscribed to TurfCraft Power Equipment inventory alerts.",
  });
}
