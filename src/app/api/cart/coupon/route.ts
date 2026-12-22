import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/utils";

const couponSchema = z.object({
  code: z.string().trim().min(1).max(64),
  subtotalCents: z.number().int().min(0),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = couponSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: "Enter a valid promo code." },
      { status: 400 }
    );
  }

  const normalized = parsed.data.code.toUpperCase();
  const { subtotalCents } = parsed.data;
  const supabase = await createServerSupabaseClient();

  if (supabase) {
    const { data: coupon } = await supabase
      .from("coupons")
      .select("*")
      .eq("code", normalized)
      .eq("is_active", true)
      .maybeSingle();

    if (coupon) {
      const now = Date.now();
      if (coupon.starts_at && new Date(coupon.starts_at).getTime() > now) {
        return NextResponse.json({
          ok: false,
          message: "This promotion is not active yet.",
        });
      }
      if (coupon.expires_at && new Date(coupon.expires_at).getTime() < now) {
        return NextResponse.json({
          ok: false,
          message: "This promo code has expired.",
        });
      }
      if (
        coupon.usage_limit != null &&
        coupon.usage_count >= coupon.usage_limit
      ) {
        return NextResponse.json({
          ok: false,
          message: "This promo code has reached its redemption limit.",
        });
      }
      if (subtotalCents < Number(coupon.min_order_cents)) {
        return NextResponse.json({
          ok: false,
          message: `${coupon.code} requires a minimum subtotal of ${formatMoney(Number(coupon.min_order_cents))}.`,
        });
      }

      let discountCents =
        coupon.discount_type === "percentage"
          ? Math.round((subtotalCents * Number(coupon.discount_value)) / 100)
          : Math.min(subtotalCents, Number(coupon.discount_value));

      if (coupon.max_discount_cents != null) {
        discountCents = Math.min(
          discountCents,
          Number(coupon.max_discount_cents)
        );
      }

      return NextResponse.json({
        ok: true,
        code: coupon.code,
        discountCents,
        message:
          coupon.discount_type === "percentage"
            ? `${coupon.code} applied (${coupon.discount_value}% off).`
            : `${coupon.code} applied (${formatMoney(discountCents)} off).`,
      });
    }

    return NextResponse.json({
      ok: false,
      message: "Promo code not recognized or inactive.",
    });
  }

  // Dev fallback when Supabase is not yet connected
  if (normalized === "SPRING10") {
    if (subtotalCents < 10000) {
      return NextResponse.json({
        ok: false,
        message: "SPRING10 requires a minimum subtotal of $100.00.",
      });
    }
    const discountCents = Math.round(subtotalCents * 0.1);
    return NextResponse.json({
      ok: true,
      code: "SPRING10",
      discountCents,
      message: "SPRING10 applied (10% off).",
    });
  }

  return NextResponse.json({
    ok: false,
    message: "Code not recognized. Try SPRING10 in preview mode.",
  });
}
