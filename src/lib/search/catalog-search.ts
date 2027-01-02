import {
  ALL_PART_TYPES,
  MOWER_PART_SYSTEMS,
  productMatchesPartType,
} from "@/lib/data/mower-parts-taxonomy";
import type { StorefrontProduct } from "@/lib/data/dev-storefront";
import { getStaticModelsBySlugs } from "@/lib/data/brand-models-catalog";
import { normalizePartNumber } from "@/lib/utils";

/**
 * Domain-specific outdoor power equipment synonyms so real customer phrasing
 * ("zt", "carb", "hydro", "tranny", "mandrel", "pull cord") always finds the right item.
 */
const DOMAIN_SYNONYMS: Record<string, string[]> = {
  zt: ["zero", "zero-turn", "ztr"],
  ztr: ["zero", "zero-turn", "zt"],
  carb: ["carburetor", "carburettor"],
  carburetor: ["carb"],
  hydro: ["hydrostatic", "hydraulic", "hydro-gear"],
  hydrostatic: ["hydro", "transaxle"],
  tranny: ["transmission", "transaxle"],
  transmission: ["transaxle", "hydrostatic"],
  transaxle: ["transmission", "hydrostatic"],
  mandrel: ["spindle", "quill"],
  spindle: ["mandrel", "quill"],
  quill: ["spindle", "mandrel"],
  pto: ["clutch"],
  recoil: ["pull", "rewind", "starter"],
  bagger: ["catcher", "bag"],
  mulch: ["mulching"],
  mulching: ["mulch"],
  blade: ["blades"],
  blades: ["blade"],
  belt: ["belts", "v-belt", "kevlar"],
  belts: ["belt"],
  tire: ["tires", "wheel", "wheels"],
  tires: ["tire", "wheel"],
  wheel: ["wheels", "caster", "tire"],
  wheels: ["wheel", "caster"],
  filter: ["filters", "tune-up"],
  filters: ["filter"],
  battery: ["batteries", "12v"],
  mower: ["mowers", "tractor"],
  mowers: ["mower"],
  engine: ["engines", "motor"],
  engines: ["engine"],
  gasket: ["gaskets", "seal"],
  bearing: ["bearings"],
  bushing: ["bushings"],
  pulley: ["pulleys", "idler"],
  solenoid: ["relay", "starter"],
  spark: ["sparkplug", "plug"],
  deere: ["john"],
  briggs: ["stratton", "vanguard"],
  stratton: ["briggs"],
};

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "for",
  "of",
  "to",
  "in",
  "on",
  "with",
  "and",
  "or",
  "my",
  "by",
]);

function tokenize(str: string): string[] {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
}

/**
 * Fast 1-edit Damerau-Levenshtein check (handles transposed letters, 1 typo, 1 missing/extra char)
 * for words >= 5 characters so "carburator" matches "carburetor" and "kawasaky" matches "kawasaki".
 */
function isWithinOneEdit(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5) return false;
  if (Math.abs(a.length - b.length) > 1) return false;

  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
      continue;
    }
    edits += 1;
    if (edits > 1) return false;

    // Transposition (e.g., "spindel" vs "spindle")
    if (
      i + 1 < a.length &&
      j + 1 < b.length &&
      a[i] === b[j + 1] &&
      a[i + 1] === b[j]
    ) {
      i += 2;
      j += 2;
      continue;
    }

    if (a.length > b.length) {
      i += 1;
    } else if (b.length > a.length) {
      j += 1;
    } else {
      i += 1;
      j += 1;
    }
  }

  if (i < a.length || j < b.length) {
    edits += 1;
  }
  return edits <= 1;
}

function tokenMatchesWordList(queryToken: string, words: string[]): "exact" | "prefix" | "synonym" | "fuzzy" | null {
  for (const w of words) {
    if (w === queryToken) return "exact";
  }
  if (queryToken.length >= 3) {
    for (const w of words) {
      if (w.startsWith(queryToken)) return "prefix";
    }
  }
  const syns = DOMAIN_SYNONYMS[queryToken];
  if (syns) {
    for (const syn of syns) {
      const synTokens = tokenize(syn);
      if (synTokens.every((st) => words.some((w) => w === st || (st.length >= 4 && w.startsWith(st))))) {
        return "synonym";
      }
    }
  }
  if (queryToken.length >= 5) {
    for (const w of words) {
      if (isWithinOneEdit(queryToken, w)) return "fuzzy";
    }
  }
  return null;
}

