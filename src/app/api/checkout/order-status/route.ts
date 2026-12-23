import { NextRequest, NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/**
 * Verifies order + payment status for Checkout Sandbox Pay & Order Confirmation pages.
 * Requires both orderNumber AND matching provider_session_id so customer order data cannot be enumerated.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const orderNumber = searchParams.get("order")?.trim() ?? "";
    const sessionId = searchParams.get("session")?.trim() ?? "";

    if (!orderNumber || !sessionId) {
      return NextResponse.json(
        { error: "Order number and payment session token are required." },
        { status: 400 }
      );
    }

    const db =
      createAdminSupabaseClient() ?? (await createServerSupabaseClient());
    if (!db) {
      return NextResponse.json(
        { error: "Database unavailable." },
        { status: 503 }
      );
    }

    const { data: payment } = await db
      .from("payments")
      .select(
        "id, order_id, provider, provider_session_id, provider_transaction_id, amount_cents, currency, status, settlement_mode, paid_at"
      )
      .eq("provider_session_id", sessionId)
      .maybeSingle();

    if (!payment) {
      return NextResponse.json(
        { error: "Payment session not found." },
        { status: 404 }
      );
    }

    const { data: order } = await db
      .from("orders")
      .select(
        "id, order_number, customer_name, customer_email, subtotal_cents, discount_cents, shipping_cents, tax_cents, total_cents, currency, payment_status, fulfillment_status, shipping_address_snapshot, shipping_method_snapshot, paid_at, created_at"
      )
      .eq("id", payment.order_id)
      .eq("order_number", orderNumber)
      .maybeSingle();

    if (!order) {
      return NextResponse.json(
        { error: "Order not found for this payment session." },
        { status: 404 }
      );
    }

    const { data: items } = await db
      .from("order_items")
      .select(
        "id, product_title, sku, mpn, quantity, unit_price_cents, line_total_cents, image_url"
      )
      .eq("order_id", order.id);

    return NextResponse.json({
      order,
      payment,
      items: items ?? [],
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load order status.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
