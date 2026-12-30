import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import {
  ProductsManagerClient,
  type AdminProductRow,
  type ProductDepartmentKey,
} from "@/components/admin/products-manager-client";

export const dynamic = "force-dynamic";

const MOWER_CATEGORY_SLUGS = new Set([
  "zero-turn-riding",
  "zero-turn-mowers",
  "riding-mowers",
  "walk-behind-mowers",
  "used-equipment",
  "lawn-mowers",
]);

function inferDepartment(
  categorySlug: string | null,
  condition: string,
  name: string
): ProductDepartmentKey {
  const slug = (categorySlug ?? "").toLowerCase();
  if (slug === "replacement-engines") return "engines";
  const lower = name.toLowerCase();
  const isMower =
    MOWER_CATEGORY_SLUGS.has(slug) ||
    (slug.includes("mower") && !slug.includes("part")) ||
    ((lower.includes("zero-turn") || lower.includes("riding mower")) &&
      !lower.includes("kit") &&
      !lower.includes("blade") &&
      !lower.includes("belt"));

  const isNew = condition === "new";
  if (isMower && isNew) return "new-mowers";
  if (isMower && !isNew) return "used-mowers";
  if (!isMower && isNew) return "new-parts";
  return "used-parts";
}

async function fetchAllBatched<T>(
  fetchPage: (
    from: number,
    to: number
  ) => PromiseLike<{ data: T[] | null; error: unknown }>,
  maxRows = 15000
): Promise<{ data: T[] }> {
  const PAGE = 1000;
  const all: T[] = [];
  for (let from = 0; from < maxRows; from += PAGE) {
    const res = await fetchPage(from, from + PAGE - 1);
    if (res.error) break;
    const chunk = res.data ?? [];
    all.push(...chunk);
    if (chunk.length < PAGE) break;
  }
  return { data: all };
}

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; dept?: string }>;
}) {
  await requireAdminPage("products.read");
  const { q = "", dept = "all" } = await searchParams;
  const { db } = await getAdminDb();

  if (!db) {
    return null;
  }

  const [productsRes, imagesRes, invRes, brandsRes, catsRes] =
    await Promise.all([
      fetchAllBatched((from, to) =>
        db
          .from("products")
          .select(
            "id, sku, mpn, name, slug, brand_id, category_id, condition, status, price_cents, sale_price_cents, shipping_class, updated_at"
          )
          .order("updated_at", { ascending: false })
          .range(from, to)
      ),
      fetchAllBatched((from, to) =>
        db
          .from("product_images")
          .select("product_id, url, is_primary, sort_order")
          .order("is_primary", { ascending: false })
          .order("sort_order", { ascending: true })
          .range(from, to)
      ),
      fetchAllBatched((from, to) =>
        db
          .from("inventory")
          .select("product_id, quantity_on_hand, reorder_point")
          .range(from, to)
      ),
      db.from("brands").select("id, name, slug").order("name", { ascending: true }),
      db
        .from("categories")
        .select("id, name, slug")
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
  const brandById = new Map((brandsRes.data ?? []).map((b) => [b.id, b]));
  const catById = new Map((catsRes.data ?? []).map((c) => [c.id, c]));

  const rows: AdminProductRow[] = (productsRes.data ?? []).map((p) => {
    const inv = invByProduct.get(p.id);
    const brand = p.brand_id ? brandById.get(p.brand_id) : undefined;
    const cat = p.category_id ? catById.get(p.category_id) : undefined;
    return {
      id: p.id,
      sku: p.sku,
      mpn: p.mpn,
      name: p.name,
      slug: p.slug,
      brandId: p.brand_id,
      brandName: brand?.name ?? null,
      brandSlug: brand?.slug ?? null,
      categoryId: p.category_id,
      categoryName: cat?.name ?? null,
      department: inferDepartment(cat?.slug ?? null, p.condition, p.name),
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

  const validDept =
    dept === "new-mowers" ||
    dept === "used-mowers" ||
    dept === "engines" ||
    dept === "new-parts" ||
    dept === "used-parts"
      ? dept
      : "all";

  return (
    <ProductsManagerClient
      initialProducts={rows}
      brands={brandsRes.data ?? []}
      categories={catsRes.data ?? []}
      initialQuery={q}
      initialDepartment={validDept}
    />
  );
}