const PART_NAME_BY_SLUG = new Map(ALL_PART_TYPES.map((p) => [p.slug, p.name]));
const SYSTEM_NAME_BY_ID = new Map(MOWER_PART_SYSTEMS.map((s) => [s.id, s.name]));

export interface ScoredProductResult {
  product: StorefrontProduct;
  score: number;
}

/**
 * Weighted, multi-word, synonym-aware, typo-tolerant e-commerce search engine.
 * Prioritizes:
 *   1. Exact OEM MPN / SKU / Cross-Reference MPN
 *   2. Explicit Part Type / Model Number
 *   3. Multi-word Title & Brand match (in any word order)
 *   4. Category & System match
 * Intentionally ignores raw prose descriptions and negative/zero specs so
 * "Fuel Tank Capacity: 1.2 gal" on a generator NEVER hijacks a "fuel tank" search.
 */
export function scoreProductForQuery(
  product: StorefrontProduct,
  rawQuery: string
): number {
  const trimmed = rawQuery.trim();
  if (!trimmed) return 1;

  const qLower = trimmed.toLowerCase();
  const normQ = normalizePartNumber(trimmed);
  const queryTokens = tokenize(trimmed).filter((t) => !STOP_WORDS.has(t));
  const effectiveTokens = queryTokens.length > 0 ? queryTokens : tokenize(trimmed);
  if (effectiveTokens.length === 0) return 0;

  let score = 0;

  // 1. Exact or prefix OEM MPN / SKU / Cross-Reference MPN match
  if (normQ.length >= 3) {
    const mpnNorm = normalizePartNumber(product.mpn);
    const skuNorm = normalizePartNumber(product.sku);
    const xrefs = product.crossReferenceMpns.map((x) => normalizePartNumber(x));

    if (mpnNorm === normQ || skuNorm === normQ || xrefs.includes(normQ)) {
      score += 1200;
    } else if (
      mpnNorm.startsWith(normQ) ||
      skuNorm.startsWith(normQ) ||
      xrefs.some((x) => x.startsWith(normQ))
    ) {
      score += 750;
    } else if (
      normQ.length >= 4 &&
      (mpnNorm.includes(normQ) ||
        skuNorm.includes(normQ) ||
        xrefs.some((x) => x.includes(normQ)))
    ) {
      score += 500;
    }
  }

  // Build structured high-signal word banks (NO raw descriptions or junk specs!)
  const titleWords = tokenize(product.name);
  const brandWords = tokenize(product.brandName);
  const categoryWords = tokenize(
    `${product.categoryName} ${product.categorySlug} ${product.subcategorySlug ?? ""} ${product.partGroup ?? ""}`
  );
  const partTaxText = [
    product.partType ? PART_NAME_BY_SLUG.get(product.partType) ?? "" : "",
    product.partSystem ? SYSTEM_NAME_BY_ID.get(product.partSystem as never) ?? "" : "",
  ].join(" ");
  const taxonomyWords = tokenize(partTaxText);
  const modelWords = tokenize(product.compatibleModelSlugs.join(" "));

  // Include ONLY high-signal positive spec values (Deck Size, Engine, Horsepower, Fuel Type, Shaft)
  const highSignalSpecWords: string[] = [];
  for (const [k, v] of Object.entries(product.specifications ?? {})) {
    const kLow = k.toLowerCase();
    const vLow = String(v ?? "").toLowerCase().trim();
    if (!vLow || vLow === "no" || vLow === "none" || vLow === "n/a") continue;
    if (
      kLow.includes("deck") ||
      kLow.includes("cutting width") ||
      kLow.includes("horsepower") ||
      kLow.includes("engine") ||
      kLow.includes("shaft") ||
      kLow.includes("model") ||
      kLow.includes("series")
    ) {
      highSignalSpecWords.push(...tokenize(vLow));
    }
  }

  const combinedTitleAndBrand = [...titleWords, ...brandWords];
  const combinedAll = [
    ...combinedTitleAndBrand,
    ...taxonomyWords,
    ...categoryWords,
    ...modelWords,
    ...highSignalSpecWords,
  ];

  // Exact contiguous phrase match in product title (huge boost!)
  const titleNorm = titleWords.join(" ");
  const qPhrase = effectiveTokens.join(" ");
  if (qPhrase.length >= 3 && ` ${titleNorm} `.includes(` ${qPhrase} `)) {
    score += 320;
  } else if (
    product.brandName.toLowerCase() === qLower ||
    product.brandSlug === qLower
  ) {
    score += 280;
  }

  // Exact match on explicit saved part_type name
  if (partTaxText && partTaxText.toLowerCase().includes(qLower)) {
    score += 420;
  }

  // Multi-word token matching: EVERY meaningful token must match somewhere in structured fields
  let matchedCount = 0;
  let titleHits = 0;
  let fuzzyPenalty = 0;

  for (const tok of effectiveTokens) {
    const titleHit = tokenMatchesWordList(tok, combinedTitleAndBrand);
    if (titleHit) {
      matchedCount += 1;
      titleHits += 1;
      if (titleHit === "exact") score += 110;
      else if (titleHit === "prefix") score += 85;
      else if (titleHit === "synonym") score += 75;
      else {
        score += 55;
        fuzzyPenalty += 15;
      }
      continue;
    }

    const taxHit = tokenMatchesWordList(tok, taxonomyWords);
    if (taxHit) {
      matchedCount += 1;
      score += taxHit === "exact" ? 95 : 65;
      continue;
    }

    const modelHit = tokenMatchesWordList(tok, modelWords);
    if (modelHit) {
      matchedCount += 1;
      score += modelHit === "exact" ? 80 : 55;
      continue;
    }

    const otherHit = tokenMatchesWordList(tok, combinedAll);
    if (otherHit) {
      matchedCount += 1;
      score += otherHit === "exact" ? 50 : 35;
    }
  }

  // Require ALL tokens to match (unless we already had an exact MPN/SKU match)
  if (score < 500 && matchedCount < effectiveTokens.length) {
    return 0;
  }

  // Bonus when ALL query tokens appear directly in Title + Brand
  if (titleHits === effectiveTokens.length) {
    score += 140;
  }

  // Small tie-breakers: in-stock and featured items slightly preferred when relevance is tied
  if (product.stockQty > 0) score += 12;
  if (product.isFeatured) score += 6;

  return Math.max(0, score - fuzzyPenalty);
}

