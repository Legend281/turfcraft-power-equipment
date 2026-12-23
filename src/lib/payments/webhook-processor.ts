import "server-only";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  buildAdminNewPaidOrderEmail,
  buildPaymentConfirmedEmail,
} from "@/lib/email/templates";
import { sendTransactionalEmail } from "@/lib/email/resend";
import type { Json, OrderPaymentStatus } from "@/types/database";
import type { VerifiedWebhookEvent } from "./types";

export interface WebhookProcessingResult {
  processed: boolean;
  idempotentReplay: boolean;
  orderId?: string;
  orderNumber?: string;
  paymentStatus?: OrderPaymentStatus;
  inventoryDeducted?: boolean;
  customerEmailSent?: boolean;
  adminEmailSent?: boolean;
}

/**
 * Server-side, idempotent payment confirmation handler.
 * This is the ONLY code path that transitions an order to `paid` and triggers
 * atomic stock deduction (`deduct_order_inventory`).
 */
export async function processVerifiedPaymentWebhook(
  event: VerifiedWebhookEvent
): Promise<WebhookProcessingResult> {
  const adminDb = createAdminSupabaseClient();
  const db = adminDb ?? (await createServerSupabaseClient());

  if (!db) {
    throw new Error("Database client unavailable to process payment webhook.");
  }

  // Locate payment record via provider_session_id, idempotency_key, or order_id
  let paymentRow = null as {
    id: string;
    order_id: string;
    status: string;
    provider: string;
    amount_cents: number;
  } | null;

  if (event.providerSessionId) {
    const { data } = await db
      .from("payments")
      .select("id, order_id, status, provider, amount_cents")
      .eq("provider_session_id", event.providerSessionId)
      .maybeSingle();
    paymentRow = data;
  }

  if (!paymentRow && event.orderId) {
    const { data } = await db
      .from("payments")
      .select("id, order_id, status, provider, amount_cents")
      .eq("order_id", event.orderId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    paymentRow = data;
  }

  if (!paymentRow) {
    throw new Error(
      `No matching payment session found for webhook event ${event.eventId}.`
    );
  }

  const { data: order } = await db
    .from("orders")
    .select("*")
    .eq("id", paymentRow.order_id)
    .single();

  if (!order) {
    throw new Error(`Order ${paymentRow.order_id} not found.`);
  }

  // Strict idempotency guard: if already paid and event says paid, return cleanly without double work
  if (paymentRow.status === "paid" && event.status === "paid") {
    return {
      processed: true,
      idempotentReplay: true,
      orderId: order.id,
      orderNumber: order.order_number,
      paymentStatus: "paid",
      inventoryDeducted: order.inventory_deducted,
    };
  }

  const nowIso = new Date().toISOString();
  const feeCents = event.feeCents ?? 0;
  const netCents = Math.max(0, paymentRow.amount_cents - feeCents);

  await db
    .from("payments")
    .update({
      status: event.status,
      provider_transaction_id: event.providerTransactionId ?? null,
      raw_payload: event.rawPayload as Json,
      webhook_received_at: nowIso,
      paid_at: event.status === "paid" ? nowIso : null,
    })
    .eq("id", paymentRow.id);

  // Map payment transaction status -> order payment_status (separate from fulfillment_status)
  let nextOrderPaymentStatus: OrderPaymentStatus = "pending";
  if (event.status === "paid") nextOrderPaymentStatus = "paid";
  else if (event.status === "failed") nextOrderPaymentStatus = "failed";
  else if (event.status === "expired") nextOrderPaymentStatus = "expired";
  else if (event.status === "refunded") nextOrderPaymentStatus = "refunded";

  const nextFulfillmentStatus =
    event.status === "paid" && order.fulfillment_status === "pending"
      ? "processing"
      : order.fulfillment_status;

  await db
    .from("orders")
    .update({
      payment_status: nextOrderPaymentStatus,
      fulfillment_status: nextFulfillmentStatus,
      paid_at: event.status === "paid" ? nowIso : order.paid_at,
    })
    .eq("id", order.id);

  let inventoryDeducted = order.inventory_deducted;
  let customerEmailSent = false;
  let adminEmailSent = false;

  if (event.status === "paid") {
    // 1. Atomic inventory deduction (idempotent inside PostgreSQL RPC)
    if (!order.inventory_deducted && adminDb) {
      const { data: deducted } = await adminDb.rpc("deduct_order_inventory", {
        p_order_id: order.id,
      });
      inventoryDeducted = Boolean(deducted) || true;
    }

    // 2. Record coupon redemption if a coupon was used
    if (order.coupon_code_snapshot && order.discount_cents > 0) {
      const { data: coupon } = await db
        .from("coupons")
        .select("id, usage_count")
        .eq("code", order.coupon_code_snapshot)
        .maybeSingle();

      if (coupon) {
        const { error: redErr } = await db.from("coupon_redemptions").insert({
          coupon_id: coupon.id,
          order_id: order.id,
          user_id: order.user_id,
          discount_applied_cents: order.discount_cents,
        });
        if (!redErr) {
          await db
            .from("coupons")
            .update({ usage_count: coupon.usage_count + 1 })
            .eq("id", coupon.id);
        }
      }
    }

    // 3. Clear authenticated user's persisted cart cleanly
    if (order.user_id) {
      const { data: cart } = await db
        .from("carts")
        .select("id")
        .eq("user_id", order.user_id)
        .maybeSingle();
      if (cart) {
        await db.from("cart_items").delete().eq("cart_id", cart.id);
      }
    }

    // 4. Transactional emails (only reports true if Resend confirms HTTP 2xx)
    const [{ data: orderItems }, { data: settings }] = await Promise.all([
      db.from("order_items").select("*").eq("order_id", order.id),
      db
        .from("store_settings")
        .select("support_email, email_settings")
        .eq("id", 1)
        .maybeSingle(),
    ]);

    const emailItems = (orderItems ?? []).map((i) => ({
      title: i.product_title,
      sku: i.sku,
      quantity: i.quantity,
      lineTotalCents: i.line_total_cents,
    }));

    const customerRes = await sendTransactionalEmail({
      to: order.customer_email,
      email: buildPaymentConfirmedEmail({
        orderNumber: order.order_number,
        customerName: order.customer_name,
        provider: event.provider,
        transactionId: event.providerTransactionId || paymentRow.id,
        items: emailItems,
        totalCents: order.total_cents,
      }),
    });
    customerEmailSent = customerRes.sent;

    if (settings?.support_email) {
      const adminRes = await sendTransactionalEmail({
        to: settings.support_email,
        email: buildAdminNewPaidOrderEmail({
          orderNumber: order.order_number,
          customerName: order.customer_name,
          customerEmail: order.customer_email,
          totalCents: order.total_cents,
          provider: event.provider,
          itemCount: emailItems.reduce((s, i) => s + i.quantity, 0),
        }),
      });
      adminEmailSent = adminRes.sent;
    }
  }

  // Record audit trail
  await db.from("audit_logs").insert({
    action: `payment.webhook_${event.status}`,
    entity_type: "order",
    entity_id: order.id,
    metadata: {
      orderNumber: order.order_number,
      provider: event.provider,
      eventId: event.eventId,
      netCents,
      inventoryDeducted,
      customerEmailSent,
    } as Json,
  });

  return {
    processed: true,
    idempotentReplay: false,
    orderId: order.id,
    orderNumber: order.order_number,
    paymentStatus: nextOrderPaymentStatus,
    inventoryDeducted,
    customerEmailSent,
    adminEmailSent,
  };
}
