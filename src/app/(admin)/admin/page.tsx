import { getAuthenticatedSession } from "@/lib/auth/rbac";
import { getAdminDb } from "@/lib/admin/server";
import {
  OverviewDashboardClient,
  type OverviewDepartmentMetric,
  type OverviewLowStockItem,
  type OverviewOrderItem,
  type OverviewServiceItem,
} from "@/components/admin/overview-dashboard-client";

export const dynamic = "force-dynamic";

const MOWER_CATEGORY_SLUGS = new Set([
  "zero-turn-riding",
  "zero-turn-mowers",
  "riding-mowers",
  "walk-behind-mowers",
  "used-equipment",
  "lawn-mowers",
]);

export default async function AdminOverviewPage() {
  const [{ db }, session] = await Promise.all([
    getAdminDb(),
    getAuthenticatedSession(),
  ]);

  if (!db) {
    return (
      <div className="rounded-xl border border-outline-variant bg-surface p-8 text-center">
        <p className="font-body text-body-md text-on-surface-variant">
          Database connection unavailable.
        </p>
      </div>
    );
  }

  const [
    ordersRes,
    productsRes,
    customersRes,
    inventoryRes,
    categoriesRes,
    brandsRes,
    junkyardRes,
    pullReqsRes,
    inquiriesRes,
    settingsRes,
    profileRes,
  ] = await Promise.all([
    db
      .from("orders")
      .select(
        "id, order_number, customer_name, customer_email, total_cents, payment_status, fulfillment_status, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(100),
    db
      .from("products")
      .select(
        "id, sku, name, category_id, condition, status, price_cents, sale_price_cents"
      ),
    db.from("profiles").select("id", { count: "exact", head: true }),
    db
      .from("inventory")
      .select(
        "product_id, quantity_on_hand, reorder_point, warehouse_bin, track_inventory"
      ),
    db.from("categories").select("id, slug").eq("is_active", true),
    db
      .from("brands")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    db
      .from("junkyard_units")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
    db
      .from("junkyard_pull_requests")
      .select(
        "id, ticket_code, requester_name, part_needed, status, created_at"
      )
      .in("status", ["new", "reviewing"])
      .order("created_at", { ascending: false })
      .limit(10),
    db
      .from("contact_inquiries")
      .select("id, full_name, topic, status, created_at")
      .eq("status", "new")
      .order("created_at", { ascending: false })
      .limit(10),
    db.from("store_settings").select("store_name").eq("id", 1).maybeSingle(),
    session
      ? db
          .from("profiles")
          .select("full_name")
          .eq("id", session.userId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const products = productsRes.data ?? [];
  const inventory = inventoryRes.data ?? [];
  const catSlugById = new Map(
    (categoriesRes.data ?? []).map((c) => [c.id, c.slug.toLowerCase()])
  );
  const invByProductId = new Map(inventory.map((i) => [i.product_id, i]));
  const productById = new Map(products.map((p) => [p.id, p]));

  const isMowerProduct = (categoryId: string | null, name: string) => {
    const slug = categoryId ? catSlugById.get(categoryId) ?? "" : "";
    if (MOWER_CATEGORY_SLUGS.has(slug)) return true;
    if (slug.includes("mower") && !slug.includes("part")) return true;
    const lower = name.toLowerCase();
    return (
      (lower.includes("zero-turn") || lower.includes("riding mower")) &&
      !lower.includes("kit") &&
      !lower.includes("blade") &&
      !lower.includes("belt")
    );
  };

  const publishedProducts = products.filter((p) => p.status === "published");

  const deptBuckets = {
    newMowers: { count: 0, stock: 0 },
    usedMowers: { count: 0, stock: 0 },
    newParts: { count: 0, stock: 0 },
    usedParts: { count: 0, stock: 0 },
  };

  let retailStockValueCents = 0;

  for (const p of products) {
    const qty = invByProductId.get(p.id)?.quantity_on_hand ?? 0;
    const effPrice = p.sale_price_cents ?? p.price_cents;
    retailStockValueCents += qty * effPrice;

    if (p.status !== "published") continue;

    const mower = isMowerProduct(p.category_id, p.name);
    const isNew = p.condition === "new";

    if (mower && isNew) {
      deptBuckets.newMowers.count += 1;
      deptBuckets.newMowers.stock += qty;
    } else if (mower && !isNew) {
      deptBuckets.usedMowers.count += 1;
      deptBuckets.usedMowers.stock += qty;
    } else if (!mower && isNew) {
      deptBuckets.newParts.count += 1;
      deptBuckets.newParts.stock += qty;
    } else {
      deptBuckets.usedParts.count += 1;
      deptBuckets.usedParts.stock += qty;
    }
  }

  const departments: OverviewDepartmentMetric[] = [
    {
      key: "new-mowers",
      label: "New Mowers",
      subtitle: "Zero-turn, riding & walk-behind",
      count: deptBuckets.newMowers.count,
      unitLabel: `${deptBuckets.newMowers.stock} in stock`,
      stockUnits: deptBuckets.newMowers.stock,
      adminHref: "/admin/products",
      storefrontHref: "/new-mowers",
    },
    {
      key: "used-mowers",
      label: "Used Mowers",
      subtitle: "42-point shop certified",
      count: deptBuckets.usedMowers.count,
      unitLabel: `${deptBuckets.usedMowers.stock} in stock`,
      stockUnits: deptBuckets.usedMowers.stock,
      adminHref: "/admin/products",
      storefrontHref: "/used-mowers",
    },
    {
      key: "new-parts",
      label: "New OEM Parts",
      subtitle: "Blades, belts, kits & engines",
      count: deptBuckets.newParts.count,
      unitLabel: `${deptBuckets.newParts.stock} in stock`,
      stockUnits: deptBuckets.newParts.stock,
      adminHref: "/admin/products",
      storefrontHref: "/new-parts",
    },
    {
      key: "used-parts",
      label: "Used OEM Parts",
      subtitle: "Tested salvage pulls",
      count: deptBuckets.usedParts.count,
      unitLabel: `${deptBuckets.usedParts.stock} in stock`,
      stockUnits: deptBuckets.usedParts.stock,
      adminHref: "/admin/products",
      storefrontHref: "/used-parts",
    },
    {
      key: "junkyard",
      label: "Mower Junkyard",
      subtitle: "Active donor machines",
      count: junkyardRes.count ?? 0,
      unitLabel: "donor units",
      stockUnits: junkyardRes.count ?? 0,
      adminHref: "/admin/junkyard",
      storefrontHref: "/junkyard",
    },
  ];

  const orders: OverviewOrderItem[] = (ordersRes.data ?? []).map((o) => ({
    id: o.id,
    orderNumber: o.order_number,
    customerName: o.customer_name,
    customerEmail: o.customer_email,
    totalCents: o.total_cents,
    paymentStatus: o.payment_status,
    fulfillmentStatus: o.fulfillment_status,
    createdAt: o.created_at,
  }));

  const lowStockItems: OverviewLowStockItem[] = inventory
    .filter(
      (inv) => inv.track_inventory && inv.quantity_on_hand <= inv.reorder_point
    )
    .map((inv) => {
      const p = productById.get(inv.product_id);
      if (!p) return null;
      return {
        productId: p.id,
        name: p.name,
        sku: p.sku,
        warehouseBin: inv.warehouse_bin,
        quantityOnHand: inv.quantity_on_hand,
        reorderPoint: inv.reorder_point,
      };
    })
    .filter((x): x is OverviewLowStockItem => x !== null)
    .sort((a, b) => a.quantityOnHand - b.quantityOnHand);

  const serviceDeskItems: OverviewServiceItem[] = [
    ...(pullReqsRes.data ?? []).map((p) => ({
      id: p.id,
      kind: "pull" as const,
      reference: p.ticket_code,
      customerName: p.requester_name,
      summary: p.part_needed,
      status: p.status,
      createdAt: p.created_at,
    })),
    ...(inquiriesRes.data ?? []).map((i) => ({
      id: i.id,
      kind: "inquiry" as const,
      reference: "COUNTER",
      customerName: i.full_name,
      summary: i.topic,
      status: i.status,
      createdAt: i.created_at,
    })),
  ].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const fullName = profileRes.data?.full_name || "Admin";
  const adminFirstName = fullName.split(/\s+/)[0] || "Admin";

  return (
    <OverviewDashboardClient
      adminFirstName={adminFirstName}
      storeName={settingsRes.data?.store_name || "TurfCraft Power Equipment"}
      activeBrandsCount={brandsRes.count ?? 0}
      publishedProductsCount={publishedProducts.length}
      totalProductsCount={products.length}
      retailStockValueCents={retailStockValueCents}
      customersCount={customersRes.count ?? 0}
      departments={departments}
      orders={orders}
      lowStockItems={lowStockItems}
      serviceDeskItems={serviceDeskItems}
    />
  );
}
