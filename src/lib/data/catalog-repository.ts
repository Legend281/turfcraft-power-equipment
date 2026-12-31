import "server-only";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  DEV_BRANDS,
  DEV_CATEGORIES,
  DEV_EQUIPMENT_MODELS,
  STORE_SETTINGS,
  getBrandsForDepartment,
  type StorefrontBrand,
  type StorefrontCategory,
  type StorefrontDepartmentKey,
  type StorefrontEquipmentModel,
  type StorefrontJunkyardUnit,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import {
  DEV_FAQS,
  DEV_GUIDES,
  type StorefrontFaq,
  type StorefrontGuide,
} from "@/lib/data/dev-content";
import {
  getStaticBrandModelCounts,
  getStaticModelsForBrand,
  type BrandModelEquipmentType,
  type StorefrontBrandModel,
} from "@/lib/data/brand-models-catalog";
import { filterProductsForBrandModel } from "@/lib/data/model-matching";
import {
  buildSearchAutocomplete,
  searchRankedProducts,
} from "@/lib/search/catalog-search";
import { isWholeNonPartEquipment } from "@/lib/data/mower-parts-taxonomy";

export const ENGINE_BRAND_SLUGS = new Set([
  "kawasaki-engines",
  "kohler-engines",
  "briggs-stratton",
  "vanguard",
  "honda-engines",
  "kubota-engines",
  "yanmar",
  "yamaha-engines",
  "subaru-robin",
  "mtd-powermore",
  "loncin",
  "tecumseh",
  "onan",
  "predator",
]);

const ENGINE_BRAND_ORDER = [
  "kawasaki-engines",
  "kohler-engines",
  "briggs-stratton",
  "vanguard",
  "honda-engines",
  "kubota-engines",
  "yanmar",
  "yamaha-engines",
  "subaru-robin",
  "mtd-powermore",
  "loncin",
  "tecumseh",
  "onan",
  "predator",
];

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
 * Safely fetches all rows from a PostgREST table beyond Supabase's 1,000-row
 * single-query limit by paging in 1,000-row batches.
 */
async function fetchAllBatched<T>(
  fetchPage: (
    from: number,
    to: number
  ) => PromiseLike<{ data: T[] | null; error: unknown }>,
  maxRows = 15000
): Promise<{ data: T[]; error: unknown }> {
  const PAGE = 1000;
  const all: T[] = [];
  for (let from = 0; from < maxRows; from += PAGE) {
    const res = await fetchPage(from, from + PAGE - 1);
    if (res.error) return { data: all, error: res.error };
    const chunk = res.data ?? [];
    all.push(...chunk);
    if (chunk.length < PAGE) break;
  }
  return { data: all, error: null };
}

/**
 * Fetch all published storefront products from Supabase PostgreSQL.
 * Automatically batches past Supabase's 1,000-row PostgREST cap so catalogs
 * with thousands of products, photos, and compatibility rows never truncate.
 */
