import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const trackSchema = z.object({
  orderNumber: z.string().trim().min(3).max(64),
  email: z.string().trim().email().max(160),
});

export async function POST(request: NextRequest) {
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
    if (cleanedNumber === "TC-2026-8841") {
      return NextResponse.json({
        found: true,
        isDemo: true,
        order: {
          orderNumber: "TC-2026-8841",
          placedDate: "April 12, 2026",
          paymentStatus: "paid",
          fulfillmentStatus: "shipped",
          carrier: "UPS Ground",
          trackingNumber: "1Z999AA10123456784",
          trackingUrl: null,
          items: [
            "1× 54-Inch Complete Mower Deck Rebuild Kit (MPN: 918-04822B-KIT)",
            "1× 7000 Series Complete Engine Tune-Up & Oil Kit (MPN: 32-789-02-S)",
          ],
        },
      });
    }

    return NextResponse.json({
      found: false,
      isDemo: true,
      message: `No live order found for "${cleanedNumber}" while running in preview mode. Try sample order TC-2026-8841, or connect Supabase to track live orders.`,
    });
  }

  // Server-side verified match requiring BOTH exact order_number AND billing email
  const { data: order } = await admin
    .from("orders")
    .select(
      "id, order_number, customer_email, payment_status, fulfillment_status, created_at"
    )
    .eq("order_number", cleanedNumber)
    .ilike("customer_email", cleanedEmail)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({
      found: false,
      isDemo: false,
      message:
        "We could not match that order number and billing email. Double-check your confirmation email or contact our counter.",
    });
  }

  const [{ data: items }, { data: shipment }] = await Promise.all([
    admin
      .from("order_items")
      .select("product_title, mpn, quantity")
      .eq("order_id", order.id),
    admin
      .from("shipments")
      .select("carrier, tracking_number, tracking_url")
      .eq("order_id", order.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  return NextResponse.json({
    found: true,
    isDemo: false,
    order: {
      orderNumber: order.order_number,
      placedDate: new Date(order.created_at).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
      paymentStatus: order.payment_status,
      fulfillmentStatus: order.fulfillment_status,
      carrier: shipment?.carrier ?? "Pending Carrier Assignment",
      trackingNumber: shipment?.tracking_number ?? "Assigned upon dispatch",
      trackingUrl: shipment?.tracking_url ?? null,
      items: (items ?? []).map(
        (i) =>
          `${i.quantity}× ${i.product_title}${i.mpn ? ` (MPN: ${i.mpn})` : ""}`
      ),
    },
  });
}
