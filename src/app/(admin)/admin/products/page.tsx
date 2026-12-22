import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import {
  ProductsManagerClient,
  type AdminProductRow,
} from "@/components/admin/products-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdminPage("products.read");
  const { q = "" } = await searchParams;
  const { db } = await getAdminDb();

  if (!db) {
    return null;
  }

  const [productsRes, imagesRes, invRes, brandsRes, catsRes] =
    await Promise.all([
      db
        .from("products")
        .select(
          "id, sku, mpn, name, slug, brand_id, category_id, condition, status, price_cents, sale_price_cents, shipping_class, updated_at"
        )
        .order("updated_at", { ascending: false }),
      db
        .from("product_images")
        .select("product_id, url, is_primary, sort_order")
        .order("is_primary", { ascending: false })
        .order("sort_order", { ascending: true }),
      db
        .from("inventory")
        .select("product_id, quantity_on_hand, reorder_point"),
      db.from("brands").select("id, name").order("name", { ascending: true }),
      db
        .from("categories")
        .select("id, name")
        .order("sort_order", { ascending: true }),
    ]);

  const imgByProduct = new Map<string, string>();
  for (const img of imagesRes.data ?? []) {
    if (!imgByProduct.has(img.product_id)) {
      imgByProduct.set(img.product_id, img.url);
    }
  }
  const invByProduct = new Map(
    (invRes.data ?? []).map((row) => [row.product_id, row])
  );
  const brandById = new Map((brandsRes.data ?? []).map((b) => [b.id, b.name]));
  const catById = new Map((catsRes.data ?? []).map((c) => [c.id, c.name]));

  const rows: AdminProductRow[] = (productsRes.data ?? []).map((p) => {
    const inv = invByProduct.get(p.id);
    return {
      id: p.id,
      sku: p.sku,
      mpn: p.mpn,
      name: p.name,
      slug: p.slug,
      brandId: p.brand_id,
      brandName: p.brand_id ? brandById.get(p.brand_id) ?? null : null,
      categoryId: p.category_id,
      categoryName: p.category_id ? catById.get(p.category_id) ?? null : null,
      condition: p.condition,
      status: p.status,
      priceCents: p.price_cents,
      salePriceCents: p.sale_price_cents,
      shippingClass: p.shipping_class,
      quantityOnHand: inv?.quantity_on_hand ?? 0,
      reorderPoint: inv?.reorder_point ?? 5,
      imageUrl: imgByProduct.get(p.id) ?? null,
      updatedAt: p.updated_at,
    };
  });

  return (
    <ProductsManagerClient
      initialProducts={rows}
      brands={brandsRes.data ?? []}
      categories={catsRes.data ?? []}
      initialQuery={q}
    />
  );
}
