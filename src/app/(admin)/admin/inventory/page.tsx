import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import {
  InventoryManagerClient,
  type InventoryItemRow,
  type InventoryMovementRow,
} from "@/components/admin/inventory-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminInventoryPage() {
  await requireAdminPage("inventory.read");
  const { db } = await getAdminDb();
  if (!db) return null;

  const [productsRes, invRes, movementsRes] = await Promise.all([
    db
      .from("products")
      .select("id, sku, mpn, name, price_cents")
      .order("name", { ascending: true }),
    db.from("inventory").select("*"),
    db
      .from("inventory_movements")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(25),
  ]);

  const invById = new Map((invRes.data ?? []).map((i) => [i.product_id, i]));
  const productById = new Map((productsRes.data ?? []).map((p) => [p.id, p]));

  const items: InventoryItemRow[] = (productsRes.data ?? []).map((p) => {
    const inv = invById.get(p.id);
    return {
      productId: p.id,
      sku: p.sku,
      mpn: p.mpn,
      name: p.name,
      priceCents: p.price_cents,
      quantityOnHand: inv?.quantity_on_hand ?? 0,
      quantityReserved: inv?.quantity_reserved ?? 0,
      reorderPoint: inv?.reorder_point ?? 5,
      warehouseBin: inv?.warehouse_bin ?? null,
    };
  });

  const movements: InventoryMovementRow[] = (movementsRes.data ?? []).map((m) => {
    const prod = productById.get(m.product_id);
    return {
      id: m.id,
      productName: prod?.name ?? "Deleted Product",
      sku: prod?.sku ?? "—",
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
