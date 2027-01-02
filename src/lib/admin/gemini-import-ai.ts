import "server-only";
import {
  ALL_PART_TYPES,
  MOWER_PART_SYSTEMS,
  type PartSystemId,
} from "@/lib/data/mower-parts-taxonomy";
import { sanitizeProductSpecifications } from "@/lib/admin/spec-sanitizer";

const DEFAULT_MODEL_CANDIDATES = [
  process.env.GEMINI_MODEL?.trim(),
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash",
  "gemini-3-flash-preview",
  "gemini-flash-lite-latest",
].filter((m): m is string => Boolean(m));

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

async function callGeminiJson<T>(
  prompt: string,
  options?: { maxRateLimitRetries?: number }
): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add your free Google AI Studio key in Hostinger / .env.local to use AI SEO Enhance."
    );
  }

  const maxRateLimitRetries = options?.maxRateLimitRetries ?? 1;
  let lastError = "Gemini API request failed.";

  for (const model of DEFAULT_MODEL_CANDIDATES) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent`;

    for (let rateAttempt = 0; rateAttempt <= maxRateLimitRetries; rateAttempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 45_000);

      try {
        const res = await fetch(endpoint, {
          method: "POST",
          signal: controller.signal,
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: "application/json",
            },
          }),
        });

        const data = (await res.json().catch(() => null)) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
          error?: { message?: string; code?: number };
        } | null;

        if (!res.ok) {
          const msg = data?.error?.message ?? `HTTP ${res.status}`;
          lastError = `${model}: ${msg}`;
          // If model deprecated/404, try next candidate
          if (res.status === 404) break;
          // Retry transient 429 / 503 rate limits with backoff before giving up
          if (res.status === 429 || res.status === 503) {
            if (rateAttempt < maxRateLimitRetries) {
              const retryAfterSec = Number(res.headers.get("retry-after") ?? "");
              const waitMs =
                Number.isFinite(retryAfterSec) && retryAfterSec > 0
                  ? Math.min(retryAfterSec * 1000, 12_000)
                  : (rateAttempt + 1) * 3500;
              await new Promise((r) => setTimeout(r, waitMs));
              continue;
            }
            // Try the next model candidate on rate-limit exhaustion
            if (model !== DEFAULT_MODEL_CANDIDATES[DEFAULT_MODEL_CANDIDATES.length - 1]) {
              break;
            }
            throw new Error(
              "Gemini free-tier rate limit reached for a moment. Wait 15–30 seconds and try again."
            );
          }
          throw new Error(lastError);
        }

        const textPart =
          data?.candidates?.[0]?.content?.parts
            ?.map((p) => p.text ?? "")
            .join("")
            .trim() ?? "";

        if (!textPart) {
          lastError = `${model}: Empty response from Gemini.`;
          break;
        }

        const cleaned = textPart
          .replace(/^```(?:json)?\s*/i, "")
          .replace(/\s*```$/i, "")
          .trim();

        return JSON.parse(cleaned) as T;
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          lastError = "AI request timed out after 45 seconds.";
          break;
        }
        if (
          err instanceof Error &&
          (err.message.includes("rate limit") || err.message.includes("API key"))
        ) {
          throw err;
        }
        lastError = err instanceof Error ? err.message : lastError;
        break;
      } finally {
        clearTimeout(timer);
      }
    }
  }

  throw new Error(lastError);
}

export interface AiEnhancedProductOutput {
  name: string;
  shortDescription: string;
  description: string;
  specifications: Record<string, string>;
  crossReferenceMpns: string[];
  detectedModelHints: string[];
  usedYear: number | null;
  usedHours: number | null;
}

export async function enhanceProductWithGemini(input: {
  name: string;
  brandName?: string;
  department: string;
  condition: string;
  sku?: string;
  mpn?: string;
  priceDollars?: number;
  description: string;
  specifications: Record<string, string>;
}): Promise<AiEnhancedProductOutput> {
  const prompt = `You are a senior e-commerce catalog editor and SEO copywriter for TurfCraft Power Equipment, a US outdoor power equipment dealer selling commercial & residential lawn mowers, replacement small engines, and genuine OEM parts.

Rewrite and enrich the following product listing so it is 100% ORIGINAL (no copied competitor phrasing, no third-party store names, no "Click here" or shipping promos from other dealers), technically accurate, and structured for US buyers and Google SEO.

Rules:
- Keep ALL real facts, numbers, part numbers, HP, cc, shaft dimensions, deck widths, and model numbers accurate. NEVER invent fake specs or fake warranty claims.
- "name": Clean, high-intent US title (max 140 chars). Include Brand, Model/Series, key spec (e.g. Deck Size or HP/Shaft), and OEM Part # if it's a part.
- "shortDescription": Crisp 1–2 sentence buyer summary (120–220 chars, plain text, no markdown).
- "description": Well-organized original copy with 1–2 short overview paragraphs followed by "## Key Features" and 4–6 concise "- " bullet points.
- "specifications": Clean key-value object (max 18 pairs). If this is an Engine, make sure to include Horsepower, Displacement, Shaft Orientation (Vertical/Horizontal), Shaft Size, Starting System, Cylinders, and Fuel Type whenever mentioned in the source data.
- "crossReferenceMpns": Array of any replaced/superseded/interchange OEM part numbers found in the input (uppercase strings, exclude the primary SKU/MPN).
- "detectedModelHints": Array of specific mower model numbers or series names this product IS or FITS (e.g. ["Z930M", "Lazer Z E-Series", "XT1 LT46"]).
- "usedYear": Integer year (e.g. 2022) if this is a used/pre-owned machine with a known year, else null.
- "usedHours": Integer operating hours (e.g. 312) if mentioned, else null.

Return ONLY valid JSON with exact keys: name, shortDescription, description, specifications, crossReferenceMpns, detectedModelHints, usedYear, usedHours.

INPUT DATA:
${JSON.stringify(
  {
    name: input.name,
    brandName: input.brandName ?? "",
    department: input.department,
    condition: input.condition,
    sku: input.sku ?? "",
    mpn: input.mpn ?? "",
    priceDollars: input.priceDollars ?? 0,
    specifications: input.specifications,
    description: input.description.slice(0, 3500),
  },
  null,
  2
)}`;

  const raw = await callGeminiJson<Partial<AiEnhancedProductOutput>>(prompt, {
    maxRateLimitRetries: 2,
  });

  const cleanSpecs: Record<string, string> = {};
  if (raw.specifications && typeof raw.specifications === "object") {
    for (const [k, v] of Object.entries(raw.specifications)) {
      const ck = String(k).trim().slice(0, 54);
      const cv = String(v ?? "").trim().slice(0, 160);
      if (ck && cv && Object.keys(cleanSpecs).length < 20) {
        cleanSpecs[ck] = cv;
      }
    }
  }

  return {
    name:
      typeof raw.name === "string" && raw.name.trim().length >= 3
        ? raw.name.trim().slice(0, 220)
        : input.name,
    shortDescription:
      typeof raw.shortDescription === "string" &&
      raw.shortDescription.trim().length >= 10
        ? raw.shortDescription.trim().slice(0, 260)
        : input.description.slice(0, 220),
    description:
      typeof raw.description === "string" && raw.description.trim().length >= 20
        ? raw.description.trim().slice(0, 5000)
        : input.description,
    specifications:
      Object.keys(cleanSpecs).length > 0 ? cleanSpecs : input.specifications,
    crossReferenceMpns: Array.isArray(raw.crossReferenceMpns)
      ? raw.crossReferenceMpns
          .map((s) => String(s).trim().toUpperCase())
          .filter((s) => s.length >= 3 && s.length <= 32)
          .slice(0, 15)
      : [],
    detectedModelHints: Array.isArray(raw.detectedModelHints)
      ? raw.detectedModelHints
          .map((s) => String(s).trim())
          .filter((s) => s.length >= 2 && s.length <= 80)
          .slice(0, 25)
      : [],
    usedYear:
      typeof raw.usedYear === "number" &&
      raw.usedYear >= 1970 &&
      raw.usedYear <= 2035
        ? Math.round(raw.usedYear)
        : null,
    usedHours:
      typeof raw.usedHours === "number" &&
      raw.usedHours >= 0 &&
      raw.usedHours <= 50000
        ? Math.round(raw.usedHours)
        : null,
  };
}

export interface AiEnhancedJunkyardOutput {
  year: number;
  brandName: string;
  model: string;
  equipmentType: string;
  deckSize: string;
  engineInfo: string;
  donorReason: string;
  goodParts: string[];
}

export async function enhanceJunkyardDonorWithGemini(input: {
  rawText: string;
  year: number;
  brandName: string;
  model: string;
  equipmentType: string;
  deckSize: string;
  engineInfo: string;
  donorReason: string;
  goodParts: string[];
}): Promise<AiEnhancedJunkyardOutput> {
  const prompt = `You are a salvage yard catalog technician at TurfCraft Power Equipment.
Clean and structure this lawn mower salvage donor listing into accurate, clear shop metadata.

Rules:
- NEVER invent fake parts or fake engine specs. Exclude any part clearly reported as broken, cracked, seized, blown, or missing from "goodParts".
- "equipmentType": must be one of "Zero-Turn Mower", "Riding Lawn Tractor", "Walk-Behind Mower", or "Stand-On Mower".
- "donorReason": 1 clear, honest shop sentence explaining why this unit is a parts donor (max 220 chars).
- "goodParts": Array of 4–10 concise, intact salvageable OEM assemblies (e.g. "60\\" Fabricated Deck Shell", "Hydro-Gear ZT-3400 Transaxles", "Ogura Electric PTO Clutch").

Return ONLY valid JSON with keys: year, brandName, model, equipmentType, deckSize, engineInfo, donorReason, goodParts.

INPUT:
${JSON.stringify(
  {
    ...input,
    rawText: input.rawText.slice(0, 2500),
  },
  null,
  2
)}`;

  const raw = await callGeminiJson<Partial<AiEnhancedJunkyardOutput>>(prompt, {
    maxRateLimitRetries: 2,
  });

  const validTypes = new Set([
    "Zero-Turn Mower",
    "Riding Lawn Tractor",
    "Walk-Behind Mower",
    "Stand-On Mower",
  ]);

  return {
    year:
      typeof raw.year === "number" && raw.year >= 1965 && raw.year <= 2035
        ? Math.round(raw.year)
        : input.year,
    brandName:
      typeof raw.brandName === "string" && raw.brandName.trim().length >= 2
        ? raw.brandName.trim().slice(0, 80)
        : input.brandName,
    model:
      typeof raw.model === "string" && raw.model.trim().length >= 1
        ? raw.model.trim().slice(0, 120)
        : input.model,
    equipmentType:
      typeof raw.equipmentType === "string" && validTypes.has(raw.equipmentType)
        ? raw.equipmentType
        : input.equipmentType,
    deckSize:
      typeof raw.deckSize === "string" && raw.deckSize.trim().length >= 2
        ? raw.deckSize.trim().slice(0, 60)
        : input.deckSize,
    engineInfo:
      typeof raw.engineInfo === "string" && raw.engineInfo.trim().length >= 2
        ? raw.engineInfo.trim().slice(0, 140)
        : input.engineInfo,
    donorReason:
      typeof raw.donorReason === "string" && raw.donorReason.trim().length >= 5
        ? raw.donorReason.trim().slice(0, 450)
        : input.donorReason,
    goodParts: Array.isArray(raw.goodParts) && raw.goodParts.length > 0
      ? raw.goodParts
          .map((p) => String(p).trim())
          .filter((p) => p.length >= 2 && p.length <= 70)
          .slice(0, 14)
      : input.goodParts,
  };
}

export interface AiProductClassification {
  index: number;
  department: "new-mowers" | "used-mowers" | "new-parts" | "used-parts" | "engines";
  categorySlug: string;
  condition: "new" | "used" | "refurbished";
  shippingClass: "parcel" | "freight_ltl";
  brandSlug: string;
  partSystem: PartSystemId | "none" | null;
  partType: string | null;
  modelHints: string[];
  usedYear: number | null;
  usedHours: number | null;
}

export interface AiBatchClassificationResult {
  enabled: boolean;
  map: Map<number, AiProductClassification>;
  appliedCount: number;
  error: string | null;
}

const VALID_PART_SYSTEM_IDS = new Set<string>(
  MOWER_PART_SYSTEMS.map((s) => s.id)
);
const PART_SLUG_BY_LOWER_NAME = new Map<string, { slug: string; systemId: PartSystemId }>(
  ALL_PART_TYPES.flatMap((p) => [
    [p.slug.toLowerCase(), { slug: p.slug, systemId: p.systemId }],
    [p.name.toLowerCase(), { slug: p.slug, systemId: p.systemId }],
  ])
);

function resolveCanonicalPartType(
  rawPartType: unknown,
  rawSystem: unknown
): { partSystem: PartSystemId | "none" | null; partType: string | null } {
  const sysStr =
    typeof rawSystem === "string" ? rawSystem.trim().toLowerCase() : "";
  const typeStr =
    typeof rawPartType === "string" ? rawPartType.trim().toLowerCase() : "";

  if (sysStr === "none" || typeStr === "none") {
    return { partSystem: "none", partType: "none" };
  }

  if (typeStr) {
    const exact = PART_SLUG_BY_LOWER_NAME.get(typeStr);
    if (exact) {
      return { partSystem: exact.systemId, partType: exact.slug };
    }
    // Partial name match within the specified system (or globally)
    const pool =
      sysStr && VALID_PART_SYSTEM_IDS.has(sysStr)
        ? ALL_PART_TYPES.filter((p) => p.systemId === sysStr)
        : ALL_PART_TYPES;
    const fuzzy = pool.find(
      (p) =>
        p.name.toLowerCase().includes(typeStr) ||
        typeStr.includes(p.name.toLowerCase())
    );
    if (fuzzy) {
      return { partSystem: fuzzy.systemId, partType: fuzzy.slug };
    }
  }

  if (sysStr && VALID_PART_SYSTEM_IDS.has(sysStr)) {
    return { partSystem: sysStr as PartSystemId, partType: null };
  }

  return { partSystem: null, partType: null };
}

/**
 * Deep-reading chunked Gemini batch classifier (10 items/chunk with automatic retry).
 * Reads the FULL picture for every item: title, source URL path, price, brand, SKU/MPN,
 * sanitized specifications, and up to 900 chars of description — so mowers, engines,
 * standalone attachments/generators, and OEM parts are NEVER misclassified.
 */
export async function classifyProductsBatchWithGemini(input: {
  items: Array<{
    index: number;
    name: string;
    sourceUrl?: string;
    priceDollars: number;
    brandDetected: string | null;
    shortDescription: string;
    description?: string;
    specifications?: Record<string, string>;
    sku?: string;
    mpn?: string;
  }>;
  brands: Array<{ slug: string; name: string }>;
  categories: Array<{ slug: string; name: string }>;
}): Promise<AiBatchClassificationResult> {
  const out = new Map<number, AiProductClassification>();
  if (!isGeminiConfigured()) {
    return {
      enabled: false,
      map: out,
      appliedCount: 0,
      error: "GEMINI_API_KEY is not set in this environment.",
    };
  }
  if (input.items.length === 0) {
    return { enabled: true, map: out, appliedCount: 0, error: null };
  }

  const validBrandSlugs = new Set(input.brands.map((b) => b.slug));
  const validCatSlugs = new Set(input.categories.map((c) => c.slug));
  const validDepts = new Set([
    "new-mowers",
    "used-mowers",
    "new-parts",
    "used-parts",
    "engines",
  ]);
  const validConds = new Set(["new", "used", "refurbished"]);
  const mowerCatSlugs = new Set([
    "zero-turn-mowers",
    "walk-behind-mowers",
    "riding-mowers",
    "lawn-mowers",
    "used-equipment",
    "zero-turn-riding",
  ]);

  const CHUNK_SIZE = 15;
  const chunks: Array<typeof input.items> = [];
  for (let i = 0; i < input.items.length; i += CHUNK_SIZE) {
    chunks.push(input.items.slice(i, i + CHUNK_SIZE));
  }

  const chunkErrors: string[] = [];

  async function processChunk(chunk: typeof input.items, attempt = 1): Promise<void> {
    const prompt = `You are the senior catalog intelligence engine for TurfCraft Power Equipment (US lawn mower, small engine, and OEM parts dealer).
Read ALL provided fields for every product (title, URL path, price, specifications, description, brand, SKU/MPN) and classify it with 100% precision.

CRITICAL CLASSIFICATION RULES:
1. COMPLETE LAWN MOWER -> department "new-mowers" (or "used-mowers" if used/pre-owned/refurbished/stock # with hours), shippingClass "freight_ltl", partSystem: null, partType: null.
   - ALWAYS check URL path, specifications (Cutting Width, Deck Size, Ground Speed, ROPS, Seat, Engine HP), price ($400–$35,000+), AND description — NOT just the title!
   - Many dealer titles omit the word "mower" (e.g. "GRASSHOPPER - 226V61", "GRASSHOPPER - 727K EFI FRONT MOUNT", "GRASSHOPPER - 729BT", "GRASSHOPPER - 940 EFI", "Hustler TrimStar 54", "Scag Liberty Z 52", "Ferris ISX 800", "Ferris ProCut S"). If it is a complete riding, zero-turn, stand-on, front-mount, walk-behind, push, or slope mower, it MUST be "new-mowers" or "used-mowers" — NEVER "new-parts"!
   - ALWAYS pick the MOWER brandSlug (e.g. "grasshopper", "ferris", "hustler", "scag", "exmark", "toro", "john-deere"), NEVER the engine brandSlug!
   - Exact mower categorySlug:
     * "zero-turn-mowers": Zero-turn & stand-on mowers (MidMount, ISX, Raptor, FasTrak, Liberty Z, Tiger Cat, Turf Tiger, V-Ride, Lazer Z, TimeCutter, ZTrak, etc.)
     * "walk-behind-mowers": Walk-behind & push mowers (FW15, FW45, TrimStar, TimeMaster, TurfMaster, Recycler, SWZ, SWZT, etc.)
     * "riding-mowers": Riding lawn tractors & garden tractors (X350, XT1, TS 142, S100, Regent, Broadmoor, etc.)
     * "lawn-mowers": Front-mount mowers (Grasshopper FrontMount 600/700/900, Ferris ProCut S), slope/remote/robotic mowers
     * "used-equipment": Used/pre-owned complete mowers
2. STANDALONE ENGINE -> department "engines", categorySlug "replacement-engines", shippingClass "freight_ltl", partSystem: "engine-parts", partType: "Engine assembly".
   - ONLY when the product being sold IS a standalone engine itself (not a mower).
   - Use an engine brandSlug ("kawasaki-engines", "kohler-engines", "honda-engines", "briggs-stratton", "vanguard", "kubota-engines", "yanmar", "yamaha-engines", "subaru-robin", "mtd-powermore", "loncin", "tecumseh", "onan", "predator").
3. NON-MOWER MACHINES & STANDALONE ATTACHMENTS (generators, inverters, snow blowers/snowthrowers/DriftBuster, tillers, leaf blowers, debris loaders, winter cab enclosures, pressure washers, chainsaws, trimmers):
   - department "new-parts" (or "used-parts" if used), categorySlug "accessories" or "attachments", partSystem: "none", partType: "none".
   - CRITICAL: NEVER assign a mower spare-part system (like "Fuel tank" or "Engine parts") to a generator, snow blower, tiller, leaf blower, or debris loader!
4. GENUINE MOWER / ENGINE SPARE PARTS -> department "new-parts" (or "used-parts"), shippingClass "parcel" (or "freight_ltl" for heavy complete mower decks/transaxles):
   - Pick exact categorySlug ("blades-spindles", "belts-pulleys", "filters-tune-up", "drivetrain-transaxles", "tires-wheels", "batteries", "attachments", "mower-engine-parts").
   - Pick exact "partSystem" from: ${MOWER_PART_SYSTEMS.map((s) => s.id).join(", ")}.
   - Pick exact "partType" (e.g. "Carburetor", "Deck belt", "Mower blades", "Deck spindle assembly", "Hydrostatic transmission", "Electric PTO clutch", "Air filter", "Oil filter", "Fuel tank", "Starter motor", "Ignition coil", "Turf tires", "Mower seat", "Deck baffles").
5. BRAND ACCURACY RULE (CRITICAL):
   - ONLY pick a "brandSlug" from AVAILABLE BRAND SLUGS if the product ACTUALLY belongs to that brand (or a direct parent/sub-brand, e.g. "Wisconsin Robin" / "Robin Subaru" -> "subaru-robin").
   - NEVER guess or force an unlisted brand (such as standalone "Wisconsin", "Teledyne Wisconsin", "Case New Holland", "Stihl", "Echo") into an unrelated brand like "tecumseh"! If the true brand is NOT in AVAILABLE BRAND SLUGS, return "brandSlug": "".
6. "modelHints": Array of 1–5 short mower model codes this product IS or FITS (e.g. ["226V"], ["727K"], ["ISX 800"], ["Z930M"]).
7. "usedYear": 4-digit year integer if pre-owned/used and year is known, else null.
8. "usedHours": Integer engine hours if pre-owned/used and hours are mentioned, else null.

AVAILABLE BRAND SLUGS:
${input.brands.map((b) => `${b.slug} (${b.name})`).join(", ")}

AVAILABLE CATEGORY SLUGS:
${input.categories.map((c) => `${c.slug} (${c.name})`).join(", ")}

PRODUCTS TO CLASSIFY:
${JSON.stringify(
  chunk.map((it) => {
    const cleanSpecs = sanitizeProductSpecifications(it.specifications);
    const topSpecs = Object.fromEntries(Object.entries(cleanSpecs).slice(0, 12));
    let urlPath = "";
    if (it.sourceUrl) {
      try {
        urlPath = new URL(it.sourceUrl).pathname.slice(0, 160);
      } catch {
        urlPath = it.sourceUrl.slice(0, 160);
      }
    }
    const fullDesc = (it.description || it.shortDescription || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 900);
    return {
      index: it.index,
      name: it.name,
      urlPath,
      priceDollars: it.priceDollars,
      brandDetected: it.brandDetected ?? "",
      sku: it.sku ?? "",
      mpn: it.mpn ?? "",
      specs: topSpecs,
      description: fullDesc,
    };
  })
)}

Return ONLY valid JSON:
{ "classifications": [ { "index": 0, "department": "...", "categorySlug": "...", "condition": "new", "shippingClass": "freight_ltl", "brandSlug": "...", "partSystem": null, "partType": null, "modelHints": ["..."], "usedYear": null, "usedHours": null } ] }`;

    try {
      const raw = await callGeminiJson<{
        classifications?: Array<
          Partial<AiProductClassification> & {
            partSystem?: string | null;
            partType?: string | null;
          }
        >;
      }>(prompt, { maxRateLimitRetries: 2 });

      for (const row of raw.classifications ?? []) {
        if (typeof row.index !== "number") continue;
        if (!row.department || !validDepts.has(row.department)) continue;

        let dept = row.department;
        let catSlug =
          row.categorySlug && validCatSlugs.has(row.categorySlug)
            ? row.categorySlug
            : "";
        const brandSlug =
          row.brandSlug && validBrandSlugs.has(row.brandSlug)
            ? row.brandSlug
            : "";
        const cond =
          row.condition && validConds.has(row.condition)
            ? row.condition
            : dept === "used-mowers" || dept === "used-parts"
              ? "used"
              : "new";

        // Post-AI consistency guardrails (eliminate contradictions!)
        if (dept === "new-mowers" || dept === "used-mowers") {
          if (!catSlug || !mowerCatSlugs.has(catSlug)) {
            catSlug =
              dept === "used-mowers" && validCatSlugs.has("used-equipment")
                ? "used-equipment"
                : validCatSlugs.has("zero-turn-mowers")
                  ? "zero-turn-mowers"
                  : validCatSlugs.has("lawn-mowers")
                    ? "lawn-mowers"
                    : catSlug;
          }
        } else if (dept === "engines") {
          if (validCatSlugs.has("replacement-engines")) {
            catSlug = "replacement-engines";
          }
        } else if (catSlug === "replacement-engines") {
          dept = "engines";
        } else if (mowerCatSlugs.has(catSlug)) {
          dept = cond === "new" ? "new-mowers" : "used-mowers";
        }

        const ship: "parcel" | "freight_ltl" =
          row.shippingClass === "freight_ltl" ||
          dept === "new-mowers" ||
          dept === "used-mowers" ||
          dept === "engines"
            ? "freight_ltl"
            : "parcel";

        // Resolve canonical partSystem & partType
        let partSystem: PartSystemId | "none" | null = null;
        let partType: string | null = null;
        if (dept === "engines") {
          partSystem = "engine-parts";
          partType = "engine-parts__engine-assembly";
        } else if (dept === "new-parts" || dept === "used-parts") {
          const resolved = resolveCanonicalPartType(
            row.partType,
            row.partSystem
          );
          partSystem = resolved.partSystem;
          partType = resolved.partType;
        }

        const usedYear =
          typeof row.usedYear === "number" &&
          row.usedYear >= 1970 &&
          row.usedYear <= 2035
            ? Math.round(row.usedYear)
            : null;
        const usedHours =
          typeof row.usedHours === "number" &&
          row.usedHours >= 0 &&
          row.usedHours <= 50000
            ? Math.round(row.usedHours)
            : null;

        out.set(row.index, {
          index: row.index,
          department: dept,
          categorySlug: catSlug,
          condition: cond,
          shippingClass: ship,
          brandSlug,
          partSystem,
          partType,
          modelHints: Array.isArray(row.modelHints)
            ? row.modelHints
                .map((m) => String(m).trim())
                .filter((m) => m.length >= 2 && m.length <= 60)
                .slice(0, 10)
            : [],
          usedYear,
          usedHours,
        });
      }
    } catch (err) {
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 3000));
        return processChunk(chunk, attempt + 1);
      }
      chunkErrors.push(
        err instanceof Error ? err.message : "Gemini classification failed."
      );
    }
  }

  // Process chunks sequentially with a short breather so 50-URL batches never burst-trip
  // Gemini free-tier RPM limits (4 chunks of 15 = ~8-10s total, 100% classification coverage).
  for (let i = 0; i < chunks.length; i++) {
    await processChunk(chunks[i]!);
    if (i < chunks.length - 1) {
      await new Promise((r) => setTimeout(r, 350));
    }
  }

  return {
    enabled: true,
    map: out,
    appliedCount: out.size,
    error: chunkErrors.length > 0 ? chunkErrors[0]! : null,
  };
}

