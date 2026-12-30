import "server-only";

const DEFAULT_MODEL_CANDIDATES = [
  process.env.GEMINI_MODEL?.trim(),
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
].filter((m): m is string => Boolean(m));

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

async function callGeminiJson<T>(prompt: string): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add your free Google AI Studio key in Hostinger / .env.local to use AI SEO Enhance."
    );
  }

  let lastError = "Gemini API request failed.";

  for (const model of DEFAULT_MODEL_CANDIDATES) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30_000);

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
            temperature: 0.25,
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
        // If model deprecated/404, try next candidate; otherwise surface immediately on 401/403/429
        if (res.status === 404) continue;
        if (res.status === 429) {
          throw new Error(
            "Gemini free-tier rate limit reached for a moment. Wait 15–30 seconds and click AI Enhance again."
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
        continue;
      }

      const cleaned = textPart
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      return JSON.parse(cleaned) as T;
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        lastError = "AI request timed out after 30 seconds.";
        continue;
      }
      if (
        err instanceof Error &&
        (err.message.includes("rate limit") || err.message.includes("API key"))
      ) {
        throw err;
      }
      lastError = err instanceof Error ? err.message : lastError;
    } finally {
      clearTimeout(timer);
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

  const raw = await callGeminiJson<Partial<AiEnhancedProductOutput>>(prompt);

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

  const raw = await callGeminiJson<Partial<AiEnhancedJunkyardOutput>>(prompt);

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
  modelHints: string[];
}

/**
 * Ultra-fast single-call Gemini batch classifier used automatically during URL
 * Import preview and Smart Paste so mowers, engines, and OEM parts are NEVER
 * misclassified (e.g. a complete walk-behind or front-mount mower with a Honda
 * or Kawasaki engine stays in New Mowers, not Engines or Parts).
 * Fails silently (returns empty map) if GEMINI_API_KEY is missing or rate-limited.
 */
export async function classifyProductsBatchWithGemini(input: {
  items: Array<{
    index: number;
    name: string;
    priceDollars: number;
    brandDetected: string | null;
    shortDescription: string;
    sku?: string;
    mpn?: string;
  }>;
  brands: Array<{ slug: string; name: string }>;
  categories: Array<{ slug: string; name: string }>;
}): Promise<Map<number, AiProductClassification>> {
  const out = new Map<number, AiProductClassification>();
  if (!isGeminiConfigured() || input.items.length === 0) return out;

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

  const prompt = `You are the catalog classification engine for TurfCraft Power Equipment (lawn mowers, small engines, and OEM replacement parts).
Classify each product accurately into its exact department, categorySlug, condition, shippingClass, brandSlug, and modelHints.

STRICT RULES:
1. A COMPLETE LAWN MOWER (zero-turn, stand-on, front-mount, riding lawn tractor, walk-behind, push, battery/electric mower, slope mower) is ALWAYS "new-mowers" (or "used-mowers" if used/pre-owned/refurbished), with shippingClass "freight_ltl".
   - NEVER classify a complete mower as "engines" or "new-parts" just because its title mentions its engine (e.g. "Honda GXV390", "Kawasaki FX801V", "Vanguard Big Block"), or mentions "rear-wheel drive", "battery & charger included", "dual-blade", or "suspension".
   - Use the MOWER brandSlug (e.g. "ferris", "exmark", "toro", "john-deere"), NOT the engine brandSlug!
   - Category slugs for mowers:
     * "zero-turn-mowers": Zero-turn & stand-on zero-turn mowers (ISX 2200, IS 700Z, 300S, SRS Z3X, Lazer Z, TimeCutter, etc.)
     * "walk-behind-mowers": Walk-behind, push, & commercial walk-behind mowers (FW15, FW45, TimeMaster, TurfMaster, etc.)
     * "riding-mowers": Riding lawn tractors & garden tractors (X350, XT1, TS 142, etc.)
     * "lawn-mowers": Specialty mowers like Front-Mount mowers (ProCut S), remote-control slope mowers (FRC7), robotic mowers
     * "used-equipment": Used/pre-owned complete mowers
2. A STANDALONE ENGINE ("engines", categorySlug "replacement-engines", shippingClass "freight_ltl") is ONLY when the product being sold IS a standalone replacement/crate engine itself (not a mower that happens to have that engine). Use an engine brandSlug ("kawasaki-engines", "kohler-engines", "honda-engines", "briggs-stratton", "vanguard", "kubota-engines", "yanmar", "yamaha-engines", "subaru-robin", "mtd-powermore", "loncin", "tecumseh", "onan", "predator").
3. PARTS & ACCESSORIES ("new-parts" or "used-parts", shippingClass "parcel") are ONLY replacement parts or kits (blades, spindles, belts, pulleys, filters, tune-up kits, clutches, transaxles, carburetors, batteries sold alone, mulch kits, baggers, tires/wheels sold alone).
4. "modelHints": Array of 1–5 short mower model codes this product IS or FITS (e.g. ["FW15"], ["ISX 2200"], ["ProCut S"], ["SRS Z3X"], ["Z930M"]).

AVAILABLE BRAND SLUGS:
${input.brands.map((b) => `${b.slug} (${b.name})`).join(", ")}

AVAILABLE CATEGORY SLUGS:
${input.categories.map((c) => `${c.slug} (${c.name})`).join(", ")}

PRODUCTS TO CLASSIFY:
${JSON.stringify(
  input.items.map((it) => ({
    index: it.index,
    name: it.name,
    priceDollars: it.priceDollars,
    brandDetected: it.brandDetected ?? "",
    sku: it.sku ?? "",
    mpn: it.mpn ?? "",
    summary: it.shortDescription.slice(0, 220),
  }))
)}

Return ONLY valid JSON: { "classifications": [ { "index": 0, "department": "...", "categorySlug": "...", "condition": "new", "shippingClass": "freight_ltl", "brandSlug": "...", "modelHints": ["..."] } ] }`;

  try {
    const raw = await callGeminiJson<{
      classifications?: Array<Partial<AiProductClassification>>;
    }>(prompt);

    for (const row of raw.classifications ?? []) {
      if (typeof row.index !== "number") continue;
      if (!row.department || !validDepts.has(row.department)) continue;
      const catSlug =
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
          : row.department === "used-mowers" || row.department === "used-parts"
            ? "used"
            : "new";
      const ship: "parcel" | "freight_ltl" =
        row.shippingClass === "freight_ltl" ||
        row.department === "new-mowers" ||
        row.department === "used-mowers" ||
        row.department === "engines"
          ? "freight_ltl"
          : "parcel";

      out.set(row.index, {
        index: row.index,
        department: row.department,
        categorySlug: catSlug,
        condition: cond,
        shippingClass: ship,
        brandSlug,
        modelHints: Array.isArray(row.modelHints)
          ? row.modelHints
              .map((m) => String(m).trim())
              .filter((m) => m.length >= 2 && m.length <= 60)
              .slice(0, 10)
          : [],
      });
    }
  } catch {
    // Graceful fallback to deterministic rules if Gemini is temporarily unavailable
  }

  return out;
}

