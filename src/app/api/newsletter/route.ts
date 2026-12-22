import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  source: z.string().trim().max(64).optional().default("homepage"),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const supabase = await createServerSupabaseClient();

  if (!supabase) {
    return NextResponse.json({
      ok: true,
      persisted: false,
      message:
        "Subscribed locally (connect Supabase credentials to save subscribers to PostgreSQL).",
    });
  }

  const { error } = await supabase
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

  return NextResponse.json({
    ok: true,
    persisted: true,
    message: "Subscribed to TurfCraft Power Equipment inventory alerts.",
  });
}
