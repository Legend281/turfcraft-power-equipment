import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import {
  ProductEditorClient,
  type ProductEditorInitialData,
} from "@/components/admin/product-editor-client";

export const dynamic = "force-dynamic";

export default async function AdminNewProductPage() {
  await requireAdminPage("products.write");
  const { db } = await getAdminDb();
  if (!db) return null;

  const [brandsRes, catsRes, modelsPage1, modelsPage2] = await Promise.all([
    db.from("brands").select("id, name, slug").order("name", { ascending: true }),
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

  const defaultMowerCat = (catsRes.data ?? []).find(
    (c) => c.slug === "zero-turn-mowers" || c.slug === "lawn-mowers"
  );

  const initialData: ProductEditorInitialData = {
    sku: "",
    mpn: "",
    crossReferenceMpns: [],
    name: "",
    slug: "",
    brandId: "",
    categoryId: defaultMowerCat?.id ?? "",
    partSystem: "",
    partType: "",
    condition: "new",
    status: "published",
    shortDescription: "",
    description: "",
    specifications: [{ key: "", value: "" }],
    priceDollars: "",
    salePriceDollars: "",
    costDollars: "",
    shippingClass: "freight_ltl",
    weightLbs: "",
    isFeatured: false,
    isBestseller: false,
    moonpayEligible: true,
    usedYear: "",
    usedHours: "",
    usedInspectionNotes: "",
    seoTitle: "",
    seoDescription: "",
    quantityOnHand: 1,
    reorderPoint: 3,
    warehouseBin: "",
    images: [],
    compatibleModelIds: [],
  };

  return (
    <ProductEditorClient
      mode="create"
      initialData={initialData}
      brands={brandsRes.data ?? []}
      categories={catsRes.data ?? []}
      equipmentModels={equipmentModels}
    />
  );
}
