import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import { TaxonomyManagerClient } from "@/components/admin/taxonomy-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminTaxonomyPage() {
  await requireAdminPage("taxonomy.read");
  const { db } = await getAdminDb();
  if (!db) return null;

  const [brandsRes, catsRes] = await Promise.all([
    db
      .from("brands")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    db
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  return (
    <TaxonomyManagerClient
      initialBrands={brandsRes.data ?? []}
      initialCategories={catsRes.data ?? []}
    />
  );
}