export async function fetchStorefrontProducts(): Promise<StorefrontProduct[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  try {
    const [
      { data: products, error: prodErr },
      { data: brands },
      { data: categories },
      { data: images },
      { data: inventoryRows },
      { data: compatRows },
      { data: eqModels },
      { data: approvedReviews },
    ] = await Promise.all([
      fetchAllBatched((from, to) =>
        supabase
          .from("products")
          .select("*")
          .eq("status", "published")
          .order("is_featured", { ascending: false })
          .order("created_at", { ascending: false })
          .range(from, to)
      ),
      supabase.from("brands").select("id, slug, name").eq("is_active", true),
      supabase
        .from("categories")
        .select("id, slug, name, parent_id")
        .eq("is_active", true),
      fetchAllBatched((from, to) =>
        supabase
          .from("product_images")
          .select("product_id, url, is_primary, sort_order")
          .order("is_primary", { ascending: false })
          .order("sort_order", { ascending: true })
          .range(from, to)
      ),
      fetchAllBatched((from, to) =>
        supabase
          .from("inventory")
          .select("product_id, quantity_on_hand, quantity_reserved")
          .range(from, to)
      ),
      fetchAllBatched((from, to) =>
        supabase
          .from("product_compatibility")
          .select("product_id, equipment_model_id")
          .range(from, to)
      ),
      fetchAllBatched((from, to) =>
        supabase.from("equipment_models").select("id, slug").range(from, to)
      ),
      supabase
        .from("reviews")
        .select("product_id, rating")
        .eq("status", "approved"),
    ]);

    if (prodErr || !products) {
      return [];
    }

    const brandMap = new Map((brands ?? []).map((b) => [b.id, b]));
    const catMap = new Map((categories ?? []).map((c) => [c.id, c]));
    const invMap = new Map((inventoryRows ?? []).map((i) => [i.product_id, i]));
    const modelSlugMap = new Map((eqModels ?? []).map((m) => [m.id, m.slug]));

    const reviewStats = new Map<string, { sum: number; count: number }>();
    for (const r of approvedReviews ?? []) {
      if (!r.product_id) continue;
      const prev = reviewStats.get(r.product_id) ?? { sum: 0, count: 0 };
      prev.sum += Number(r.rating) || 0;
      prev.count += 1;
      reviewStats.set(r.product_id, prev);
    }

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

      const rev = reviewStats.get(p.id);
      const avgRating =
        rev && rev.count > 0 ? Number((rev.sum / rev.count).toFixed(1)) : 0;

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
        partSystem:
          typeof (p as { part_system?: string | null }).part_system === "string"
            ? (p as { part_system?: string | null }).part_system
            : null,
        partType:
          typeof (p as { part_type?: string | null }).part_type === "string"
            ? (p as { part_type?: string | null }).part_type
            : null,
        condition: p.condition,
        shortDescription: p.short_description ?? "",
        description: p.description ?? p.short_description ?? "",
        priceCents: Number(p.price_cents),
        salePriceCents:
          p.sale_price_cents != null ? Number(p.sale_price_cents) : null,
        stockQty: availableQty,
        shippingClass: p.shipping_class,
        shippingNote,
        rating: avgRating,
        reviewCount: rev?.count ?? 0,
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
    return [];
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
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from("junkyard_units")
      .select("*")
      .eq("status", "active")
      .order("arrived_at", { ascending: false });

    if (error || !data) return [];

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
    return [];
  }
}

export async function fetchStorefrontBrandBySlug(
  slug: string
): Promise<StorefrontBrand | null> {
  const brands = await fetchStorefrontBrands();
  return brands.find((b) => b.slug === slug) ?? null;
}

export async function fetchBrandDepartmentCounts(
  brandSlug: string
): Promise<Record<StorefrontDepartmentKey, number>> {
  const all = await fetchStorefrontProducts();
  const counts: Record<StorefrontDepartmentKey, number> = {
    "new-mowers": 0,
    "used-mowers": 0,
    "new-parts": 0,
    "used-parts": 0,
  };
  for (const p of all) {
    if (p.brandSlug !== brandSlug) continue;
    if (p.categoryHint === "mower") {
      if (p.condition === "new") counts["new-mowers"] += 1;
      else counts["used-mowers"] += 1;
    } else {
      if (p.condition === "new") counts["new-parts"] += 1;
      else counts["used-parts"] += 1;
    }
  }
  return counts;
}

export async function fetchStorefrontDepartmentProducts(
  department: StorefrontDepartmentKey,
  brandSlug?: string
): Promise<StorefrontProduct[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return [];
  }

  const all = await fetchStorefrontProducts();
  return all.filter((p) => {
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
      return (
        p.categoryHint !== "mower" &&
        p.condition === "new" &&
        p.partSystem !== "none" &&
        !isWholeNonPartEquipment(p)
      );
    }
    return (
      p.categoryHint !== "mower" &&
      (p.condition === "used" || p.condition === "refurbished") &&
      p.partSystem !== "none" &&
      !isWholeNonPartEquipment(p)
    );
  });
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

