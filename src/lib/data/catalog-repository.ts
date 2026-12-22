import "server-only";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  DEV_BRANDS,
  DEV_CATEGORIES,
  DEV_EQUIPMENT_MODELS,
  DEV_JUNKYARD_UNITS,
  DEV_PRODUCTS,
  STORE_SETTINGS,
  getBrandsForDepartment,
  getProductsForDepartment,
  getProductsForDepartmentAndBrand,
  type StorefrontBrand,
  type StorefrontCategory,
  type StorefrontDepartmentKey,
  type StorefrontEquipmentModel,
  type StorefrontJunkyardUnit,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import { normalizePartNumber } from "@/lib/utils";

const ENGINE_BRAND_SLUGS = new Set([
  "kohler-engines",
  "briggs-stratton",
  "kawasaki-engines",
]);

function inferCategoryHint(
  categorySlug: string,
  name: string
): "mower" | "engine" | "part" {
  const slug = categorySlug.toLowerCase();
  const lower = name.toLowerCase();
  if (
    slug.includes("mower") &&
    !slug.includes("part") &&
    !slug.includes("deck") &&
    !slug.includes("blade")
  ) {
    return "mower";
  }
  if (
    slug === "zero-turn-riding" ||
    slug === "zero-turn-mowers" ||
    slug === "riding-mowers" ||
    slug === "walk-behind-mowers" ||
    slug === "used-equipment"
  ) {
    return "mower";
  }
  if (slug === "replacement-engines" || lower.includes("crate engine")) {
    return "engine";
  }
  return "part";
}

function inferPartGroup(
  categorySlug: string,
  name: string
): StorefrontProduct["partGroup"] {
  const s = `${categorySlug} ${name}`.toLowerCase();
  if (
    s.includes("engine") ||
    s.includes("tune-up") ||
    s.includes("filter") ||
    s.includes("pto")
  ) {
    return "Engine & Tune-Up";
  }
  if (
    s.includes("transaxle") ||
    s.includes("hydro") ||
    s.includes("tire") ||
    s.includes("wheel") ||
    s.includes("drivetrain")
  ) {
    return "Drivetrain & Tires";
  }
  return "Deck & Blades";
}

/**
 * Fetch all published storefront products from Supabase PostgreSQL.
 * Automatically falls back to DEV_PRODUCTS when Supabase env vars are not set
 * or the catalog has not yet been seeded.
 */
