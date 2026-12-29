import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { slugify } from "@/lib/utils";
import {
  getStaticModelsForBrand,
  type StorefrontBrandModel,
} from "@/lib/data/brand-models-catalog";
import type {
  CatalogBrandRef,
  ImportDepartmentTarget,
} from "@/lib/admin/product-url-extractor";

/**
 * Alias map normalizing common dealer/manufacturer spellings to TurfCraft's
 * canonical 31 mower brand slugs and 14 engine brand slugs.
 */
const BRAND_ALIASES: Array<{ pattern: RegExp; slug: string; isEngine?: boolean }> = [
  // Engine-specific brands (kept separate per catalog rules)
  { pattern: /\bvanguard\b/i, slug: "vanguard", isEngine: true },
  {
    pattern: /\bbriggs\s*(?:&|and)\s*stratton\b|\bbriggs\b/i,
    slug: "briggs-stratton",
    isEngine: true,
  },
  {
    pattern: /\bkawasaki\s+engines?\b|\bkawasaki\s+(?:fx|fs|fr|fj)\d+/i,
    slug: "kawasaki-engines",
    isEngine: true,
  },
  { pattern: /\bkawasaki\b/i, slug: "kawasaki-engines", isEngine: true },
  {
    pattern: /\bkohler\s+engines?\b|\bkohler\s+(?:command\s*pro|confidant|courage|7000|kt\d+|ch\d+|cv\d+|xt\d+)/i,
    slug: "kohler",
    isEngine: true,
  },
  { pattern: /\bkohler\b/i, slug: "kohler", isEngine: true },
  {
    pattern: /\bsubaru\s*\/?\s*robin\b|\brobin\s+subaru\b|\bsubaru\s+(?:ex|eh)\d+/i,
    slug: "subaru-robin",
    isEngine: true,
  },
  { pattern: /\bpowermore\b|\bmtd\s*\/?\s*powermore\b/i, slug: "mtd-powermore", isEngine: true },
  { pattern: /\bloncin\b/i, slug: "loncin", isEngine: true },
  { pattern: /\btecumseh\b/i, slug: "tecumseh", isEngine: true },
  { pattern: /\bonan\b|\bcummins\s+onan\b/i, slug: "onan", isEngine: true },
  { pattern: /\bpredator\b/i, slug: "predator", isEngine: true },
  { pattern: /\byanmar\b/i, slug: "yanmar", isEngine: true },
  { pattern: /\byamaha\b/i, slug: "yamaha", isEngine: true },
  {
    pattern: /\bkubota\s+(?:engines?|diesel\s+engine|crate\s+engine|replacement\s+engine|d\d{3,4}|z\d{3}|wg\d{3})\b/i,
    slug: "kubota-engines",
    isEngine: true,
  },

  // Mower brands (all 31)
  { pattern: /\bjohn\s+deere\b|\bztrak\b/i, slug: "john-deere" },
  { pattern: /\bcub\s+cadet\b/i, slug: "cub-cadet" },
  { pattern: /\bbad\s+boy(?:\s+mowers?)?\b/i, slug: "bad-boy-mowers" },
  { pattern: /\bdixie\s+chopper\b/i, slug: "dixie-chopper" },
  { pattern: /\bcountry\s+clipper\b/i, slug: "country-clipper" },
  { pattern: /\btroy[- ]?bilt\b/i, slug: "troy-bilt" },
  { pattern: /\byard[- ]?machines?\b/i, slug: "yard-machines" },
  { pattern: /\byard[- ]?man\b/i, slug: "yard-man" },
  { pattern: /\blawn[- ]?boy\b/i, slug: "lawn-boy" },
  { pattern: /\byard\s*max\b/i, slug: "yardmax" },
  { pattern: /\bsimplicity\b/i, slug: "simplicity" },
  { pattern: /\bbolens\b/i, slug: "bolens" },
  { pattern: /\bwalker\b/i, slug: "walker" },
  { pattern: /\bmurray\b/i, slug: "murray" },
  { pattern: /\bhusqvarna\b/i, slug: "husqvarna" },
  { pattern: /\bhustler\b/i, slug: "hustler" },
  { pattern: /\bexmark\b/i, slug: "exmark" },
  { pattern: /\bferris\b/i, slug: "ferris" },
  { pattern: /\bgrasshopper\b/i, slug: "grasshopper" },
  { pattern: /\bgravely\b/i, slug: "gravely" },
  { pattern: /\bgreenworks\b/i, slug: "greenworks" },
  { pattern: /\bcraftsman\b/i, slug: "craftsman" },
  { pattern: /\bariens\b/i, slug: "ariens" },
  { pattern: /\bbobcat\b/i, slug: "bobcat" },
  { pattern: /\bkubota\b/i, slug: "kubota" },
  { pattern: /\bscag\b/i, slug: "scag" },
  { pattern: /\bsnapper\b/i, slug: "snapper" },
  { pattern: /\bspartan\b/i, slug: "spartan" },
  { pattern: /\bstihl\b/i, slug: "stihl" },
  { pattern: /\btoro\b/i, slug: "toro" },
  { pattern: /\bwright\b/i, slug: "wright" },
  { pattern: /\bego\b(?:\s+power\+?)?/i, slug: "ego" },
  { pattern: /\bhonda\b/i, slug: "honda" },
];