/**
 * Fetches all 14 lawn mower engine brands in canonical priority order.
 * Merges live Supabase brands with static engine brand metadata so all 14
 * appear immediately even before migration 014 is executed.
 */
export async function fetchStorefrontEngineBrands(): Promise<StorefrontBrand[]> {
  const allLive = await fetchStorefrontBrands();
  const liveBySlug = new Map(
    allLive.filter((b) => b.brandKind === "engine").map((b) => [b.slug, b])
  );
  const devBySlug = new Map(
    DEV_BRANDS.filter((b) => b.brandKind === "engine").map((b) => [b.slug, b])
  );

  const ordered: StorefrontBrand[] = [];
  const seen = new Set<string>();

  for (const slug of ENGINE_BRAND_ORDER) {
    const brand = liveBySlug.get(slug) ?? devBySlug.get(slug);
    if (brand) {
      ordered.push(brand);
      seen.add(slug);
    }
  }

  // Include any additional engine brands created via Admin
  for (const b of liveBySlug.values()) {
    if (!seen.has(b.slug)) {
      ordered.push(b);
    }
  }

  return ordered;
}

export async function fetchStorefrontEngineProducts(
  brandSlug?: string
): Promise<StorefrontProduct[]> {
  const all = await fetchStorefrontProducts();
  return all.filter((p) => {
    if (brandSlug) {
      return p.brandSlug === brandSlug;
    }
    return ENGINE_BRAND_SLUGS.has(p.brandSlug) || p.categoryHint === "engine";
  });
}

export async function searchStorefrontCatalog(params: {
  q?: string;
  brand?: string;
  department?: StorefrontDepartmentKey;
  condition?: string;
  limit?: number;
}): Promise<StorefrontProduct[]> {
  const all = await fetchStorefrontProducts();
  const q = (params.q ?? "").trim();

  const scoped = all.filter((p) => {
    if (params.brand && p.brandSlug !== params.brand) return false;
    if (
      params.condition &&
      params.condition !== "all" &&
      p.condition !== params.condition
    ) {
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
        !(
          p.categoryHint !== "mower" &&
          p.condition === "new" &&
          p.partSystem !== "none" &&
          !isWholeNonPartEquipment(p)
        )
      ) {
        return false;
      }
      if (
        params.department === "used-parts" &&
        !(
          p.categoryHint !== "mower" &&
          p.condition !== "new" &&
          p.partSystem !== "none" &&
          !isWholeNonPartEquipment(p)
        )
      ) {
        return false;
      }
    }
    return true;
  });

  return searchRankedProducts(scoped, q, params.limit);
}

export async function getStorefrontAutocomplete(q: string) {
  const all = await fetchStorefrontProducts();
  return buildSearchAutocomplete(all, q);
}

export interface LiveStoreSettings {
  storeName: string;
  legalName: string;
  tagline: string;
  logoUrl: string;
  address: string;
  phone: string;
  email: string;
  hours: string;
  announcementTag: string;
  announcementMessage: string;
  announcementActive: boolean;
  freeGroundThresholdCents: number;
  taxRateBps: number;
}

