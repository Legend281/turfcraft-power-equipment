import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { computeServerCheckoutQuote } from "@/lib/commerce/checkout-calc";
import { listCheckoutPaymentRails } from "@/lib/payments/registry";

const quoteRequestSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(999),
      })
    )
    .min(1),
  shippingMethodCode: z.string().trim().optional().nullable(),
  couponCode: z.string().trim().optional().nullable(),
  shippingState: z.string().trim().max(40).optional().nullable(),
});

export async function POST(request: NextRequest) {
  try {
    const parsed = quoteRequestSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid quote request." },
        { status: 400 }
      );
    }

    const userSupabase = await createServerSupabaseClient();
    const adminSupabase = createAdminSupabaseClient();
    const db = adminSupabase ?? userSupabase;

    if (!db) {
      return NextResponse.json(
        { error: "Database is not configured." },
        { status: 503 }
      );
    }

    let userId: string | null = null;
    if (userSupabase) {
      const {
        data: { user },
      } = await userSupabase.auth.getUser();
      userId = user?.id ?? null;
    }

    const quote = await computeServerCheckoutQuote({
      db,
      items: parsed.data.items,
      shippingMethodCode: parsed.data.shippingMethodCode,
      couponCode: parsed.data.couponCode,
      shippingState: parsed.data.shippingState,
      userId,
    });

    const paymentRails = await listCheckoutPaymentRails(quote.moonpayConfig, {
      amountCents: quote.totalCents,
      billingState: parsed.data.shippingState ?? undefined,
    });

    return NextResponse.json({
      quote: {
        items: quote.items,
        hasFreightLtl: quote.hasFreightLtl,
        hasLocalPickupOnly: quote.hasLocalPickupOnly,
        shippingMethods: quote.shippingMethods,
        selectedShippingMethod: quote.selectedShippingMethod,
        subtotalCents: quote.subtotalCents,
        couponCode: quote.couponCode,
        discountCents: quote.discountCents,
        shippingCents: quote.shippingCents,
        taxRateBps: quote.taxRateBps,
        taxExemptApplied: quote.taxExemptApplied,
        taxCents: quote.taxCents,
        totalCents: quote.totalCents,
        currency: quote.currency,
      },
      paymentRails,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to calculate checkout quote.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