export async function fetchStorefrontProducts(): Promise<StorefrontProduct[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return DEV_PRODUCTS;

  try {
    const [
      { data: products, error: prodErr },
      { data: brands },
      { data: categories },
      { data: images },
      { data: inventoryRows },
      { data: compatRows },
      { data: eqModels },
    ] = await Promise.all([
      supabase
        .from("products")
        .select("*")
        .eq("status", "published")
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase.from("brands").select("id, slug, name").eq("is_active", true),
      supabase
        .from("categories")
        .select("id, slug, name, parent_id")
        .eq("is_active", true),
      supabase
        .from("product_images")
        .select("product_id, url, is_primary, sort_order")
        .order("is_primary", { ascending: false })
        .order("sort_order", { ascending: true }),
      supabase
        .from("inventory")
        .select("product_id, quantity_on_hand, quantity_reserved"),
      supabase
        .from("product_compatibility")
        .select("product_id, equipment_model_id"),
      supabase.from("equipment_models").select("id, slug"),
    ]);

    if (prodErr || !products || products.length === 0) {
      return DEV_PRODUCTS;
    }

    const brandMap = new Map((brands ?? []).map((b) => [b.id, b]));
    const catMap = new Map((categories ?? []).map((c) => [c.id, c]));
    const invMap = new Map((inventoryRows ?? []).map((i) => [i.product_id, i]));
    const modelSlugMap = new Map((eqModels ?? []).map((m) => [m.id, m.slug]));

    const imagesByProduct = new Map<string, string[]>();
    for (const img of images ?? []) {
      const arr = imagesByProduct.get(img.product_id) ?? [];
      arr.push(img.url);
      imagesByProduct.set(img.product_id, arr);
    }

    const compatByProduct = new Map<string, string[]>();
    for (const row of compatRows ?? []) {
      const slug = modelSlugMap.get(row.equipment_model_id);
      if (!slug) continue;
      const arr = compatByProduct.get(row.product_id) ?? [];
      arr.push(slug);
      compatByProduct.set(row.product_id, arr);
    }

    return products.map((p): StorefrontProduct => {
      const brand = p.brand_id ? brandMap.get(p.brand_id) : undefined;
      const cat = p.category_id ? catMap.get(p.category_id) : undefined;
      const parentCat =
        cat?.parent_id ? catMap.get(cat.parent_id) : undefined;
      const inv = invMap.get(p.id);
      const availableQty = inv
        ? Math.max(0, inv.quantity_on_hand - inv.quantity_reserved)
        : 0;
      const urls = imagesByProduct.get(p.id) ?? [];
      const catSlug = parentCat?.slug ?? cat?.slug ?? "mower-engine-parts";
      const subSlug = parentCat ? cat?.slug : undefined;
      const hint = inferCategoryHint(cat?.slug ?? catSlug, p.name);
      const specsObj: Record<string, string> = {};
      if (
        p.specifications &&
        typeof p.specifications === "object" &&
        !Array.isArray(p.specifications)
      ) {
        for (const [k, v] of Object.entries(p.specifications)) {
          if (v !== null && v !== undefined) {
            specsObj[k] = String(v);
          }
        }
      }

      const shippingNote =
        availableQty <= 0
          ? "Backordered · Contact Counter"
          : p.shipping_class === "freight_ltl"
            ? "In Stock · LTL / Pickup"
            : "In Stock · Ships Today";

      const hasSale =
        p.sale_price_cents != null && p.sale_price_cents < p.price_cents;
      const saveDollars = hasSale
        ? Math.round((p.price_cents - (p.sale_price_cents ?? p.price_cents)) / 100)
        : 0;

      return {
        id: p.id,
        sku: p.sku,
        mpn: p.mpn ?? p.sku,
        crossReferenceMpns: p.cross_reference_mpns ?? [],
        slug: p.slug,
        name: p.name,
        brandSlug: brand?.slug ?? "oem",
        brandName: brand?.name ?? "OEM",
        categorySlug:
          p.condition !== "new" && hint !== "mower" ? "used-parts" : catSlug,
        subcategorySlug: subSlug,
        categoryName: cat?.name ?? "Equipment & Parts",
        partGroup: hint === "mower" ? undefined : inferPartGroup(cat?.slug ?? "", p.name),
        condition: p.condition,
        shortDescription: p.short_description ?? "",
        description: p.description ?? p.short_description ?? "",
        priceCents: Number(p.price_cents),
        salePriceCents:
          p.sale_price_cents != null ? Number(p.sale_price_cents) : null,
        stockQty: availableQty,
        shippingClass: p.shipping_class,
        shippingNote,
        rating: 4.9,
        reviewCount: 12,
        badgeText: hasSale
          ? `Save $${saveDollars}`
          : p.is_bestseller
            ? "Best Seller"
            : p.condition !== "new"
              ? "Shop Certified"
              : undefined,
        badgeTone: hasSale ? "accent" : "primary",
        categoryHint: hint,
        imageUrl:
          urls[0] ??
          (hint === "mower"
            ? "/images/products/zero-turn-commercial.jpg"
            : "/images/products/deck-rebuild-kit.jpg"),
        galleryUrls: urls.length > 0 ? urls : undefined,
        isFeatured: p.is_featured,
        isBestseller: p.is_bestseller,
        usedYear: p.used_year ?? undefined,
        usedHours: p.used_hours ?? undefined,
        specifications: specsObj,
        compatibleModelSlugs: compatByProduct.get(p.id) ?? [],
      };
    });
  } catch {
    return DEV_PRODUCTS;
  }
}

export async function fetchStorefrontProductBySlug(
  slug: string
): Promise<StorefrontProduct | null> {
  const all = await fetchStorefrontProducts();
  return all.find((p) => p.slug === slug) ?? null;
}

export async function fetchStorefrontBrands(): Promise<StorefrontBrand[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return DEV_BRANDS;

  try {
    const { data, error } = await supabase
      .from("brands")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (error || !data || data.length === 0) return DEV_BRANDS;

    return data.map((b) => ({
      slug: b.slug,
      name: b.name,
      tagline: b.description ?? "Mowers & Genuine OEM Parts",
      letter: b.name.charAt(0).toUpperCase(),
      brandKind: ENGINE_BRAND_SLUGS.has(b.slug) ? "engine" : "mower",
      isFeatured: b.is_featured,
      productCount: 0,
      categories: ENGINE_BRAND_SLUGS.has(b.slug)
        ? ["Crate Engines", "Tune-Up Kits", "OEM Filters"]
        : ["Mowers", "OEM Parts", "Used Parts"],
    }));
  } catch {
    return DEV_BRANDS;
  }
}

export async function fetchStorefrontJunkyardUnits(): Promise<
  StorefrontJunkyardUnit[]
> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return DEV_JUNKYARD_UNITS;

  try {
    const { data, error } = await supabase
      .from("junkyard_units")
      .select("*")
      .eq("status", "active")
      .order("arrived_at", { ascending: false });

    if (error || !data || data.length === 0) return DEV_JUNKYARD_UNITS;

    return data.map((u) => ({
      id: u.id,
      yardStockNumber: u.yard_stock_number,
      year: u.year,
      brandSlug: u.brand_slug_snapshot,
      brandName: u.brand_name_snapshot,
      model: u.model,
      equipmentType:
        u.equipment_type === "Riding Lawn Tractor" ||
        u.equipment_type === "Walk-Behind Mower"
          ? u.equipment_type
          : "Zero-Turn Mower",
      deckSize: u.deck_size,
      engineInfo: u.engine_info,
      donorReason: u.donor_reason,
      yardRow: u.yard_row,
      dateArrived: "In Yard Now",
      goodParts: u.good_parts ?? [],
      wholeChassisPriceCents:
        u.whole_chassis_price_cents != null
          ? Number(u.whole_chassis_price_cents)
          : null,
      imageUrl: u.image_url,
    }));
  } catch {
    return DEV_JUNKYARD_UNITS;
  }
}