export async function fetchStoreSettings(): Promise<LiveStoreSettings> {
  const fallback: LiveStoreSettings = {
    ...STORE_SETTINGS,
    tagline: STORE_SETTINGS.announcementTag,
    announcementActive: true,
  };
  const supabase = await createServerSupabaseClient();
  if (!supabase) return fallback;

  try {
    const { data } = await supabase
      .from("store_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (!data) return fallback;

    return {
      ...fallback,
      storeName: data.store_name || fallback.storeName,
      legalName: data.store_name || fallback.legalName,
      tagline: data.tagline || fallback.tagline,
      logoUrl: data.logo_url || fallback.logoUrl,
      address: data.address_line || fallback.address,
      phone: data.support_phone || fallback.phone,
      email: data.support_email || fallback.email,
      hours: data.operating_hours || fallback.hours,
      announcementTag: data.announcement_tag || fallback.announcementTag,
      announcementMessage:
        data.announcement_message || fallback.announcementMessage,
      announcementActive: data.announcement_active,
      freeGroundThresholdCents: Number(data.free_ground_threshold_cents),
      taxRateBps: Number(data.default_tax_rate_bps),
    };
  } catch {
    return fallback;
  }
}

export async function fetchStorefrontCategories(): Promise<StorefrontCategory[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return DEV_CATEGORIES;

  try {
    const { data, error } = await supabase
      .from("categories")
      .select("id, name, slug, description, image_url, parent_id")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error || !data || data.length === 0) return DEV_CATEGORIES;

    const devBySlug = new Map(DEV_CATEGORIES.map((c) => [c.slug, c]));
    return data.map((c): StorefrontCategory => {
      const dev = devBySlug.get(c.slug);
      const isMower =
        c.slug.includes("mower") && !c.slug.includes("part");
      const isAcc =
        c.slug.includes("tire") ||
        c.slug.includes("batter") ||
        c.slug.includes("attach");
      const group: StorefrontCategory["group"] =
        dev?.group ?? (isMower ? "mowers" : isAcc ? "accessories" : "parts");
      return {
        slug: c.slug,
        name: c.name,
        group,
        parentLabel:
          dev?.parentLabel ??
          (group === "mowers"
            ? "New Mowers"
            : group === "accessories"
              ? "Shop All"
              : "New Parts"),
        parentHref:
          dev?.parentHref ??
          (group === "mowers"
            ? "/new-mowers"
            : group === "accessories"
              ? "/shop"
              : "/new-parts"),
        tagline: dev?.tagline ?? `Shop ${c.name} at TurfCraft Power Equipment`,
        description:
          c.description ??
          dev?.description ??
          `Browse genuine ${c.name} in stock and ready to ship from TurfCraft Power Equipment.`,
        bannerImage:
          c.image_url ??
          dev?.bannerImage ??
          "/images/banners/parts-hero-deck-rebuild.jpg",
      };
    });
  } catch {
    return DEV_CATEGORIES;
  }
}

function mapFaqGroup(raw: string): StorefrontFaq["group"] {
  const lower = raw.toLowerCase();
  if (lower.includes("freight") || lower.includes("ship") || lower.includes("mower")) {
    return "Mowers & Freight";
  }
  if (lower.includes("used") || lower.includes("warranty") || lower.includes("fleet")) {
    return "Used Fleet & Warranty";
  }
  if (lower.includes("order") || lower.includes("return") || lower.includes("pay")) {
    return "Orders & Returns";
  }
  return "Parts & Fitment";
}

export async function fetchStorefrontFaqs(): Promise<StorefrontFaq[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return DEV_FAQS;

  try {
    const { data, error } = await supabase
      .from("faqs")
      .select("id, category, question, answer")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error || !data || data.length === 0) return DEV_FAQS;

    return data.map((row) => ({
      id: row.id,
      group: mapFaqGroup(row.category),
      question: row.question,
      answer: row.answer,
    }));
  } catch {
    return DEV_FAQS;
  }
}