export function searchRankedProducts(
  products: StorefrontProduct[],
  query: string,
  limit?: number
): StorefrontProduct[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return limit ? products.slice(0, limit) : products;
  }

  const scored: ScoredProductResult[] = [];
  for (const product of products) {
    const score = scoreProductForQuery(product, trimmed);
    if (score > 0) {
      scored.push({ product, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const ordered = scored.map((s) => s.product);
  return limit ? ordered.slice(0, limit) : ordered;
}

export interface AutocompletePartSuggestion {
  slug: string;
  name: string;
  systemName: string;
  count: number;
  href: string;
}

export interface AutocompleteModelSuggestion {
  slug: string;
  brandSlug: string;
  brandName: string;
  modelNumber: string;
  seriesName: string;
  count: number;
  href: string;
}

export interface AutocompleteProductSuggestion {
  id: string;
  slug: string;
  name: string;
  brandName: string;
  mpn: string;
  priceCents: number;
  salePriceCents: number | null;
  imageUrl: string;
  stockQty: number;
  condition: string;
  departmentLabel: string;
}

export interface SearchAutocompletePayload {
  query: string;
  totalMatches: number;
  parts: AutocompletePartSuggestion[];
  models: AutocompleteModelSuggestion[];
  products: AutocompleteProductSuggestion[];
}

function getProductDeptShortLabel(p: StorefrontProduct): string {
  if (p.categorySlug === "replacement-engines" || p.categoryHint === "engine") {
    return "Engine";
  }
  if (p.categoryHint === "mower") {
    return p.condition === "new" ? "New Mower" : "Used Mower";
  }
  return p.condition === "new" ? "New Part" : "Used Part";
}

export function buildSearchAutocomplete(
  allProducts: StorefrontProduct[],
  rawQuery: string
): SearchAutocompletePayload {
  const query = rawQuery.trim();
  if (query.length < 2) {
    return {
      query,
      totalMatches: 0,
      parts: [],
      models: [],
      products: [],
    };
  }

  const qLower = query.toLowerCase();
  const qTokens = tokenize(query);

  // 1. Ranked matching products
  const ranked = searchRankedProducts(allProducts, query);
  const topProducts: AutocompleteProductSuggestion[] = ranked
    .slice(0, 6)
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      brandName: p.brandName,
      mpn: p.mpn,
      priceCents: p.priceCents,
      salePriceCents: p.salePriceCents ?? null,
      imageUrl: p.imageUrl,
      stockQty: p.stockQty,
      condition: p.condition,
      departmentLabel: getProductDeptShortLabel(p),
    }));

  // 2. Matching part types from our 311-part taxonomy
  const partsOnlyPool = allProducts.filter((p) => p.categoryHint !== "mower");
  const matchedParts: AutocompletePartSuggestion[] = [];
  for (const sys of MOWER_PART_SYSTEMS) {
    for (const part of sys.parts) {
      const partWords = tokenize(`${part.name} ${(part.aliases ?? []).join(" ")}`);
      const hit =
        part.name.toLowerCase().includes(qLower) ||
        (qTokens.length > 0 &&
          qTokens.every((t) => tokenMatchesWordList(t, partWords) !== null));
      if (!hit) continue;

      const count = partsOnlyPool.filter((p) =>
        productMatchesPartType(p, part)
      ).length;

      matchedParts.push({
        slug: part.slug,
        name: part.name,
        systemName: sys.name,
        count,
        href: `/shop?q=${encodeURIComponent(part.name)}&category=mower-engine-parts`,
      });
    }
  }
  matchedParts.sort((a, b) => {
    if ((b.count > 0) !== (a.count > 0)) return b.count > 0 ? 1 : -1;
    if (b.count !== a.count) return b.count - a.count;
    return a.name.length - b.name.length;
  });

  // 3. Matching live equipment models (models that have actual products in catalog)
  const modelCountMap = new Map<string, { count: number; hasMower: boolean }>();
  for (const p of allProducts) {
    for (const mSlug of p.compatibleModelSlugs) {
      const prev = modelCountMap.get(mSlug) ?? { count: 0, hasMower: false };
      prev.count += 1;
      if (p.categoryHint === "mower") prev.hasMower = true;
      modelCountMap.set(mSlug, prev);
    }
  }

  const stockedModelSlugs = Array.from(modelCountMap.keys());
  const staticModels = getStaticModelsBySlugs(stockedModelSlugs);
  const matchedModels: AutocompleteModelSuggestion[] = [];
  for (const m of staticModels) {
    const mWords = tokenize(`${m.brandSlug} ${m.modelNumber} ${m.seriesName}`);
    const hit =
      m.modelNumber.toLowerCase().includes(qLower) ||
      `${m.brandSlug} ${m.modelNumber}`.toLowerCase().includes(qLower) ||
      (qTokens.length > 0 &&
        qTokens.every((t) => tokenMatchesWordList(t, mWords) !== null));
    if (!hit) continue;

    const stats = modelCountMap.get(m.slug);
    const brandName = m.brandSlug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
    const basePath = stats?.hasMower ? "/new-mowers" : "/new-parts";
    matchedModels.push({
      slug: m.slug,
      brandSlug: m.brandSlug,
      brandName,
      modelNumber: m.modelNumber,
      seriesName: m.seriesName,
      count: stats?.count ?? 0,
      href: `${basePath}/${m.brandSlug}/${m.slug}`,
    });
  }
  matchedModels.sort((a, b) => b.count - a.count);

  return {
    query,
    totalMatches: ranked.length,
    parts: matchedParts.slice(0, 4),
    models: matchedModels.slice(0, 4),
    products: topProducts,
  };
}
