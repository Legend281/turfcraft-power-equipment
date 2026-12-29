import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { computeServerCheckoutQuote } from "@/lib/commerce/checkout-calc";
import { resolvePaymentProvider } from "@/lib/payments/registry";
import { getSiteUrl } from "@/lib/seo/metadata";
import { buildOrderReceivedEmail } from "@/lib/email/templates";
import { sendTransactionalEmail } from "@/lib/email/resend";
import type { Json } from "@/types/database";

const addressInputSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required.").max(80),
  lastName: z.string().trim().min(1, "Last name is required.").max(80),
  company: z.string().trim().max(150).optional().nullable(),
  line1: z.string().trim().min(3, "Street address is required.").max(200),
  line2: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().min(2, "City is required.").max(100),
  state: z.string().trim().min(2, "State is required.").max(40),
  postalCode: z.string().trim().min(3, "ZIP / Postal code is required.").max(20),
  country: z.string().trim().min(2).max(2).default("US"),
});

const createOrderSchema = z.object({
  customerEmail: z.string().trim().email("Valid email address is required."),
  customerPhone: z.string().trim().max(40).optional().nullable(),
  shippingAddress: addressInputSchema,
  billingSameAsShipping: z.boolean().default(true),
  billingAddress: addressInputSchema.optional().nullable(),
  shippingMethodCode: z.string().trim().min(1),
  paymentProvider: z.enum([
    "moonpay_commerce",
    "hosted_card",
    "ach",
    "sandbox_test",
  ]),
  couponCode: z.string().trim().optional().nullable(),
  customerNotes: z.string().trim().max(1000).optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(999),
      })
    )
    .min(1, "Your cart is empty."),
});