function parseMarkdownToSections(contentMd: string): StorefrontGuide["sections"] {
  const blocks = contentMd
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
  if (blocks.length === 0) {
    return [{ heading: "Overview", body: contentMd }];
  }
  const sections: StorefrontGuide["sections"] = [];
  let currentHeading = "Guide Overview";
  let currentBody: string[] = [];

  for (const block of blocks) {
    if (block.startsWith("#")) {
      if (currentBody.length > 0) {
        sections.push({ heading: currentHeading, body: currentBody.join("\n\n") });
        currentBody = [];
      }
      currentHeading = block.replace(/^#+\s*/, "").trim();
    } else {
      currentBody.push(block);
    }
  }
  if (currentBody.length > 0) {
    sections.push({ heading: currentHeading, body: currentBody.join("\n\n") });
  }
  return sections.length > 0 ? sections : [{ heading: "Overview", body: contentMd }];
}

export async function fetchStorefrontGuides(): Promise<StorefrontGuide[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return DEV_GUIDES;

  try {
    const { data, error } = await supabase
      .from("blog_posts")
      .select("*")
      .eq("status", "published")
      .order("published_at", { ascending: false });

    if (error || !data || data.length === 0) return DEV_GUIDES;

    const liveGuides: StorefrontGuide[] = data.map((post) => {
      const words = post.content_md.split(/\s+/).length;
      const mins = Math.max(2, Math.ceil(words / 200));
      return {
        slug: post.slug,
        title: post.title,
        category: post.category,
        readTime: `${mins} min read`,
        publishedAt: (post.published_at ?? post.created_at).slice(0, 10),
        authorName: post.author_name,
        excerpt: post.excerpt ?? post.content_md.slice(0, 180),
        imageUrl:
          post.cover_image_url ?? "/images/banners/parts-hero-deck-rebuild.jpg",
        sections: parseMarkdownToSections(post.content_md),
        relatedCategoryHref: "/shop",
        relatedCategoryLabel: "Shop Equipment & OEM Parts",
      };
    });

    const liveSlugs = new Set(liveGuides.map((g) => g.slug));
    return [...liveGuides, ...DEV_GUIDES.filter((g) => !liveSlugs.has(g.slug))];
  } catch {
    return DEV_GUIDES;
  }
}

export async function fetchStorefrontGuideBySlug(
  slug: string
): Promise<StorefrontGuide | null> {
  const all = await fetchStorefrontGuides();
  return all.find((g) => g.slug === slug) ?? null;
}

export interface LiveProductReview {
  id: string;
  authorName: string;
  rating: number;
  title: string | null;
  body: string;
  isVerifiedPurchase: boolean;
  experienceDate: string | null;
  createdAt: string;
}

export async function fetchApprovedReviewsForProduct(
  productId: string
): Promise<LiveProductReview[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from("reviews")
      .select(
        "id, author_name, rating, title, body, is_verified_purchase, experience_date, created_at"
      )
      .eq("product_id", productId)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      // Fallback if migration 011 has not yet been applied to the connected database
      const { data: fallbackData } = await supabase
        .from("reviews")
        .select(
          "id, author_name, rating, title, body, is_verified_purchase, created_at"
        )
        .eq("product_id", productId)
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(100);

      return (fallbackData ?? []).map((r) => ({
        id: r.id,
        authorName: r.author_name,
        rating: r.rating,
        title: r.title,
        body: r.body,
        isVerifiedPurchase: r.is_verified_purchase,
        experienceDate: null,
        createdAt: r.created_at,
      }));
    }

    return (data ?? []).map((r) => ({
      id: r.id,
      authorName: r.author_name,
      rating: r.rating,
      title: r.title,
      body: r.body,
      isVerifiedPurchase: r.is_verified_purchase,
      experienceDate: r.experience_date ?? null,
      createdAt: r.created_at,
    }));
  } catch {
    return [];
  }
}

export async function fetchApprovedStoreReviews(): Promise<LiveProductReview[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from("reviews")
      .select(
        "id, author_name, rating, title, body, is_verified_purchase, experience_date, created_at"
      )
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      const { data: fallbackData } = await supabase
        .from("reviews")
        .select(
          "id, author_name, rating, title, body, is_verified_purchase, created_at"
        )
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(200);

      return (fallbackData ?? []).map((r) => ({
        id: r.id,
        authorName: r.author_name,
        rating: r.rating,
        title: r.title,
        body: r.body,
        isVerifiedPurchase: r.is_verified_purchase,
        experienceDate: null,
        createdAt: r.created_at,
      }));
    }

    return (data ?? []).map((r) => ({
      id: r.id,
      authorName: r.author_name,
      rating: r.rating,
      title: r.title,
      body: r.body,
      isVerifiedPurchase: r.is_verified_purchase,
      experienceDate: r.experience_date ?? null,
      createdAt: r.created_at,
    }));
  } catch {
    return [];
  }
}

