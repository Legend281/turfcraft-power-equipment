import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import {
  InventoryManagerClient,
  type InventoryDepartment,
  type InventoryItemRow,
  type InventoryMovementRow,
} from "@/components/admin/inventory-manager-client";

export const dynamic = "force-dynamic";

const MOWER_CAT_SLUGS = new Set([
  "zero-turn-riding",
  "zero-turn-mowers",
  "riding-mowers",
  "walk-behind-mowers",
  "used-equipment",
  "lawn-mowers",
]);

function resolveDepartment(
  categorySlug: string | null,
  condition: string
): InventoryDepartment {
  const slug = (categorySlug ?? "").toLowerCase();
  const isMower =
    MOWER_CAT_SLUGS.has(slug) ||
    (slug.includes("mower") && !slug.includes("part"));
  if (isMower) {
    return condition === "new" ? "new-mowers" : "used-mowers";
  }
  return condition === "new" ? "new-parts" : "used-parts";
}

export default async function AdminInventoryPage() {
  await requireAdminPage("inventory.read");
  const { db } = await getAdminDb();
  if (!db) return null;

  const [productsRes, brandsRes, categoriesRes, imagesRes, invRes, movementsRes] =
    await Promise.all([
      db
        .from("products")
        .select(
          "id, sku, mpn, name, slug, condition, status, price_cents, brand_id, category_id"
        )
        .order("name", { ascending: true }),
      db.from("brands").select("id, name"),
      db.from("categories").select("id, name, slug"),
      db
        .from("product_images")
        .select("product_id, url, is_primary, sort_order")
        .order("sort_order", { ascending: true }),
      db.from("inventory").select("*"),
      db
        .from("inventory_movements")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(40),
    ]);

  const brandMap = new Map((brandsRes.data ?? []).map((b) => [b.id, b.name]));
  const categoryMap = new Map(
    (categoriesRes.data ?? []).map((c) => [c.id, c])
  );
  const invById = new Map((invRes.data ?? []).map((i) => [i.product_id, i]));
  const productById = new Map((productsRes.data ?? []).map((p) => [p.id, p]));

  const primaryImageMap = new Map<string, string>();
  for (const img of imagesRes.data ?? []) {
    if (!primaryImageMap.has(img.product_id) || img.is_primary) {
      primaryImageMap.set(img.product_id, img.url);
    }
  }

  const items: InventoryItemRow[] = (productsRes.data ?? []).map((p) => {
    const inv = invById.get(p.id);
    const cat = p.category_id ? categoryMap.get(p.category_id) : undefined;
    return {
      productId: p.id,
      sku: p.sku,
      mpn: p.mpn,
      name: p.name,
      slug: p.slug,
      brandName: p.brand_id ? (brandMap.get(p.brand_id) ?? "Unbranded") : "Unbranded",
      department: resolveDepartment(cat?.slug ?? null, p.condition),
      status: p.status,
      imageUrl: primaryImageMap.get(p.id) ?? null,
      quantityOnHand: inv?.quantity_on_hand ?? 0,
      quantityReserved: inv?.quantity_reserved ?? 0,
      reorderPoint: inv?.reorder_point ?? 5,
    };
  });

  const movements: InventoryMovementRow[] = (movementsRes.data ?? []).map((m) => {
    const prod = productById.get(m.product_id);
    return {
      id: m.id,
      productId: m.product_id,
      productName: prod?.name ?? "Deleted Product",
      sku: prod?.sku ?? "—",
      imageUrl: primaryImageMap.get(m.product_id) ?? null,
      delta: m.delta,
      quantityAfter: m.quantity_after,
      movementType: m.movement_type,
      reason: m.reason,
      createdAt: m.created_at,
    };
  });

  return (
    <InventoryManagerClient
      initialItems={items}
      initialMovements={movements}
    />
  );
}
