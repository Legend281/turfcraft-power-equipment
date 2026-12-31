import { notFound } from "next/navigation";
import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import {
  ProductEditorClient,
  type ProductEditorInitialData,
} from "@/components/admin/product-editor-client";

export const dynamic = "force-dynamic";

export default async function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage("products.write");
  const { id } = await params;
  const { db } = await getAdminDb();
  if (!db) return null;

  const [
    productRes,
    imagesRes,
    invRes,
    compatRes,
    brandsRes,
    catsRes,
    modelsPage1,
    modelsPage2,
  ] = await Promise.all([
    db.from("products").select("*").eq("id", id).maybeSingle(),
    db
      .from("product_images")
      .select("*")
      .eq("product_id", id)
      .order("sort_order", { ascending: true }),
    db.from("inventory").select("*").eq("product_id", id).maybeSingle(),
    db
      .from("product_compatibility")
      .select("equipment_model_id")
      .eq("product_id", id),
    db
      .from("brands")
      .select("id, name, slug")
      .order("name", { ascending: true }),
    db
      .from("categories")
      .select("id, name, slug")
      .order("sort_order", { ascending: true }),
    db
      .from("equipment_models")
      .select("id, brand_id, model_number, model_name, series_name")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("model_number", { ascending: true })
      .range(0, 999),
    db
      .from("equipment_models")
      .select("id, brand_id, model_number, model_name, series_name")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("model_number", { ascending: true })
      .range(1000, 1999),
  ]);

  const product = productRes.data;
  if (!product) {
    notFound();
  }

  let rawModels: Array<{
    id: string;
    brand_id: string;
    model_number: string;
    model_name: string;
    series_name?: string | null;
  }> = [...(modelsPage1.data ?? []), ...(modelsPage2.data ?? [])];

  if (modelsPage1.error) {
    const [fb1, fb2] = await Promise.all([
      db
        .from("equipment_models")
        .select("id, brand_id, model_number, model_name")
        .eq("is_active", true)
        .order("model_number", { ascending: true })
        .range(0, 999),
      db
        .from("equipment_models")
        .select("id, brand_id, model_number, model_name")
        .eq("is_active", true)
        .order("model_number", { ascending: true })
        .range(1000, 1999),
    ]);
    rawModels = [...(fb1.data ?? []), ...(fb2.data ?? [])];
  }

  const brandNameById = new Map((brandsRes.data ?? []).map((b) => [b.id, b.name]));
  const equipmentModels = rawModels.map((m) => ({
    id: m.id,
    brandId: m.brand_id,
    brandName: brandNameById.get(m.brand_id) ?? "OEM",
    modelNumber: m.model_number,
    modelName: m.model_name,
    seriesName: m.series_name ?? null,
  }));

  const specsObj =
    product.specifications &&
    typeof product.specifications === "object" &&
    !Array.isArray(product.specifications)
      ? (product.specifications as Record<string, unknown>)
      : {};
  const specsList = Object.entries(specsObj).map(([key, value]) => ({
    key,
    value: String(value ?? ""),
  }));

  const initialData: ProductEditorInitialData = {
    id: product.id,
    sku: product.sku,
    mpn: product.mpn ?? "",
    crossReferenceMpns: product.cross_reference_mpns ?? [],
    name: product.name,
    slug: product.slug,
    brandId: product.brand_id ?? "",
    categoryId: product.category_id ?? "",
    partSystem:
      (product as { part_system?: string | null }).part_system ?? "",
    partType:
      (product as { part_type?: string | null }).part_type ?? "",
    condition: product.condition,
    status: product.status,
    shortDescription: product.short_description ?? "",
    description: product.description ?? "",
    specifications: specsList.length > 0 ? specsList : [{ key: "", value: "" }],
    priceDollars: (product.price_cents / 100).toFixed(2),
    salePriceDollars:
      product.sale_price_cents != null
        ? (product.sale_price_cents / 100).toFixed(2)
        : "",
    costDollars:
      product.cost_cents != null ? (product.cost_cents / 100).toFixed(2) : "",
    shippingClass: product.shipping_class,
    weightLbs: product.weight_lbs != null ? String(product.weight_lbs) : "",
    isFeatured: product.is_featured,
    isBestseller: product.is_bestseller,
    moonpayEligible: product.moonpay_eligible,
    usedYear: product.used_year != null ? String(product.used_year) : "",
    usedHours: product.used_hours != null ? String(product.used_hours) : "",
    usedInspectionNotes: product.used_inspection_notes ?? "",
    seoTitle: product.seo_title ?? "",
    seoDescription: product.seo_description ?? "",
    quantityOnHand: invRes.data?.quantity_on_hand ?? 0,
    reorderPoint: invRes.data?.reorder_point ?? 5,
    warehouseBin: invRes.data?.warehouse_bin ?? "",
    images: (imagesRes.data ?? []).map((img) => ({
      url: img.url,
      altText: img.alt_text ?? product.name,
      isPrimary: img.is_primary,
    })),
    compatibleModelIds: (compatRes.data ?? []).map((c) => c.equipment_model_id),
  };

  return (
    <ProductEditorClient
      mode="edit"
      initialData={initialData}
      brands={brandsRes.data ?? []}
      categories={catsRes.data ?? []}
      equipmentModels={equipmentModels}
    />
  );
}
