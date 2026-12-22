import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import {
  OrdersManagerClient,
  type AdminOrderView,
} from "@/components/admin/orders-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdminPage("orders.read");
  const { q = "" } = await searchParams;
  const { db } = await getAdminDb();
  if (!db) return null;

  const { data: orders } = await db
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  const orderIds = (orders ?? []).map((o) => o.id);
  const [itemsRes, shipmentsRes] = await Promise.all([
    orderIds.length > 0
      ? db.from("order_items").select("*").in("order_id", orderIds)
      : Promise.resolve({ data: [] }),
    orderIds.length > 0
      ? db.from("shipments").select("*").in("order_id", orderIds)
      : Promise.resolve({ data: [] }),
  ]);

  const itemsByOrder = new Map<string, AdminOrderView["items"]>();
  for (const item of itemsRes.data ?? []) {
    const arr = itemsByOrder.get(item.order_id) ?? [];
    arr.push({
      id: item.id,
      productTitle: item.product_title,
      sku: item.sku,
      mpn: item.mpn,
      quantity: item.quantity,
      unitPriceCents: item.unit_price_cents,
      lineTotalCents: item.line_total_cents,
    });
    itemsByOrder.set(item.order_id, arr);
  }

  const shipmentByOrder = new Map(
    (shipmentsRes.data ?? []).map((s) => [s.order_id, s])
  );

  const views: AdminOrderView[] = (orders ?? []).map((o) => {
    const ship = shipmentByOrder.get(o.id);
    return {
      id: o.id,
      orderNumber: o.order_number,
      customerName: o.customer_name,
      customerEmail: o.customer_email,
      customerPhone: o.customer_phone,
      subtotalCents: o.subtotal_cents,
      discountCents: o.discount_cents,
      shippingCents: o.shipping_cents,
      taxCents: o.tax_cents,
      totalCents: o.total_cents,
      paymentStatus: o.payment_status,
      fulfillmentStatus: o.fulfillment_status,
      internalNotes: o.internal_notes,
      createdAt: o.created_at,
      shippingAddress:
        o.shipping_address_snapshot &&
        typeof o.shipping_address_snapshot === "object" &&
        !Array.isArray(o.shipping_address_snapshot)
          ? (o.shipping_address_snapshot as Record<string, unknown>)
          : {},
      items: itemsByOrder.get(o.id) ?? [],
      shipment: ship
        ? {
            carrier: ship.carrier,
            serviceLevel: ship.service_level,
            trackingNumber: ship.tracking_number,
            trackingUrl: ship.tracking_url,
            bolNumber: ship.bol_number,
            isLtlFreight: ship.is_ltl_freight,
            notes: ship.notes,
          }
        : null,
    };
  });

  return <OrdersManagerClient initialOrders={views} initialQuery={q} />;
}
