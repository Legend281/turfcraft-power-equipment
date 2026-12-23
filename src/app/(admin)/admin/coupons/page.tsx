import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import { CouponsManagerClient } from "@/components/admin/coupons-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  await requireAdminPage("coupons.read");
  const { db } = await getAdminDb();
  if (!db) return null;

  const { data } = await db
    .from("coupons")
    .select("*")
    .order("created_at", { ascending: false });

  return <CouponsManagerClient initialCoupons={data ?? []} />;
}