const ENGINE_PRODUCT_SIGNAL =
  /\b(crate\s+engine|replacement\s+engine|vertical\s+shaft\s+engine|horizontal\s+shaft\s+engine|small\s+engine|short\s+block|long\s+block|repower\s+kit|engine\s+assembly|diesel\s+engine|v-?twin\s+engine|carburetor|ignition\s+coil|recoil\s+starter|cylinder\s+head)\b/i;

const MOWER_CHASSIS_SIGNAL =
  /\b(zero[- ]?turn|riding\s+(?:lawn\s+)?mower|lawn\s+tractor|garden\s+tractor|walk[- ]?behind|push\s+mower|stand[- ]?on\s+mower|deck\s+belt|mower\s+blade|spindle\s+assembly|deck\s+rebuild)\b/i;

function resolveSlugInCatalog(
  candidateSlug: string,
  brands: CatalogBrandRef[]
): string | null {
  const exact = brands.find(
    (b) => b.slug.toLowerCase() === candidateSlug.toLowerCase()
  );
  return exact ? exact.slug : null;
}

/**
 * Intelligent 45-brand resolver (31 mower brands + 14 engine brands).
 * Disambiguates mower chassis brands from engine brands (e.g. an Exmark mower
 * powered by a Kawasaki engine -> "exmark", whereas a Kawasaki FX730V crate
 * engine -> "kawasaki-engines"; Kubota diesel engine -> "kubota-engines").
 */
export function matchSmartBrandSlug(input: {
  detectedBrand: string | null;
  title: string;
  description?: string;
  departmentTarget?: ImportDepartmentTarget;
  brands: CatalogBrandRef[];
}): string {
  const { detectedBrand, title, description = "", departmentTarget, brands } =
    input;
  if (brands.length === 0) return "";

  const normDetected = (detectedBrand ?? "").trim();
  const titleText = title.trim();
  const combinedText = `${titleText} ${description.slice(0, 320)}`;
  const isEngineIntent =
    departmentTarget === "engines" ||
    (ENGINE_PRODUCT_SIGNAL.test(titleText) && !MOWER_CHASSIS_SIGNAL.test(titleText));

  // 1. Exact/alias check on explicitly detected brand field
  if (normDetected) {
    const directExact = brands.find(
      (b) =>
        b.name.toLowerCase() === normDetected.toLowerCase() ||
        b.slug.toLowerCase() === normDetected.toLowerCase() ||
        slugify(b.name) === slugify(normDetected)
    );
    if (directExact) {
      if (directExact.slug === "kubota" && isEngineIntent) {
        const kubotaEng = resolveSlugInCatalog("kubota-engines", brands);
        if (kubotaEng) return kubotaEng;
      }
      return directExact.slug;
    }

    for (const alias of BRAND_ALIASES) {
      if (alias.pattern.test(normDetected)) {
        if (alias.slug === "kubota" && isEngineIntent) {
          const kubotaEng = resolveSlugInCatalog("kubota-engines", brands);
          if (kubotaEng) return kubotaEng;
        }
        const resolved = resolveSlugInCatalog(alias.slug, brands);
        if (resolved) return resolved;
      }
    }
  }

  // 2. Scan product title: prioritize mower brands when product is a mower/deck part,
  //    or prioritize engine brands when product is an engine/engine part.
  const orderedAliases = isEngineIntent
    ? [
        ...BRAND_ALIASES.filter((a) => a.isEngine),
        ...BRAND_ALIASES.filter((a) => !a.isEngine),
      ]
    : [
        ...BRAND_ALIASES.filter((a) => !a.isEngine),
        ...BRAND_ALIASES.filter((a) => a.isEngine),
      ];

  for (const alias of orderedAliases) {
    if (alias.pattern.test(titleText)) {
      if (alias.slug === "kubota" && isEngineIntent) {
        const kubotaEng = resolveSlugInCatalog("kubota-engines", brands);
        if (kubotaEng) return kubotaEng;
      }
      const resolved = resolveSlugInCatalog(alias.slug, brands);
      if (resolved) return resolved;
    }
  }

  // 3. Longest-name fallback against live catalog brand names in title
  const sortedBrands = [...brands].sort((a, b) => b.name.length - a.name.length);
  for (const b of sortedBrands) {
    const escaped = b.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`\\b${escaped}\\b`, "i").test(titleText)) {
      return b.slug;
    }
  }

  // 4. Last-resort check in description opening
  for (const alias of orderedAliases) {
    if (alias.pattern.test(combinedText)) {
      const resolved = resolveSlugInCatalog(alias.slug, brands);
      if (resolved) return resolved;
    }
  }

  return "";
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildModelRegex(modelNumber: string): RegExp | null {
  const cleaned = modelNumber.trim();
  if (cleaned.length < 3) return null;

  // Avoid false positives on bare 3-digit numbers like "200" or "500" (deck sizes, weights, RPMs)
  if (/^\d{1,3}$/.test(cleaned)) return null;

  // Normalize spaces/hyphens so "XT1-LT46" matches "XT1 LT46" and "Z930M" matches cleanly
  const flexible = escapeRegExp(cleaned).replace(/(?:\\-|\\\s|\s)+/g, "[\\s-]+");
  return new RegExp(`(?<![a-z0-9])${flexible}(?![a-z0-9])`, "i");
}