export function getStaticCategories(): StorefrontCategory[] {
  return DEV_CATEGORIES;
}

export function getStaticEquipmentModels(): StorefrontEquipmentModel[] {
  return DEV_EQUIPMENT_MODELS;
}

function mapEquipmentTypeName(name?: string | null): BrandModelEquipmentType {
  const lower = (name ?? "").toLowerCase();
  if (lower.includes("riding") || lower.includes("tractor")) {
    return "Riding Lawn Tractor";
  }
  if (lower.includes("walk") || lower.includes("push")) {
    return "Walk-Behind Mower";
  }
  if (lower.includes("engine")) {
    return "Small Engine";
  }
  return "Zero-Turn Mower";
}

/**
 * Fetches all active models for a given brand from Supabase `equipment_models`,
 * merged cleanly with the static client-verified catalog fallback when the DB
 * has not yet been populated with migration 012.
 */
export async function fetchStorefrontModelsForBrand(
  brandSlug: string
): Promise<StorefrontBrandModel[]> {
  const staticModels = getStaticModelsForBrand(brandSlug);
  const supabase = await createServerSupabaseClient();
  if (!supabase) return staticModels;

  try {
    const [{ data: brandRow }, { data: typeRows }] = await Promise.all([
      supabase
        .from("brands")
        .select("id, slug, name")
        .eq("slug", brandSlug)
        .maybeSingle(),
      supabase.from("equipment_types").select("id, name, slug"),
    ]);

    if (!brandRow) return staticModels;

    const typeById = new Map((typeRows ?? []).map((t) => [t.id, t.name]));

    let liveRows: Array<{
      id: string;
      slug: string;
      model_number: string;
      model_name: string;
      series_name?: string | null;
      sort_order?: number;
      equipment_type_id: string;
      deck_size_inches: number | null;
      engine_spec: string | null;
      transaxle_spec: string | null;
    }> = [];

    const primaryRes = await supabase
      .from("equipment_models")
      .select(
        "id, slug, model_number, model_name, series_name, sort_order, equipment_type_id, deck_size_inches, engine_spec, transaxle_spec"
      )
      .eq("brand_id", brandRow.id)
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("model_number", { ascending: true })
      .limit(1000);

    if (primaryRes.error) {
      // Fallback if migration 012 columns (series_name, sort_order) are not yet applied
      const fallbackRes = await supabase
        .from("equipment_models")
        .select(
          "id, slug, model_number, model_name, equipment_type_id, deck_size_inches, engine_spec, transaxle_spec"
        )
        .eq("brand_id", brandRow.id)
        .eq("is_active", true)
        .order("model_number", { ascending: true })
        .limit(1000);
      liveRows = (fallbackRes.data ?? []).map((r) => ({
        ...r,
        series_name: null,
        sort_order: 0,
      }));
    } else {
      liveRows = primaryRes.data ?? [];
    }

    const staticBySlug = new Map(staticModels.map((m) => [m.slug, m]));
    const staticByModelNum = new Map(
      staticModels.map((m) => [m.modelNumber.toLowerCase(), m])
    );

    const mappedLive: StorefrontBrandModel[] = liveRows.map((row, idx) => {
      const staticHint =
        staticBySlug.get(row.slug) ??
        staticByModelNum.get(row.model_number.toLowerCase());
      const eqType = mapEquipmentTypeName(typeById.get(row.equipment_type_id));
      return {
        id: row.id,
        slug: row.slug,
        brandSlug,
        modelNumber: row.model_number,
        modelName: row.model_name || row.model_number,
        seriesName:
          row.series_name?.trim() ||
          staticHint?.seriesName ||
          `${brandRow.name} ${eqType}s`,
        equipmentType: eqType,
        sortOrder:
          row.sort_order && row.sort_order > 0
            ? row.sort_order
            : staticHint?.sortOrder ?? idx + 1,
        deckSizeInches: row.deck_size_inches,
        engineSpec: row.engine_spec,
        transaxleSpec: row.transaxle_spec,
      };
    });

    // If migration 012 is applied, liveRows holds the full catalog (including admin additions/edits).
    // If migration 012 hasn't run yet (only 0-2 seed rows in DB), merge the remaining static catalog rows.
    if (mappedLive.length >= staticModels.length && mappedLive.length > 0) {
      return mappedLive.sort(
        (a, b) =>
          a.sortOrder - b.sortOrder ||
          a.modelNumber.localeCompare(b.modelNumber)
      );
    }

    const seenSlugs = new Set(mappedLive.map((m) => m.slug));
    const seenNums = new Set(mappedLive.map((m) => m.modelNumber.toLowerCase()));
    const merged = [...mappedLive];
    for (const sm of staticModels) {
      if (
        !seenSlugs.has(sm.slug) &&
        !seenNums.has(sm.modelNumber.toLowerCase())
      ) {
        merged.push(sm);
      }
    }

    return merged.sort(
      (a, b) =>
        a.sortOrder - b.sortOrder || a.modelNumber.localeCompare(b.modelNumber)
    );
  } catch {
    return staticModels;
  }
}

