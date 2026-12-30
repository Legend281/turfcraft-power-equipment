import { slugify } from "@/lib/utils";
import {
  getStaticBrandModelCounts,
  getStaticModelsForBrand,
  type StorefrontBrandModel,
} from "@/lib/data/brand-models-catalog";

export interface CatalogBrandLite {
  id?: string;
  name: string;
  slug: string;
}

export type SharedImportDepartmentTarget =
  | "auto"
  | "new-mowers"
  | "used-mowers"
  | "new-parts"
  | "used-parts"
  | "engines";

/**
 * Alias map normalizing common dealer/manufacturer spellings to TurfCraft's
 * canonical 31 mower brand slugs and 14 engine brand slugs.
 */
const BRAND_ALIASES: Array<{
  pattern: RegExp;
  slug: string;
  fallbackSlugs?: string[];
  isEngine?: boolean;
}> = [
  // Engine-specific brands (kept separate per catalog rules)
  { pattern: /\bvanguard\b/i, slug: "vanguard", isEngine: true },
  {
    pattern: /\bbriggs\s*(?:&|and)\s*stratton\b|\bbriggs\b/i,
    slug: "briggs-stratton",
    isEngine: true,
  },
  {
    pattern: /\bkawasaki\s+engines?\b|\bkawasaki\s+(?:fx|fs|fr|fj|fh|fd|ft)\d+/i,
    slug: "kawasaki-engines",
    isEngine: true,
  },
  { pattern: /\bkawasaki\b/i, slug: "kawasaki-engines", isEngine: true },
  {
    pattern:
      /\bkohler\s+engines?\b|\bkohler\s+(?:command\s*pro|confidant|courage|7000|kt\d+|ch\d+|cv\d+|xt\d+|sv\d+|zt\d+)/i,
    slug: "kohler-engines",
    fallbackSlugs: ["kohler"],
    isEngine: true,
  },
  {
    pattern: /\bkohler\b/i,
    slug: "kohler-engines",
    fallbackSlugs: ["kohler"],
    isEngine: true,
  },
  {
    pattern:
      /\bhonda\s+engines?\b|\bhonda\s+(?:gx|gxv|gcv|igx|gc)\d+/i,
    slug: "honda-engines",
    fallbackSlugs: ["honda"],
    isEngine: true,
  },
  {
    pattern:
      /\bsubaru\s*\/?\s*robin\b|\brobin\s+subaru\b|\bsubaru\s+(?:ex|eh|ey)\d+/i,
    slug: "subaru-robin",
    isEngine: true,
  },
  {
    pattern: /\bpowermore\b|\bmtd\s*\/?\s*powermore\b/i,
    slug: "mtd-powermore",
    isEngine: true,
  },
  { pattern: /\bloncin\b/i, slug: "loncin", isEngine: true },
  { pattern: /\btecumseh\b/i, slug: "tecumseh", isEngine: true },
  { pattern: /\bonan\b|\bcummins\s+onan\b/i, slug: "onan", isEngine: true },
  { pattern: /\bpredator\b/i, slug: "predator", isEngine: true },
  { pattern: /\byanmar\b/i, slug: "yanmar", isEngine: true },
  {
    pattern: /\byamaha\b/i,
    slug: "yamaha-engines",
    fallbackSlugs: ["yamaha"],
    isEngine: true,
  },
  {
    pattern:
      /\bkubota\s+(?:engines?|diesel\s+engine|crate\s+engine|replacement\s+engine|d\d{3,4}|z\d{3}|wg\d{3}|v\d{4})\b/i,
    slug: "kubota-engines",
    fallbackSlugs: ["kubota"],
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
  /\b(crate\s+engine|replacement\s+engine|vertical\s+shaft\s+engine|horizontal\s+shaft\s+engine|small\s+engine|short\s+block|long\s+block|repower\s+kit|engine\s+assembly|diesel\s+engine|v-?twin\s+engine|carburetor|ignition\s+coil|recoil\s+starter|cylinder\s+head|starter\s+motor|stator|voltage\s+regulator)\b/i;

const MOWER_CHASSIS_SIGNAL =
  /\b(zero[- ]?turn|riding\s+(?:lawn\s+)?mower|lawn\s+tractor|garden\s+tractor|walk[- ]?behind|push\s+mower|stand[- ]?on\s+mower|deck\s+belt|mower\s+blade|spindle\s+assembly|deck\s+rebuild|mulching\s+kit|bagger\s+kit)\b/i;

const USED_CONDITION_SIGNAL =
  /\b(used|pre[- ]?owned|certified\s+used|reconditioned|refurbished|remanufactured|salvage|take[- ]?off|pulled\s+from|donor\s+unit|parts\s+only|as[- ]?is|shop[- ]?tested\s+used)\b/i;

function resolveSlugInCatalog(
  candidateSlug: string,
  brands: CatalogBrandLite[],
  fallbackSlugs: string[] = []
): string | null {
  const candidates = [candidateSlug, ...fallbackSlugs];
  for (const cand of candidates) {
    const exact = brands.find(
      (b) => b.slug.toLowerCase() === cand.toLowerCase()
    );
    if (exact) return exact.slug;
  }
  return null;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildFlexibleTokenRegex(token: string): RegExp | null {
  const cleaned = token.trim();
  if (cleaned.length < 3) return null;
  // Avoid false positives on bare 1-3 digit numbers like "200", "500", "60"
  if (/^\d{1,3}$/.test(cleaned)) return null;
  // Avoid overly generic English words
  if (/^(pro|max|plus|mini|zero|turn|lawn|yard|deck|belt|part|mower|series|edition|classic|commercial|residential|standard|heavy|duty|ultra|super|power|drive|turbo|sport|select|prime|elite|force|master)$/i.test(cleaned)) {
    return null;
  }
  const flexible = escapeRegExp(cleaned).replace(/(?:\\-|\\\s|\s)+/g, "[\\s-]+");
  return new RegExp(`(?<![a-z0-9])${flexible}(?![a-z0-9])`, "i");
}

/**
 * Reverse lookup: scans ALL 1,835 equipment models across our 31 mower brands
 * to infer the exact brand even if the dealer title omitted the brand name
 * (e.g. "Z930M 60\" Mulch Kit" -> John Deere, "Lazer Z E-Series Deck Belt" -> Exmark).
 */
export function inferBrandFromModelsInText(
  text: string,
  brands: CatalogBrandLite[]
): { brandSlug: string; matchedModelSlugs: string[] } | null {
  const trimmed = text.trim();
  if (trimmed.length < 4) return null;

  const hitsByBrand = new Map<string, { score: number; slugs: string[] }>();

  for (const catalogBrandSlug of Object.keys(getStaticBrandModelCounts())) {
    const resolvedBrand = resolveSlugInCatalog(catalogBrandSlug, brands);
    if (!resolvedBrand) continue;

    for (const model of getStaticModelsForBrand(catalogBrandSlug)) {
      // Only use distinctive model numbers (>= 4 chars with at least one letter + digit, or multi-word series/model >= 7 chars)
      const num = model.modelNumber.trim();
      const isDistinctiveCode =
        num.length >= 4 && /[a-z]/i.test(num) && /\d/.test(num);
      const isDistinctiveName =
        num.length >= 7 && /\s/.test(num) && !/^(series|model)\s/i.test(num);

      if (!isDistinctiveCode && !isDistinctiveName) continue;

      const re = buildFlexibleTokenRegex(num);
      if (!re || !re.test(trimmed)) continue;

      const prev = hitsByBrand.get(resolvedBrand) ?? { score: 0, slugs: [] };
      prev.score += num.length + (isDistinctiveCode ? 4 : 2);
      if (!prev.slugs.includes(model.slug)) {
        prev.slugs.push(model.slug);
      }
      hitsByBrand.set(resolvedBrand, prev);
    }
  }

  let best: { brandSlug: string; score: number; slugs: string[] } | null = null;
  for (const [brandSlug, data] of hitsByBrand.entries()) {
    if (!best || data.score > best.score) {
      best = { brandSlug, score: data.score, slugs: data.slugs };
    }
  }

  return best
    ? { brandSlug: best.brandSlug, matchedModelSlugs: best.slugs.slice(0, 15) }
    : null;
}

/**
 * Intelligent 45-brand resolver (31 mower brands + 14 engine brands).
 * Disambiguates mower chassis brands from engine brands AND falls back to
 * reverse model-to-brand lookup across all 1,835 equipment models.
 */
export function matchSmartBrandSlug(input: {
  detectedBrand: string | null;
  title: string;
  description?: string;
  departmentTarget?: SharedImportDepartmentTarget;
  brands: CatalogBrandLite[];
}): string {
  const { detectedBrand, title, description = "", departmentTarget, brands } =
    input;
  if (brands.length === 0) return "";

  const normDetected = (detectedBrand ?? "").trim();
  const titleText = title.trim();
  const combinedText = `${titleText} ${description.slice(0, 420)}`;
  const isEngineIntent =
    departmentTarget === "engines" ||
    (ENGINE_PRODUCT_SIGNAL.test(titleText) &&
      !MOWER_CHASSIS_SIGNAL.test(titleText));

  const maybePromoteToEngineBrand = (slug: string): string => {
    if (!isEngineIntent) return slug;
    if (slug === "kubota") {
      return resolveSlugInCatalog("kubota-engines", brands) ?? slug;
    }
    if (slug === "honda") {
      return resolveSlugInCatalog("honda-engines", brands) ?? slug;
    }
    if (slug === "kohler") {
      return resolveSlugInCatalog("kohler-engines", brands) ?? slug;
    }
    if (slug === "yamaha") {
      return resolveSlugInCatalog("yamaha-engines", brands) ?? slug;
    }
    return slug;
  };

  // 1. Exact/alias check on explicitly detected brand field
  if (normDetected) {
    const directExact = brands.find(
      (b) =>
        b.name.toLowerCase() === normDetected.toLowerCase() ||
        b.slug.toLowerCase() === normDetected.toLowerCase() ||
        slugify(b.name) === slugify(normDetected)
    );
    if (directExact) {
      return maybePromoteToEngineBrand(directExact.slug);
    }

    for (const alias of BRAND_ALIASES) {
      if (alias.pattern.test(normDetected)) {
        const resolved = resolveSlugInCatalog(
          alias.slug,
          brands,
          alias.fallbackSlugs
        );
        if (resolved) return maybePromoteToEngineBrand(resolved);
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
      const resolved = resolveSlugInCatalog(
        alias.slug,
        brands,
        alias.fallbackSlugs
      );
      if (resolved) return maybePromoteToEngineBrand(resolved);
    }
  }

  // 3. Longest-name fallback against live catalog brand names in title
  const sortedBrands = [...brands].sort((a, b) => b.name.length - a.name.length);
  for (const b of sortedBrands) {
    const escaped = escapeRegExp(b.name.toLowerCase());
    if (new RegExp(`\\b${escaped}\\b`, "i").test(titleText)) {
      return maybePromoteToEngineBrand(b.slug);
    }
  }

  // 4. Reverse model-to-brand lookup across all 1,835 models (catches titles like "Z930M Deck Kit")
  if (!isEngineIntent) {
    const reverse = inferBrandFromModelsInText(titleText, brands);
    if (reverse) return reverse.brandSlug;
  }

  // 5. Last-resort check in description opening
  for (const alias of orderedAliases) {
    if (alias.pattern.test(combinedText)) {
      const resolved = resolveSlugInCatalog(
        alias.slug,
        brands,
        alias.fallbackSlugs
      );
      if (resolved) return maybePromoteToEngineBrand(resolved);
    }
  }

  if (!isEngineIntent) {
    const reverseDesc = inferBrandFromModelsInText(combinedText, brands);
    if (reverseDesc) return reverseDesc.brandSlug;
  }

  return "";
}

/**
 * Automatically detects exact matching equipment model slugs from our 1,835-model
 * catalog based on product title, MPN, SKU, specifications, and description.
 * Matches exact model numbers, flexible space/hyphen variants, model names,
 * and series names (e.g., "Lazer Z E-Series 60\"" -> exmark-lazer-z-e-series).
 */
export function detectCompatibleModelSlugs(input: {
  brandSlug: string;
  name: string;
  mpn?: string;
  sku?: string;
  description?: string;
  specifications?: Record<string, string>;
}): string[] {
  const {
    brandSlug,
    name,
    mpn = "",
    sku = "",
    description = "",
    specifications = {},
  } = input;
  if (!brandSlug) return [];

  const models: StorefrontBrandModel[] = getStaticModelsForBrand(brandSlug);
  if (models.length === 0) return [];

  const specFitText = Object.entries(specifications)
    .filter(([k]) => /model|fit|compat|replaces|series|equipment/i.test(k))
    .map(([, v]) => v)
    .join(" ");

  const titleAndCodes = [name, mpn, sku, specFitText].filter(Boolean).join(" ");
  const fullSearchSpace = [titleAndCodes, description.slice(0, 1800)]
    .filter(Boolean)
    .join(" ");

  // Prefer longest/most-specific model numbers first so "XT1 LT46" beats generic prefixes
  const sorted = [...models].sort(
    (a, b) => b.modelNumber.length - a.modelNumber.length
  );

  const matched: string[] = [];
  const matchedUpperNumbers: string[] = [];

  // Pass 1: Direct modelNumber and modelName matches
  for (const m of sorted) {
    const numRe = buildFlexibleTokenRegex(m.modelNumber);
    const nameRe =
      m.modelName &&
      m.modelName.toLowerCase() !== m.modelNumber.toLowerCase() &&
      m.modelName.length >= 5
        ? buildFlexibleTokenRegex(m.modelName)
        : null;

    const hit =
      (numRe && numRe.test(fullSearchSpace)) ||
      (nameRe && nameRe.test(titleAndCodes));

    if (!hit) continue;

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

  // Pass 2: If exact pass found nothing, try stripping deck widths (e.g. "ZT1-54" -> "ZT1", "MZ61" -> "MZ")
  // or matching distinctive series prefixes in the title
  if (matched.length === 0) {
    const strippedTitle = titleAndCodes
      .replace(/\b(\d{2})["”']?\s*(?:inch|in\b)?/gi, " $1 ")
      .replace(/\s+/g, " ");

    for (const m of sorted) {
      // Check if model number has a base prefix before a deck width or suffix (e.g. "ZT1 54" vs "ZT1-54")
      const compactModel = m.modelNumber.replace(/[\s-]+/g, "").toUpperCase();
      if (compactModel.length >= 4 && /[A-Z]/.test(compactModel) && /\d/.test(compactModel)) {
        const compactSearch = strippedTitle.replace(/[\s-]+/g, "").toUpperCase();
        if (compactSearch.includes(compactModel)) {
          matched.push(m.slug);
          if (matched.length >= 12) break;
        }
      }
    }
  }

  // Pass 3: Distinctive Series Name match in title (e.g., "TimeMaster", "Lazer Z E-Series")
  if (matched.length === 0) {
    const seriesMatches = new Set<string>();
    for (const m of sorted) {
      const series = m.seriesName.trim();
      if (
        series.length < 7 ||
        /\b(zero[- ]?turn|riding|walk[- ]?behind|lawn\s+tractor|commercial|residential|mowers?)\b/i.test(
          series
        )
      ) {
        continue;
      }
      const seriesRe = buildFlexibleTokenRegex(series);
      if (seriesRe && seriesRe.test(titleAndCodes)) {
        seriesMatches.add(m.slug);
        if (seriesMatches.size >= 8) break;
      }
    }
    matched.push(...seriesMatches);
  }

  return matched;
}

/**
 * Extracts cross-reference / superseded OEM part numbers from text and specs.
 */
export function extractCrossReferenceMpns(input: {
  text: string;
  specifications?: Record<string, string>;
  primaryMpn?: string;
}): string[] {
  const { text, specifications = {}, primaryMpn = "" } = input;
  const primaryNorm = primaryMpn.trim().toUpperCase();
  const candidates = new Set<string>();

  const harvestTokens = (raw: string) => {
    const tokens = raw.match(/\b[A-Z0-9]{2,6}[-.]?[A-Z0-9]{2,8}(?:-[A-Z0-9]{1,5})?\b/gi) ?? [];
    for (const tok of tokens) {
      const upper = tok.trim().toUpperCase();
      if (upper.length < 4 || upper.length > 24) continue;
      if (!/\d/.test(upper)) continue;
      if (/^(19|20)\d{2}$/.test(upper)) continue; // skip plain years
      if (/^\d{1,3}(?:HP|CC|IN|LB|AH|V|RPM|PSI)$/i.test(upper)) continue;
      if (upper === primaryNorm) continue;
      candidates.add(upper);
      if (candidates.size >= 12) break;
    }
  };

  for (const [k, v] of Object.entries(specifications)) {
    if (/replaces|supersedes|cross[- ]?ref|interchange|oem\s*#?|alt(?:ernate)?\s*part/i.test(k)) {
      harvestTokens(v);
    }
  }

  const inlineRegex =
    /(?:replaces(?:\s+oem(?:\s+part)?(?:\s*#|\s+numbers?)?)?|supersedes|cross[- ]?references?|interchanges?\s+with)\s*[:\-]?\s*([^\n.;]{3,160})/gi;
  let m: RegExpExecArray | null;
  while ((m = inlineRegex.exec(text)) !== null) {
    if (m[1]) harvestTokens(m[1]);
  }

  return Array.from(candidates).slice(0, 12);
}

/**
 * Extracts equipment year (e.g. 2023) and operating hours (e.g. 312) for used units.
 */
export function extractUsedYearAndHours(input: {
  title: string;
  description?: string;
  specifications?: Record<string, string>;
}): { usedYear: number | null; usedHours: number | null } {
  const { title, description = "", specifications = {} } = input;
  const currentYear = new Date().getFullYear() + 1;
  const combined = `${title} ${description.slice(0, 900)}`;

  let usedYear: number | null = null;
  const specYear =
    specifications["Year"] ??
    specifications["Model Year"] ??
    specifications["Mfg Year"];
  if (specYear) {
    const ym = specYear.match(/\b(19[7-9]\d|20[0-3]\d)\b/);
    if (ym?.[1]) {
      const y = Number(ym[1]);
      if (y >= 1970 && y <= currentYear) usedYear = y;
    }
  }
  if (!usedYear) {
    const titleYear = title.match(/\b(19[8-9]\d|20[0-3]\d)\b/);
    if (titleYear?.[1]) {
      const y = Number(titleYear[1]);
      if (y >= 1980 && y <= currentYear) usedYear = y;
    }
  }

  let usedHours: number | null = null;
  const specHours =
    specifications["Hours"] ??
    specifications["Engine Hours"] ??
    specifications["Operating Hours"] ??
    specifications["Meter Hours"];
  if (specHours) {
    const hm = specHours.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
    if (hm?.[1]) usedHours = Math.round(Number(hm[1]));
  }
  if (usedHours == null) {
    const inlineHours = combined.match(
      /(?:\b(?:only\s+)?(\d{1,5}(?:,\d{3})?)\s*(?:hrs?|hours?)\b|\bhours?\s*[:\-]\s*(\d{1,5}(?:,\d{3})?)\b)/i
    );
    const rawH = inlineHours?.[1] ?? inlineHours?.[2];
    if (rawH) {
      const parsed = Number(rawH.replace(/,/g, ""));
      if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 25000) {
        usedHours = Math.round(parsed);
      }
    }
  }

  return { usedYear, usedHours };
}

/**
 * Returns true if the title/specs strongly indicate a used/salvage/refurbished item.
 */
export function detectUsedConditionSignal(
  title: string,
  specifications: Record<string, string> = {}
): "used" | "refurbished" | null {
  const condSpec = (
    specifications["Condition"] ??
    specifications["Product Condition"] ??
    ""
  ).toLowerCase();
  if (/\b(refurbished|reconditioned|remanufactured)\b/.test(condSpec)) {
    return "refurbished";
  }
  if (/\b(used|pre[- ]?owned|salvage|parts only)\b/.test(condSpec)) {
    return "used";
  }

  if (/\b(refurbished|reconditioned|remanufactured)\b/i.test(title)) {
    return "refurbished";
  }
  if (USED_CONDITION_SIGNAL.test(title)) {
    return "used";
  }
  return null;
}

export interface JunkyardDonorDraft {
  sourceUrl?: string;
  yardStockNumber: string;
  year: number;
  brandSlug: string;
  brandName: string;
  model: string;
  equipmentType: string;
  deckSize: string;
  engineInfo: string;
  donorReason: string;
  yardRow: string;
  goodParts: string[];
  wholeChassisPriceDollars: number | null;
  imageUrls: string[];
  detectedModelSlugs: string[];
}

const DEFAULT_SALVAGE_PARTS: Array<{
  label: string;
  damagedPattern: RegExp;
}> = [
  { label: "Fabricated Deck Shell", damagedPattern: /\b(cracked|rusted|rotten|bent|missing|no)\s+deck\b/i },
  { label: "Hydro-Gear Transaxles", damagedPattern: /\b(blown|bad|seized|leaking|failed|missing|no)\s+(?:hydro|transaxle|transmission|wheel\s+motor)\b/i },
  { label: "Electric PTO Clutch", damagedPattern: /\b(bad|burnt|missing|no)\s+pto\b/i },
  { label: "Spindle Assemblies", damagedPattern: /\b(broken|bad|missing)\s+spindles?\b/i },
  { label: "Front Caster Forks", damagedPattern: /\b(bent|broken|missing)\s+(?:front\s+)?(?:caster|fork|axle)\b/i },
  { label: "Rear Turf Tires & Rims", damagedPattern: /\b(flat|missing|no)\s+(?:rear\s+)?(?:tires|wheels)\b/i },
  { label: "Seat & Suspension Assembly", damagedPattern: /\b(missing|no|torn|destroyed)\s+seat\b/i },
  { label: "Steering Control Arms", damagedPattern: /\b(missing|broken)\s+(?:steering|control\s+arms|levers)\b/i },
  { label: "Fuel Tank", damagedPattern: /\b(cracked|leaking|missing)\s+(?:fuel\s+)?tank\b/i },
  { label: "Wiring Harness & Switch Panel", damagedPattern: /\b(burnt|fire|melted|missing)\s+(?:wiring|harness)\b/i },
];

/**
 * Intelligent parser that turns raw pasted text (Facebook Marketplace, auction
 * listing, dealer trade-in notes, or extracted partner page text) into a
 * structured Junkyard Donor Machine draft.
 */
export function parseJunkyardDonorFromText(input: {
  title?: string;
  rawText: string;
  specifications?: Record<string, string>;
  priceDollars?: number | null;
  imageUrls?: string[];
  brands: CatalogBrandLite[];
  suggestedStockNumber: string;
  sourceUrl?: string;
}): JunkyardDonorDraft {
  const {
    rawText,
    specifications = {},
    priceDollars = null,
    imageUrls = [],
    brands,
    suggestedStockNumber,
    sourceUrl,
  } = input;

  const mowerBrands = brands.filter(
    (b) =>
      ![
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
      ].includes(b.slug)
  );

  const lines = rawText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const title = (input.title?.trim() || lines[0] || "Salvage Donor Mower").slice(0, 180);
  const fullText = `${title}\n${rawText}`;

  // 1. Year
  const { usedYear } = extractUsedYearAndHours({
    title,
    description: rawText,
    specifications,
  });
  const year = usedYear ?? new Date().getFullYear() - 5;

  // 2. Brand (31 mower brands + reverse model-to-brand lookup)
  const brandSlug = matchSmartBrandSlug({
    detectedBrand:
      specifications["Brand"] ?? specifications["Manufacturer"] ?? null,
    title,
    description: rawText,
    departmentTarget: "used-mowers",
    brands: mowerBrands.length > 0 ? mowerBrands : brands,
  });
  const matchedBrandObj = brands.find((b) => b.slug === brandSlug);
  const brandName = matchedBrandObj?.name ?? "OEM";

  // 3. Model (matched against our 1,835-model catalog!)
  const detectedModelSlugs = detectCompatibleModelSlugs({
    brandSlug,
    name: title,
    description: rawText,
    specifications,
  });
  const brandModels = brandSlug ? getStaticModelsForBrand(brandSlug) : [];
  const primaryModel = brandModels.find((m) => m.slug === detectedModelSlugs[0]);

  let modelStr = "";
  if (primaryModel) {
    modelStr =
      primaryModel.modelName &&
      primaryModel.modelName.toLowerCase() !== primaryModel.modelNumber.toLowerCase()
        ? `${primaryModel.modelName} (${primaryModel.modelNumber})`
        : primaryModel.modelNumber;
  } else {
    // Strip year, brand name, and generic words from title to produce a clean model label
    modelStr = title
      .replace(/\b(19|20)\d{2}\b/g, "")
      .replace(new RegExp(`\\b${escapeRegExp(brandName)}\\b`, "ig"), "")
      .replace(/\b(for\s+parts|parts\s+only|parts\s+mower|salvage|donor|junkyard|used|as[- ]?is)\b/ig, "")
      .replace(/\s+/g, " ")
      .replace(/^[\s\-–—:,]+|[\s\-–—:,]+$/g, "")
      .trim()
      .slice(0, 110);
  }
  if (!modelStr) modelStr = "Donor Chassis";

  // 4. Equipment Type
  let equipmentType: string = primaryModel?.equipmentType ?? "Zero-Turn Mower";
  if (/\b(stand[- ]?on|stander|v-?ride)\b/i.test(fullText)) {
    equipmentType = "Stand-On Mower";
  } else if (/\b(walk[- ]?behind|push\s+mower|timemaster|turfmaster|commercial\s+walk)\b/i.test(fullText)) {
    equipmentType = "Walk-Behind Mower";
  } else if (/\b(riding\s+(?:lawn\s+)?(?:mower|tractor)|lawn\s+tractor|garden\s+tractor|select\s+series)\b/i.test(fullText)) {
    equipmentType = "Riding Lawn Tractor";
  } else if (/\b(zero[- ]?turn|ztrak|lazer\s+z|timecutter|ultima\s+zt|turf\s+tiger|rzt)\b/i.test(fullText)) {
    equipmentType = "Zero-Turn Mower";
  }

  // 5. Deck Size
  let deckSize =
    specifications["Deck Size"] ??
    specifications["Cutting Width"] ??
    specifications["Deck Width"] ??
    "";
  if (!deckSize) {
    const deckMatch = fullText.match(
      /\b(21|22|30|32|34|36|38|42|44|46|48|50|52|54|60|61|66|72)\s*(?:"|”|''|in\.?|inch(?:es)?)\s*(fabricated|stamped|welded|commercial|accel\s+deep|turbolite|ultra\s*cut)?/i
    );
    if (deckMatch?.[1]) {
      const style = deckMatch[2]
        ? ` ${deckMatch[2].charAt(0).toUpperCase()}${deckMatch[2].slice(1)}`
        : Number(deckMatch[1]) >= 48
          ? " Fabricated"
          : "";
      deckSize = `${deckMatch[1]}"${style}`;
    } else if (primaryModel?.deckSizeInches) {
      deckSize = `${primaryModel.deckSizeInches}" Deck`;
    } else {
      deckSize = '52" Deck';
    }
  }

  // 6. Engine Info
  let engineInfo =
    specifications["Engine"] ??
    specifications["Engine Model"] ??
    specifications["Engine Brand"] ??
    "";
  if (!engineInfo) {
    const engMatch = fullText.match(
      /\b((?:kawasaki|kohler|briggs(?:\s*&\s*stratton)?|vanguard|honda|kubota|yanmar|yamaha|subaru|tecumseh|onan|predator)\s+[A-Z0-9][A-Z0-9.\s/-]{2,36}(?:\d+(?:\.\d+)?\s*hp)?)/i
    );
    if (engMatch?.[1]) {
      engineInfo = engMatch[1].replace(/\s+/g, " ").trim().slice(0, 120);
    } else {
      const hpMatch = fullText.match(/\b(\d{1,2}(?:\.\d)?\s*hp(?:\s+v-?twin)?)\b/i);
      engineInfo = hpMatch?.[1]
        ? `${hpMatch[1]} (See notes for condition)`
        : primaryModel?.engineSpec ?? "Engine status — inspect/verify";
    }
  }

  // 7. Donor Reason
  const reasonClues: string[] = [];
  const reasonMatchers: Array<[RegExp, string]> = [
    [/\b(blown\s+engine|thrown\s+rod|seized\s+engine|locked\s+up|knocking\s+engine|bad\s+engine|no\s+compression|needs\s+engine)\b/i, "Engine failure / blown motor"],
    [/\b(missing\s+engine|no\s+engine|without\s+engine)\b/i, "Missing engine — rolling donor chassis"],
    [/\b(blown\s+hydro|bad\s+transaxle|transmission\s+out|bad\s+wheel\s+motor|hydro\s+failed)\b/i, "Hydro/transaxle failure"],
    [/\b(bent\s+frame|frame\s+damage|wrecked|rolled\s+over|impact\s+damage)\b/i, "Frame/impact damage — clean drivetrain & deck components"],
    [/\b(cracked\s+deck|rusted\s+deck|bad\s+deck|missing\s+deck|no\s+deck)\b/i, "Deck shell damage / missing deck — clean engine & drive unit"],
    [/\b(electrical\s+issue|wiring\s+issue|no\s+spark|won'?t\s+start|does\s+not\s+run)\b/i, "Non-running electrical / fuel project unit"],
    [/\b(fleet\s+trade[- ]?in|commercial\s+trade[- ]?in|high\s+hours)\b/i, "Commercial fleet retirement / trade-in donor"],
  ];
  for (const [re, label] of reasonMatchers) {
    if (re.test(fullText)) reasonClues.push(label);
  }
  const donorReason =
    reasonClues.length > 0
      ? `${reasonClues.slice(0, 2).join("; ")} — parting out clean OEM assemblies.`
      : "Complete salvage donor unit acquired for OEM part pulls & chassis salvage.";

  // 8. Good Salvageable Parts (auto-infer intact components, exclude damaged ones!)
  const goodParts: string[] = [];
  const engineIsBad =
    /\b(blown|seized|thrown\s+rod|locked\s+up|bad|missing|no)\s+(?:engine|motor)\b/i.test(
      fullText
    );
  if (!engineIsBad && /\b(runs|running|good\s+engine|strong\s+engine|good\s+compression|starts\s+right\s+up)\b/i.test(fullText)) {
    goodParts.push("Running Engine Assembly");
  }
  for (const part of DEFAULT_SALVAGE_PARTS) {
    if (!part.damagedPattern.test(fullText)) {
      goodParts.push(part.label);
    }
  }
  // Explicitly mentioned good parts in text
  const explicitGoodMatch = fullText.match(
    /(?:good\s+parts|salvageable|intact|includes)\s*[:\-]\s*([^\n]{4,220})/i
  );
  if (explicitGoodMatch?.[1]) {
    const extras = explicitGoodMatch[1]
      .split(/[,;•|]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 3 && s.length <= 48);
    for (const ex of extras) {
      if (!goodParts.some((p) => p.toLowerCase() === ex.toLowerCase())) {
        goodParts.unshift(ex);
      }
    }
  }

  // 9. Whole Chassis Price
  let wholeChassisPriceDollars: number | null =
    priceDollars && priceDollars > 0 ? priceDollars : null;
  if (wholeChassisPriceDollars == null) {
    const pm = fullText.match(/\$\s*([0-9]{2,3}(?:,[0-9]{3})*|[0-9]{2,5})(?:\.(\d{2}))?/);
    if (pm?.[1]) {
      const val = Number(`${pm[1].replace(/,/g, "")}.${pm[2] ?? "00"}`);
      if (Number.isFinite(val) && val >= 25 && val <= 25000) {
        wholeChassisPriceDollars = val;
      }
    }
  }

  return {
    sourceUrl,
    yardStockNumber: suggestedStockNumber,
    year,
    brandSlug,
    brandName,
    model: modelStr,
    equipmentType,
    deckSize,
    engineInfo,
    donorReason,
    yardRow: "Main Yard",
    goodParts: goodParts.slice(0, 10),
    wholeChassisPriceDollars,
    imageUrls: imageUrls.slice(0, 4),
    detectedModelSlugs,
  };
}

export type PriceRoundingMode =
  | "exact"
  | "99"
  | "95"
  | "nearest5"
  | "nearest10";

/**
 * Applies percentage adjustment + clean retail price rounding (.99, .95, $5, $10).
 */
export function applySmartPriceAdjustment(
  basePrice: number,
  percentChange: number,
  rounding: PriceRoundingMode = "exact"
): number {
  if (!Number.isFinite(basePrice) || basePrice <= 0) return 0;
  const raw = Math.max(0, basePrice * (1 + (percentChange || 0) / 100));
  if (raw <= 0) return 0;

  if (rounding === "99") {
    return Number((Math.floor(raw) + 0.99).toFixed(2));
  }
  if (rounding === "95") {
    return Number((Math.floor(raw) + 0.95).toFixed(2));
  }
  if (rounding === "nearest5") {
    return Math.max(5, Math.round(raw / 5) * 5);
  }
  if (rounding === "nearest10") {
    return Math.max(10, Math.round(raw / 10) * 10);
  }
  return Number(raw.toFixed(2));
}

/**
 * Dedicated Engine Spec Intelligence for /engines imports:
 * extracts HP, Displacement (cc), Shaft Orientation, Shaft Dimensions,
 * Starting System, Cylinder configuration, and Fuel Type cleanly.
 */
export function extractEngineSpecifications(
  text: string,
  existingSpecs: Record<string, string> = {}
): Record<string, string> {
  const out: Record<string, string> = { ...existingSpecs };
  const hasKey = (re: RegExp) => Object.keys(out).some((k) => re.test(k));

  if (!hasKey(/horsepower|\bhp\b/i)) {
    const hp = text.match(/\b(\d{1,2}(?:\.\d)?)\s*[-]?\s*HP\b/i);
    if (hp?.[1]) out["Horsepower"] = `${hp[1]} HP`;
  }

  if (!hasKey(/displacement|\bcc\b/i)) {
    const cc = text.match(/\b(\d{2,4})\s*cc\b/i);
    if (cc?.[1]) out["Displacement"] = `${cc[1]}cc`;
  }

  if (!hasKey(/shaft\s+orientation|crankshaft\s+orientation/i)) {
    if (/\bvertical\s+shaft\b/i.test(text)) {
      out["Shaft Orientation"] = "Vertical Shaft";
    } else if (/\bhorizontal\s+shaft\b/i.test(text)) {
      out["Shaft Orientation"] = "Horizontal Shaft";
    }
  }

  if (!hasKey(/shaft\s+(?:size|diameter|dimensions)/i)) {
    const shaftDim = text.match(
      /\b(\d+(?:-\d+\/\d+|\.\d+|\/\d+)?["”]\s*[x×]\s*\d+(?:-\d+\/\d+|\.\d+|\/\d+)?["”]?)\b/i
    );
    if (shaftDim?.[1]) {
      out["Shaft Size"] = shaftDim[1].replace(/\s+/g, " ").trim();
    } else {
      const dia = text.match(
        /\b(1-1\/8|1|7\/8|3\/4|5\/8)["”]\s*(?:dia(?:meter)?\.?\s*)?(?:x\s*\d+(?:\.\d+)?["”]?)?\s*shaft\b/i
      );
      if (dia?.[1]) out["Shaft Diameter"] = `${dia[1]}"`;
    }
  }

  if (!hasKey(/start(?:ing)?\s*(?:system|type)|starter/i)) {
    if (/\belectric\s+start\b/i.test(text) && /\brecoil\b/i.test(text)) {
      out["Starting System"] = "Electric & Recoil Start";
    } else if (/\belectric\s+start\b/i.test(text)) {
      out["Starting System"] = "12V Electric Start";
    } else if (/\brecoil\s+start\b|\bpull\s+start\b/i.test(text)) {
      out["Starting System"] = "Recoil Pull Start";
    }
  }

  if (!hasKey(/cylinders?/i)) {
    if (/\b3[- ]?cyl(?:inder)?\b/i.test(text)) {
      out["Cylinders"] = "3-Cylinder";
    } else if (/\bv[- ]?twin\b|\b2[- ]?cyl(?:inder)?\b|\bopposed[- ]?twin\b/i.test(text)) {
      out["Cylinders"] = "V-Twin (2-Cylinder)";
    } else if (/\bsingle[- ]?cyl(?:inder)?\b/i.test(text)) {
      out["Cylinders"] = "Single Cylinder";
    }
  }

  if (!hasKey(/fuel/i)) {
    if (/\bdiesel\b/i.test(text)) {
      out["Fuel Type"] = "Diesel";
    } else if (/\bgasoline\b|\bunleaded\b|\befi\b|\bcarbureted\b/i.test(text)) {
      out["Fuel Type"] = "Gasoline";
    }
  }

  return out;
}

/**
 * Extracts real product image URLs directly from pasted browser HTML (`Ctrl+V`)
 * so copying a product page captures its photos automatically even on bot-blocked sites.
 */
export function extractImagesFromClipboardHtml(html: string): string[] {
  if (!html || html.length < 10) return [];
  const seen = new Set<string>();
  const out: string[] = [];

  const addCandidate = (raw: string) => {
    const cleaned = raw
      .replace(/&amp;/gi, "&")
      .trim()
      .split(/\s+/)[0];
    if (!cleaned || !/^https?:\/\//i.test(cleaned)) return;
    if (
      /sprite|favicon|logo|icon|badge|avatar|pixel|tracking|1x1|blank|spacer|placeholder|rating|star|flag|arrow|chevron|\.svg(\?|$)/i.test(
        cleaned
      )
    ) {
      return;
    }
    if (!seen.has(cleaned)) {
      seen.add(cleaned);
      out.push(cleaned);
    }
  };

  const imgSrcRe = /<img[^>]+(?:src|data-src|data-lazy-src)=["']([^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = imgSrcRe.exec(html)) !== null) {
    if (m[1]) addCandidate(m[1]);
    if (out.length >= 6) break;
  }

  if (out.length < 4) {
    const srcsetRe = /srcset=["']([^"']+)["']/gi;
    while ((m = srcsetRe.exec(html)) !== null) {
      const entries = (m[1] ?? "").split(",");
      // Prefer the largest variant (usually last in srcset)
      const best = entries[entries.length - 1]?.trim();
      if (best) addCandidate(best);
      if (out.length >= 6) break;
    }
  }

  return out.slice(0, 6);
}

const BRAND_3_LETTER_CODES: Record<string, string> = {
  "john-deere": "JDE",
  "cub-cadet": "CUB",
  "bad-boy-mowers": "BBM",
  "dixie-chopper": "DXC",
  "country-clipper": "CCL",
  "troy-bilt": "TBT",
  "yard-machines": "YMC",
  "yard-man": "YMN",
  "lawn-boy": "LBY",
  yardmax: "YMX",
  "kawasaki-engines": "KAW",
  "kohler-engines": "KOH",
  "briggs-stratton": "BNS",
  vanguard: "VAN",
  "honda-engines": "HON",
  "kubota-engines": "KUB",
  "yamaha-engines": "YAM",
  "subaru-robin": "SUB",
  "mtd-powermore": "MTD",
};

/**
 * Cleans messy partner SKUs/MPNs (e.g. "FERRIS ISX™ 2200 ZERO TURN MOWERS-5902180"
 * or "-5901893") into a crisp OEM part/model code (e.g. "5902180", "918-04822B").
 */
export function extractCleanOemMpn(input: {
  rawSku?: string;
  rawMpn?: string;
  title?: string;
}): string {
  const candidates = [input.rawMpn ?? "", input.rawSku ?? ""];

  for (const raw of candidates) {
    const trimmed = raw.trim();
    if (!trimmed) continue;

    // Strip leading stray dashes/punctuation (e.g. "-5901893" -> "5901893")
    const noLeadingDash = trimmed.replace(/^[\s\-–—#:]+/, "").trim();

    // If it's already a clean compact alphanumeric/hyphen code (<= 24 chars, no spaces/TM symbols)
    if (
      noLeadingDash.length >= 3 &&
      noLeadingDash.length <= 24 &&
      /^[A-Za-z0-9][A-Za-z0-9._-]{2,23}$/.test(noLeadingDash) &&
      !/^TC-[A-Z]{2}-/i.test(noLeadingDash)
    ) {
      return noLeadingDash.toUpperCase();
    }

    // Messy partner SKU containing spaces/TM symbols -> grab trailing code after last hyphen/space
    // e.g. "FERRIS ISX™ 2200 ZERO TURN MOWERS-5902180" -> "5902180"
    const tailMatch = noLeadingDash.match(
      /(?:[-–—\s(])([A-Za-z]{0,4}\d[A-Za-z0-9.-]{2,18})\)?$/
    );
    if (tailMatch?.[1] && /\d/.test(tailMatch[1])) {
      return tailMatch[1].toUpperCase();
    }
  }

  // Fallback: inspect title for OEM code in parentheses or trailing hyphen (e.g. "(5901737)" or "- 5902106")
  const title = (input.title ?? "").trim();
  if (title) {
    const parenMatch = title.match(/\(([A-Za-z]{0,4}\d[A-Za-z0-9.-]{2,18})\)/);
    if (parenMatch?.[1] && !/^(19|20)\d{2}$/.test(parenMatch[1])) {
      return parenMatch[1].toUpperCase();
    }
    const trailingDash = title.match(
      /(?:[-–—|]\s*)([A-Za-z]{0,4}\d[A-Za-z0-9.-]{3,18})$/
    );
    if (trailingDash?.[1] && !/^(19|20)\d{2}$/.test(trailingDash[1])) {
      return trailingDash[1].toUpperCase();
    }
  }

  return "";
}

/**
 * Generates a standardized, branded TurfCraft Store SKU:
 *   TC-<DEPT>-<BRAND>-<CODE>
 * Examples:
 *   TC-NM-FER-5901737   (New Mower · Ferris · 5901737)
 *   TC-EN-KAW-FX730V    (Engine · Kawasaki · FX730V)
 *   TC-NP-CUB-91804822B (New Part · Cub Cadet · 918-04822B)
 */
export function generateTurfcraftSku(input: {
  department: "new-mowers" | "used-mowers" | "new-parts" | "used-parts" | "engines";
  brandSlug?: string;
  brandName?: string;
  mpn?: string;
  title?: string;
  seed?: string;
  randomSuffix?: boolean;
}): { sku: string; mpn: string } {
  const deptPrefix =
    input.department === "new-mowers"
      ? "NM"
      : input.department === "used-mowers"
        ? "UM"
        : input.department === "engines"
          ? "EN"
          : input.department === "used-parts"
            ? "UP"
            : "NP";

  const normBrandSlug = (input.brandSlug ?? "").trim().toLowerCase();
  const brandCode =
    BRAND_3_LETTER_CODES[normBrandSlug] ??
    (normBrandSlug || input.brandName || "OEM")
      .replace(/[^A-Za-z0-9]/g, "")
      .slice(0, 3)
      .toUpperCase()
      .padEnd(2, "X");

  const cleanMpn = extractCleanOemMpn({
    rawMpn: input.mpn,
    title: input.title,
  });

  let codeSuffix = "";
  if (cleanMpn) {
    codeSuffix = cleanMpn.replace(/[^A-Za-z0-9]/g, "").slice(0, 14).toUpperCase();
  }

  if (codeSuffix.length < 3) {
    if (input.randomSuffix) {
      codeSuffix = String(Math.floor(1000 + Math.random() * 9000));
    } else {
      const seedStr = `${normBrandSlug}|${input.title ?? ""}|${input.seed ?? ""}`;
      let hash = 0;
      for (let i = 0; i < seedStr.length; i++) {
        hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
      }
      codeSuffix = String((hash % 9000) + 1000);
    }
  }

  const sku = `TC-${deptPrefix}-${brandCode || "OEM"}-${codeSuffix}`.slice(0, 64);
  const mpn = (cleanMpn || sku).slice(0, 64);
  return { sku, mpn };
}


