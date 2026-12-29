import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { enforceRateLimit } from "@/lib/security/rate-limit";

const pullRequestSchema = z.object({
  requesterName: z.string().trim().min(2).max(120),
  requesterContact: z.string().trim().min(4).max(160),
  mowerBrand: z.string().trim().max(80).optional().default(""),
  mowerModel: z.string().trim().max(120).optional().default(""),
  donorStockNumber: z.string().trim().max(40).optional().default(""),
  partNeeded: z.string().trim().min(3).max(2000),
});

export async function POST(request: NextRequest) {
  const limited = enforceRateLimit(request, {
    key: "junkyard-pull",
    limit: 8,
    windowMs: 10 * 60 * 1000,
    message: "Too many part pull requests submitted. Please wait a few minutes.",
  });
  if (limited) return limited;

  const body = await request.json().catch(() => null);
  const parsed = pullRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: "Please enter your name, phone/email, and the part needed.",
      },
      { status: 400 }
    );
  }

  const codeSuffix = crypto.randomInt(1000, 9999);
  const ticketCode = `JY-REQ-${codeSuffix}`;
  const supabase = await createServerSupabaseClient();

  if (!supabase) {
    return NextResponse.json({
      ok: true,
      persisted: false,
      ticketCode,
    });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let matchedUnitId: string | null = null;
  if (parsed.data.donorStockNumber) {
    const { data: unit } = await supabase
      .from("junkyard_units")
      .select("id")
      .eq("yard_stock_number", parsed.data.donorStockNumber.toUpperCase())
      .maybeSingle();
    matchedUnitId = unit?.id ?? null;
  }

  const { error } = await supabase.from("junkyard_pull_requests").insert({
    ticket_code: ticketCode,
    user_id: user?.id ?? null,
    junkyard_unit_id: matchedUnitId,
    requester_name: parsed.data.requesterName,
    requester_contact: parsed.data.requesterContact,
    mower_brand: parsed.data.mowerBrand || null,
    mower_model: parsed.data.mowerModel || null,
    donor_stock_number: parsed.data.donorStockNumber || null,
    part_needed: parsed.data.partNeeded,
  });

  if (error) {
    return NextResponse.json(
      { ok: false, message: "Unable to log yard request. Please try again." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    persisted: true,
    ticketCode,
  });
}
