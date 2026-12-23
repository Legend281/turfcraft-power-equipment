import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import { ShippingManagerClient } from "@/components/admin/shipping-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminShippingPage() {
  await requireAdminPage("shipping.read");
  const { db } = await getAdminDb();
  if (!db) return null;

  const [zonesRes, methodsRes] = await Promise.all([
    db.from("shipping_zones").select("*").order("created_at"),
    db
      .from("shipping_methods")
      .select("*")
      .order("sort_order", { ascending: true }),
  ]);

  return (
    <ShippingManagerClient
      initialZones={zonesRes.data ?? []}
      initialMethods={methodsRes.data ?? []}
    />
  );
}