/**
 * Automatically detects exact matching equipment model slugs from our 1,835-model
 * catalog based on product title, MPN, SKU, specifications, and description.
 */
export function detectCompatibleModelSlugs(input: {
  brandSlug: string;
  name: string;
  mpn?: string;
  sku?: string;
  description?: string;
  specifications?: Record<string, string>;
}): string[] {
  const { brandSlug, name, mpn = "", sku = "", description = "", specifications = {} } =
    input;
  if (!brandSlug) return [];

  const models: StorefrontBrandModel[] = getStaticModelsForBrand(brandSlug);
  if (models.length === 0) return [];

  const specFitText = Object.entries(specifications)
    .filter(([k]) => /model|fit|compat|replaces|series|equipment/i.test(k))
    .map(([, v]) => v)
    .join(" ");

  const searchSpace = [name, mpn, sku, specFitText, description.slice(0, 1200)]
    .filter(Boolean)
    .join(" ");

  // Prefer longest/most-specific model numbers first so "XT1 LT46" beats generic prefixes
  const sorted = [...models].sort(
    (a, b) => b.modelNumber.length - a.modelNumber.length
  );

  const matched: string[] = [];
  const matchedUpperNumbers: string[] = [];

  for (const m of sorted) {
    const regex = buildModelRegex(m.modelNumber);
    if (!regex) continue;
    if (!regex.test(searchSpace)) continue;

    // Skip shorter substring model if a more specific model containing it already matched
    const upper = m.modelNumber.toUpperCase();
    const subsumed = matchedUpperNumbers.some(
      (longer) => longer !== upper && longer.includes(upper)
    );
    if (subsumed) continue;

    matched.push(m.slug);
    matchedUpperNumbers.push(upper);
    if (matched.length >= 25) break;
  }

  return matched;
}

/**
 * Links a product to matching live rows in public.equipment_models via
 * public.product_compatibility (safe upsert, never throws on missing model).
 */
export async function syncProductCompatibilityRows(
  db: SupabaseClient<Database>,
  productId: string,
  modelSlugs: readonly string[]
): Promise<number> {
  const uniqueSlugs = Array.from(
    new Set(modelSlugs.map((s) => s.trim().toLowerCase()).filter(Boolean))
  ).slice(0, 50);

  if (uniqueSlugs.length === 0) return 0;

  const { data: modelRows, error } = await db
    .from("equipment_models")
    .select("id, slug")
    .in("slug", uniqueSlugs);

  if (error || !modelRows || modelRows.length === 0) return 0;

  const rowsToUpsert = modelRows.map((m) => ({
    product_id: productId,
    equipment_model_id: m.id,
  }));

  const { error: upsertErr } = await db
    .from("product_compatibility")
    .upsert(rowsToUpsert, {
      onConflict: "product_id,equipment_model_id",
      ignoreDuplicates: true,
    });

  return upsertErr ? 0 : rowsToUpsert.length;
}