export async function fetchStorefrontDepartmentProducts(
  department: StorefrontDepartmentKey,
  brandSlug?: string
): Promise<StorefrontProduct[]> {
  const all = await fetchStorefrontProducts();
  const filtered = all.filter((p) => {
    if (brandSlug && p.brandSlug !== brandSlug) return false;
    if (department === "new-mowers") {
      return p.categoryHint === "mower" && p.condition === "new";
    }
    if (department === "used-mowers") {
      return (
        p.categoryHint === "mower" &&
        (p.condition === "used" || p.condition === "refurbished")
      );
    }
    if (department === "new-parts") {
      return p.categoryHint !== "mower" && p.condition === "new";
    }
    return (
      p.categoryHint !== "mower" &&
      (p.condition === "used" || p.condition === "refurbished")
    );
  });

  if (filtered.length > 0) return filtered;
  return brandSlug
    ? getProductsForDepartmentAndBrand(department, brandSlug)
    : getProductsForDepartment(department);
}

export async function fetchStorefrontDepartmentBrands(
  department: StorefrontDepartmentKey
): Promise<StorefrontBrand[]> {
  const all = await fetchStorefrontBrands();
  const includeEngines =
    department === "new-parts" || department === "used-parts";
  const list = includeEngines
    ? all
    : all.filter((b) => b.brandKind !== "engine");
  return list.length > 0 ? list : getBrandsForDepartment(department);
}

export async function searchStorefrontCatalog(params: {
  q?: string;
  brand?: string;
  department?: StorefrontDepartmentKey;
  condition?: string;
  limit?: number;
}): Promise<StorefrontProduct[]> {
  const all = await fetchStorefrontProducts();
  const q = (params.q ?? "").trim().toLowerCase();
  const normQ = normalizePartNumber(params.q ?? "");

  const matched = all.filter((p) => {
    if (params.brand && p.brandSlug !== params.brand) return false;
    if (params.condition && params.condition !== "all" && p.condition !== params.condition) {
      return false;
    }
    if (params.department) {
      if (
        params.department === "new-mowers" &&
        !(p.categoryHint === "mower" && p.condition === "new")
      ) {
        return false;
      }
      if (
        params.department === "used-mowers" &&
        !(p.categoryHint === "mower" && p.condition !== "new")
      ) {
        return false;
      }
      if (
        params.department === "new-parts" &&
        !(p.categoryHint !== "mower" && p.condition === "new")
      ) {
        return false;
      }
      if (
        params.department === "used-parts" &&
        !(p.categoryHint !== "mower" && p.condition !== "new")
      ) {
        return false;
      }
    }
    if (!q) return true;

    const codeMatch =
      normQ.length > 0 &&
      (normalizePartNumber(p.mpn).includes(normQ) ||
        normalizePartNumber(p.sku).includes(normQ) ||
        p.crossReferenceMpns.some((m) =>
          normalizePartNumber(m).includes(normQ)
        ));

    return (
      codeMatch ||
      p.name.toLowerCase().includes(q) ||
      p.brandName.toLowerCase().includes(q) ||
      p.categoryName.toLowerCase().includes(q) ||
      p.shortDescription.toLowerCase().includes(q)
    );
  });

  return params.limit ? matched.slice(0, params.limit) : matched;
}

export async function fetchStoreSettings() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return STORE_SETTINGS;

  try {
    const { data } = await supabase
      .from("store_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (!data) return STORE_SETTINGS;

    return {
      ...STORE_SETTINGS,
      storeName: data.store_name || STORE_SETTINGS.storeName,
      legalName: data.store_name || STORE_SETTINGS.legalName,
      logoUrl: data.logo_url || STORE_SETTINGS.logoUrl,
      address: data.address_line || STORE_SETTINGS.address,
      phone: data.support_phone || STORE_SETTINGS.phone,
      email: data.support_email || STORE_SETTINGS.email,
      hours: data.operating_hours || STORE_SETTINGS.hours,
      announcementTag: data.announcement_tag || STORE_SETTINGS.announcementTag,
      announcementMessage:
        data.announcement_message || STORE_SETTINGS.announcementMessage,
      freeGroundThresholdCents: Number(data.free_ground_threshold_cents),
      taxRateBps: Number(data.default_tax_rate_bps),
    };
  } catch {
    return STORE_SETTINGS;
  }
}

export function getStaticCategories(): StorefrontCategory[] {
  return DEV_CATEGORIES;
}

export function getStaticEquipmentModels(): StorefrontEquipmentModel[] {
  return DEV_EQUIPMENT_MODELS;
}
