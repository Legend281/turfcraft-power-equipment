import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import { TaxonomyManagerClient } from "@/components/admin/taxonomy-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminTaxonomyPage() {
  await requireAdminPage("taxonomy.read");
  const { db } = await getAdminDb();
  if (!db) return null;

  const [brandsRes, catsRes, productsRes] = await Promise.all([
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
    db.from("products").select("id, brand_id, category_id"),
  ]);

  const brandProductCounts: Record<string, number> = {};
  const categoryProductCounts: Record<string, number> = {};

  for (const p of productsRes.data ?? []) {
    if (p.brand_id) {
      brandProductCounts[p.brand_id] =
        (brandProductCounts[p.brand_id] ?? 0) + 1;
    }
    if (p.category_id) {
      categoryProductCounts[p.category_id] =
        (categoryProductCounts[p.category_id] ?? 0) + 1;
    }
  }

  return (
    <TaxonomyManagerClient
      initialBrands={brandsRes.data ?? []}
      initialCategories={catsRes.data ?? []}
      brandProductCounts={brandProductCounts}
      categoryProductCounts={categoryProductCounts}
    />
  );
}
