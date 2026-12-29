import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { enforceRateLimit } from "@/lib/security/rate-limit";

const trackSchema = z.object({
  orderNumber: z.string().trim().min(3).max(64),
  email: z.string().trim().email().max(160),
});

interface ShippingAddressSnapshot {
  city?: string;
  state?: string;
  postal_code?: string;
  postalCode?: string;
}

interface ShippingMethodSnapshot {
  name?: string;
  is_pickup?: boolean;
  isPickup?: boolean;
}

function formatDateLabel(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export async function POST(request: NextRequest) {
  const limited = enforceRateLimit(request, {
    key: "order-track",
    limit: 20,
    windowMs: 10 * 60 * 1000,
    message: "Too many order lookup attempts. Please wait a few minutes and try again.",
  });
  if (limited) return limited;

  const body = await request.json().catch(() => null);
  const parsed = trackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        found: false,
        message: "Enter both your order number and valid billing email address.",
      },
      { status: 400 }
    );
  }

  const cleanedNumber = parsed.data.orderNumber.toUpperCase();
  const cleanedEmail = parsed.data.email.toLowerCase();

  const admin = createAdminSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      {
        found: false,
        message:
          "Live order tracking is temporarily unavailable. Please contact our parts counter with your order number for an immediate status update.",
      },
      { status: 503 }
    );
  }

  // Server-side verified match requiring BOTH exact order_number AND billing email
  const { data: order } = await admin
    .from("orders")
    .select(
      "id, order_number, customer_email, payment_status, fulfillment_status, total_cents, currency, shipping_address_snapshot, shipping_method_snapshot, paid_at, cancelled_at, created_at"
    )
    .eq("order_number", cleanedNumber)
    .ilike("customer_email", cleanedEmail)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({
      found: false,
      message:
        "We could not match that order number and billing email. Double-check your confirmation email or contact our counter.",
    });
  }

  const [{ data: items }, { data: shipment }] = await Promise.all([
    admin
      .from("order_items")
      .select(
        "product_title, sku, mpn, quantity, line_total_cents, image_url, shipping_class"
      )
      .eq("order_id", order.id),
    admin
      .from("shipments")
      .select(
        "carrier, service_level, tracking_number, tracking_url, bol_number, is_ltl_freight, shipped_at, delivered_at, notes"
      )
      .eq("order_id", order.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const shipAddr =
    (order.shipping_address_snapshot as ShippingAddressSnapshot | null) ?? null;
  const shipMethod =
    (order.shipping_method_snapshot as ShippingMethodSnapshot | null) ?? null;

  const destination =
    shipAddr?.city && shipAddr?.state
      ? `${shipAddr.city}, ${shipAddr.state}`
      : null;

  const isPickup = Boolean(shipMethod?.is_pickup ?? shipMethod?.isPickup);

  return NextResponse.json({
    found: true,
    order: {
      orderNumber: order.order_number,
      placedDate: formatDateLabel(order.created_at) ?? "",
      paidDate: formatDateLabel(order.paid_at),
      cancelledDate: formatDateLabel(order.cancelled_at),
      paymentStatus: order.payment_status,
      fulfillmentStatus: order.fulfillment_status,
      totalCents: Number(order.total_cents ?? 0),
      currency: order.currency ?? "USD",
      shippingMethodName: shipMethod?.name ?? null,
      isPickup,
      destination,
      carrier: shipment?.carrier ?? null,
      serviceLevel: shipment?.service_level ?? null,
      trackingNumber: shipment?.tracking_number ?? null,
      trackingUrl: shipment?.tracking_url ?? null,
      bolNumber: shipment?.bol_number ?? null,
      isLtlFreight: Boolean(shipment?.is_ltl_freight),
      shippedDate: formatDateLabel(shipment?.shipped_at),
      deliveredDate: formatDateLabel(shipment?.delivered_at),
      shipmentNotes: shipment?.notes ?? null,
      items: (items ?? []).map((i) => ({
        title: i.product_title,
        sku: i.sku,
        mpn: i.mpn,
        quantity: i.quantity,
        lineTotalCents: Number(i.line_total_cents ?? 0),
        imageUrl: i.image_url,
        shippingClass: i.shipping_class,
      })),
    },
  });
}