export async function POST(request: NextRequest) {
  try {
    const limited = enforceRateLimit(request, {
      key: "checkout-create-order",
      limit: 12,
      windowMs: 10 * 60 * 1000,
      message: "Too many checkout attempts. Please wait a moment and try again.",
    });
    if (limited) return limited;

    const parsed = createOrderSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Please review checkout fields.",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const billingAddress = input.billingSameAsShipping
      ? input.shippingAddress
      : input.billingAddress ?? input.shippingAddress;

    const userSupabase = await createServerSupabaseClient();
    const adminSupabase = createAdminSupabaseClient();
    const db = adminSupabase ?? userSupabase;

    if (!db) {
      return NextResponse.json(
        {
          error:
            "Checkout backend requires Supabase credentials. Configure your environment variables to create live orders.",
        },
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

    // 1. Authoritative server-side price, stock, shipping & tax computation
    const quote = await computeServerCheckoutQuote({
      db,
      items: input.items,
      shippingMethodCode: input.shippingMethodCode,
      couponCode: input.couponCode,
      shippingState: input.shippingAddress.state,
      userId,
    });

    // 2. Verify selected payment provider eligibility
    const provider = resolvePaymentProvider(
      input.paymentProvider,
      quote.moonpayConfig
    );
    const eligibility = await provider.isEligible({
      amountCents: quote.totalCents,
      billingState: billingAddress.state,
      billingCountry: billingAddress.country,
    });

    if (!eligibility.eligible) {
      return NextResponse.json(
        {
          error:
            eligibility.reason ??
            `${provider.displayName} is not available for this order.`,
        },
        { status: 400 }
      );
    }

    // 3. Generate unique order number
    let orderNumber = `TC-${new Date().getFullYear()}-${Math.floor(
      10000 + Math.random() * 89999
    )}`;
    if (adminSupabase) {
      const { data: generated } = await adminSupabase.rpc(
        "generate_order_number"
      );
      if (typeof generated === "string" && generated.length > 0) {
        orderNumber = generated;
      }
    }

    const customerName =
      `${input.shippingAddress.firstName} ${input.shippingAddress.lastName}`.trim();

    // 4. Create Order in UNPAID / PENDING state (NEVER marked paid here!)
    const { data: order, error: orderErr } = await db
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: userId,
        customer_email: input.customerEmail.toLowerCase(),
        customer_phone: input.customerPhone || null,
        customer_name: customerName,
        shipping_address_snapshot: input.shippingAddress as unknown as Json,
        billing_address_snapshot: billingAddress as unknown as Json,
        shipping_method_snapshot: quote.selectedShippingMethod as unknown as Json,
        coupon_code_snapshot: quote.couponCode,
        subtotal_cents: quote.subtotalCents,
        discount_cents: quote.discountCents,
        shipping_cents: quote.shippingCents,
        tax_cents: quote.taxCents,
        total_cents: quote.totalCents,
        currency: quote.currency,
        payment_status: "pending",
        fulfillment_status: "pending",
        inventory_deducted: false,
        customer_notes: input.customerNotes || null,
      })
      .select("id, order_number, total_cents, currency")
      .single();

    if (orderErr || !order) {
      return NextResponse.json(
        {
          error:
            orderErr?.message ??
            "Could not create order. Ensure SUPABASE_SERVICE_ROLE_KEY is configured for guest checkout.",
        },
        { status: 400 }
      );
    }

    // 5. Insert immutable order_items snapshots
    const { error: itemsErr } = await db.from("order_items").insert(
      quote.items.map((item) => ({
        order_id: order.id,
        product_id: item.productId,
        product_title: item.name,
        product_slug: item.slug,
        sku: item.sku,
        mpn: item.mpn,
        condition: item.condition,
        shipping_class: item.shippingClass,
        image_url: item.imageUrl,
        unit_price_cents: item.unitPriceCents,
        quantity: item.quantity,
        line_total_cents: item.lineTotalCents,
      }))
    );

    if (itemsErr) {
      return NextResponse.json({ error: itemsErr.message }, { status: 400 });
    }

    // 6. Create server-side Payment Session with unique idempotency key
    const idempotencyKey = `pay_${order.id}_${crypto
      .randomBytes(6)
      .toString("hex")}`;
    const siteUrl = getSiteUrl();

    const sessionResult = await provider.createPaymentSession({
      orderId: order.id,
      orderNumber: order.order_number,
      amountCents: order.total_cents,
      currency: order.currency,
      customerEmail: input.customerEmail.toLowerCase(),
      billingState: billingAddress.state,
      billingCountry: billingAddress.country,
      idempotencyKey,
      returnUrl: `${siteUrl}/checkout/confirmation?order=${encodeURIComponent(
        order.order_number
      )}`,
      cancelUrl: `${siteUrl}/checkout`,
    });

    // 7. Persist payment transaction record
    const { error: payErr } = await db.from("payments").insert({
      order_id: order.id,
      provider: sessionResult.provider,
      provider_session_id: sessionResult.providerSessionId,
      idempotency_key: idempotencyKey,
      amount_cents: order.total_cents,
      fee_cents: 0,
      currency: order.currency,
      settlement_mode: sessionResult.isSandbox
        ? "sandbox_development_mode"
        : quote.moonpayConfig.settlement_mode,
      status: sessionResult.status,
      raw_payload: {
        isSandbox: sessionResult.isSandbox,
        checkoutUrl: sessionResult.checkoutUrl,
      } as Json,
    });

    if (payErr) {
      return NextResponse.json({ error: payErr.message }, { status: 400 });
    }

    // 8. Send Order Received (Pending Payment) email when Resend is configured
    void sendTransactionalEmail({
      to: input.customerEmail.toLowerCase(),
      email: buildOrderReceivedEmail({
        orderNumber: order.order_number,
        customerName,
        items: quote.items.map((i) => ({
          title: i.name,
          sku: i.sku,
          quantity: i.quantity,
          lineTotalCents: i.lineTotalCents,
        })),
        totalCents: order.total_cents,
        paymentStatus: "pending",
      }),
    });

    return NextResponse.json(
      {
        orderId: order.id,
        orderNumber: order.order_number,
        totalCents: order.total_cents,
        provider: sessionResult.provider,
        providerSessionId: sessionResult.providerSessionId,
        checkoutUrl: sessionResult.checkoutUrl,
        isSandbox: sessionResult.isSandbox,
      },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to initialize checkout.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
