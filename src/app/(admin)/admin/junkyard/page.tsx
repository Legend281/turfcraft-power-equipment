import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import { JunkyardManagerClient } from "@/components/admin/junkyard-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminJunkyardPage() {
  await requireAdminPage("products.read");
  const { db } = await getAdminDb();
  if (!db) return null;

  const [unitsRes, brandsRes] = await Promise.all([
    db
      .from("junkyard_units")
      .select("*")
      .order("created_at", { ascending: false }),
    db.from("brands").select("name").order("name", { ascending: true }),
  ]);

  return (
    <JunkyardManagerClient
      initialUnits={unitsRes.data ?? []}
      brandNames={(brandsRes.data ?? []).map((b) => b.name)}
    />
  );
}
