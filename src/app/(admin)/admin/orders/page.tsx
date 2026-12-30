import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import {
  OrdersManagerClient,
  type AdminOrderView,
} from "@/components/admin/orders-manager-client";

export const dynamic = "force-dynamic";

async function fetchAllBatched<T>(
  fetchBatch: (from: number, to: number) => PromiseLike<{ data: T[] | null }>,
  batchSize = 1000,
  maxRows = 5000
): Promise<T[]> {
  const all: T[] = [];
  for (let offset = 0; offset < maxRows; offset += batchSize) {
    const { data } = await fetchBatch(offset, offset + batchSize - 1);
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < batchSize) break;
  }
  return all;
}

async function fetchByIdsChunked<T>(
  ids: string[],
  fetchChunk: (chunk: string[]) => PromiseLike<{ data: T[] | null }>,
  chunkSize = 200
): Promise<T[]> {
  const all: T[] = [];
  for (let i = 0; i < ids.length; i += chunkSize) {
    const chunk = ids.slice(i, i + chunkSize);
    const { data } = await fetchChunk(chunk);
    if (data && data.length > 0) all.push(...data);
  }
  return all;
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdminPage("orders.read");
  const { q = "" } = await searchParams;
  const { db } = await getAdminDb();
  if (!db) return null;

  const orders = await fetchAllBatched((from, to) =>
    db
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .range(from, to)
  );

  const orderIds = orders.map((o) => o.id);
  const [itemsData, shipmentsData] = await Promise.all([
    orderIds.length > 0
      ? fetchByIdsChunked(orderIds, (chunk) =>
          db.from("order_items").select("*").in("order_id", chunk)
        )
      : Promise.resolve([]),
    orderIds.length > 0
      ? fetchByIdsChunked(orderIds, (chunk) =>
          db.from("shipments").select("*").in("order_id", chunk)
        )
      : Promise.resolve([]),
  ]);

  const itemsByOrder = new Map<string, AdminOrderView["items"]>();
  for (const item of itemsData) {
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

  const shipmentByOrder = new Map(shipmentsData.map((s) => [s.order_id, s]));

  const views: AdminOrderView[] = orders.map((o) => {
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
