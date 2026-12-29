import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { enforceRateLimit } from "@/lib/security/rate-limit";

const contactSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(40).optional().default(""),
  topic: z.string().trim().min(2).max(120),
  equipmentBrand: z.string().trim().max(80).optional().default(""),
  modelOrMpn: z.string().trim().max(120).optional().default(""),
  message: z.string().trim().min(5).max(3000),
});

export async function POST(request: NextRequest) {
  const limited = enforceRateLimit(request, {
    key: "contact",
    limit: 8,
    windowMs: 10 * 60 * 1000,
    message: "Too many contact inquiries submitted. Please try again in a few minutes.",
  });
  if (limited) return limited;

  const body = await request.json().catch(() => null);
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: "Please complete your name, valid email, and message.",
      },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({
      ok: true,
      persisted: false,
      message:
        "Your inquiry was validated locally. Connect Supabase & Resend to save inquiries and alert the counter.",
    });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from("contact_inquiries").insert({
    user_id: user?.id ?? null,
    full_name: parsed.data.fullName,
    email: parsed.data.email.toLowerCase(),
    phone: parsed.data.phone || null,
    topic: parsed.data.topic,
    equipment_brand: parsed.data.equipmentBrand || null,
    model_or_mpn: parsed.data.modelOrMpn || null,
    message: parsed.data.message,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, message: "Could not submit your inquiry. Please try again." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    persisted: true,
    message:
      "Inquiry received by our parts counter. We will follow up within 1 business day.",
  });
}
