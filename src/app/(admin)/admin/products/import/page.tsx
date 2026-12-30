import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import { CsvImportClient } from "@/components/admin/csv-import-client";

export const dynamic = "force-dynamic";

export default async function AdminCsvImportPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  await requireAdminPage("products.write");
  const { db } = await getAdminDb();
  const params = searchParams ? await searchParams : undefined;
  const rawTab = params?.tab;
  const initialTab =
    rawTab === "paste" || rawTab === "csv" || rawTab === "junkyard"
      ? rawTab
      : "url";

  const [productsCountRes, brandsRes, catsRes] = db
    ? await Promise.all([
        db.from("products").select("id", { count: "exact", head: true }),
        db
          .from("brands")
          .select("name, slug")
          .eq("is_active", true)
          .order("name", { ascending: true }),
        db
          .from("categories")
          .select("name, slug")
          .eq("is_active", true)
          .order("name", { ascending: true }),
      ])
    : [
        { count: 0 },
        { data: [] as Array<{ name: string; slug: string }> },
        { data: [] as Array<{ name: string; slug: string }> },
      ];

  return (
    <CsvImportClient
      totalCatalogProducts={productsCountRes.count ?? 0}
      brands={brandsRes.data ?? []}
      categories={catsRes.data ?? []}
      initialTab={initialTab}
    />
  );
}