export async function fetchStorefrontModelBySlug(
  brandSlug: string,
  modelSlug: string
): Promise<StorefrontBrandModel | null> {
  const models = await fetchStorefrontModelsForBrand(brandSlug);
  return models.find((m) => m.slug === modelSlug) ?? null;
}

export async function fetchBrandModelCounts(): Promise<Record<string, number>> {
  const staticCounts = getStaticBrandModelCounts();
  const supabase = await createServerSupabaseClient();
  if (!supabase) return staticCounts;

  try {
    const [{ data: brands }, page1, page2] = await Promise.all([
      supabase.from("brands").select("id, slug").eq("is_active", true),
      supabase
        .from("equipment_models")
        .select("brand_id")
        .eq("is_active", true)
        .range(0, 999),
      supabase
        .from("equipment_models")
        .select("brand_id")
        .eq("is_active", true)
        .range(1000, 1999),
    ]);

    const models = [...(page1.data ?? []), ...(page2.data ?? [])];
    if (!brands || models.length === 0) return staticCounts;

    const slugById = new Map(brands.map((b) => [b.id, b.slug]));
    const liveCounts: Record<string, number> = {};
    for (const m of models) {
      const slug = slugById.get(m.brand_id);
      if (!slug) continue;
      liveCounts[slug] = (liveCounts[slug] ?? 0) + 1;
    }

    const merged: Record<string, number> = { ...staticCounts };
    for (const [slug, count] of Object.entries(liveCounts)) {
      merged[slug] = Math.max(merged[slug] ?? 0, count);
    }
    return merged;
  } catch {
    return staticCounts;
  }
}

export async function fetchModelDepartmentCounts(
  model: StorefrontBrandModel
): Promise<Record<StorefrontDepartmentKey, number>> {
  const all = await fetchStorefrontProducts();
  const matching = filterProductsForBrandModel(all, model);
  const counts: Record<StorefrontDepartmentKey, number> = {
    "new-mowers": 0,
    "used-mowers": 0,
    "new-parts": 0,
    "used-parts": 0,
  };
  for (const p of matching) {
    if (p.categoryHint === "mower") {
      if (p.condition === "new") counts["new-mowers"] += 1;
      else counts["used-mowers"] += 1;
    } else {
      if (p.condition === "new") counts["new-parts"] += 1;
      else counts["used-parts"] += 1;
    }
  }
  return counts;
}
