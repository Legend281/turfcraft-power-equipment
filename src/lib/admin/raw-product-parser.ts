import "server-only";
import { slugify } from "@/lib/utils";
import {
  applyDepartmentOverride,
  buildCleanShortDescription,
  generateFallbackSku,
  inferCategoryAndShipping,
  matchBrandSlug,
  type CatalogBrandRef,
  type CatalogCategoryRef,
  type ExtractedProductDraft,
  type ImportDepartmentTarget,
} from "@/lib/admin/product-url-extractor";
import type { ProductCondition } from "@/types/database";

const NAV_NOISE_PATTERNS = [
  /^(home|shop|shop all|menu|search|cart|bag|checkout|sign in|log in|login|register|account|my account|wishlist|contact|contact us|about|about us|faq|help|skip to (?:main )?content|back to top)$/i,
  /^(add to cart|buy now|buy it now|add to bag|add to wishlist|compare|share|print|email a friend|in stock|out of stock|sold out|quantity|qty|select option|choose an option|free shipping|ships today)$/i,
  /^(customer reviews?|write a review|be the first to review|no reviews yet|related products?|you may also like|frequently bought together|recently viewed|customers also viewed)$/i,
  /^©\s*\d{4}/i,
  /^home\s*[>/»›]\s*/i,
];

const STOP_SECTION_PATTERNS = [
  /^(related products?|you may also like|frequently bought together|recently viewed|customers also (?:bought|viewed)|customer reviews?|questions & answers|q&a)$/i,
];

const KNOWN_SPEC_KEY_PATTERN =
  /^(engine|engine brand|engine model|engine horsepower|horsepower|hp|displacement|cc|cylinders|fuel|fuel capacity|fuel type|transmission|drive|drive system|hydrostatic|transaxle|ground speed|top speed|forward speed|reverse speed|cutting width|deck|deck size|deck width|deck construction|deck material|cutting height|spindles|blades|number of blades|blade tip speed|pto|pto clutch|front tires|rear tires|drive tires|caster tires|tires|wheels|seat|suspension|frame|weight|dry weight|length|width|height|wheelbase|dimensions|warranty|commercial warranty|residential warranty|battery|voltage|amp hours|run time|charge time|shaft|shaft diameter|shaft length|crankshaft|rotation|starting system|starter|cooling|lubrication|air filter|oil capacity|replaces|oem part|part number|mpn|sku|model|model number|fits|compatibility|material|color|belt width|belt length|outside diameter|inside diameter|bolt pattern|ply rating|mulching|discharge|bagger)$/i;

const SECTION_HEADING_PATTERN =
  /^(overview|description|product description|product details|details|key features|features|features & benefits|highlights|specifications|technical specifications|specs|dimensions|warranty|compatibility|fits models|what'?s included|in the box)$/i;

function isNoiseLine(line: string): boolean {
  const s = line.trim();
  if (!s) return true;
  if (s.length === 1 && !/[0-9]/.test(s)) return true;
  if (/^[\-_=*•·|]+$/.test(s)) return true;
  return NAV_NOISE_PATTERNS.some((re) => re.test(s));
}

function cleanLine(s: string): string {
  return s
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim();
}

function extractPricesFromLines(lines: string[]): {
  priceDollars: number;
  salePriceDollars: number | null;
} {
  // Prioritize the top 25 lines where product pricing lives (avoid picking prices from related products)
  const topScope = lines.slice(0, 28);
  const labeledSale: number[] = [];
  const labeledRegular: number[] = [];
  const genericPrices: number[] = [];

  for (const raw of topScope) {
    const line = raw.trim();
    if (/save\s*\$/i.test(line) || /shipping|delivery|over\s*\$\d+/i.test(line)) {
      continue;
    }

    const matches = [...line.matchAll(/\$\s*([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?|[0-9]+(?:\.[0-9]{2})?)/g)];
    if (matches.length === 0) continue;

    for (const m of matches) {
      const val = Number(m[1]!.replace(/,/g, ""));
      if (!Number.isFinite(val) || val <= 0 || val > 500_000) continue;
      if (/\b(sale|our price|now|special|deal)\b/i.test(line)) {
        labeledSale.push(val);
      } else if (/\b(msrp|list|regular|was|retail|compare)\b/i.test(line)) {
        labeledRegular.push(val);
      } else {
        genericPrices.push(val);
      }
    }
  }

  if (labeledRegular.length > 0 && labeledSale.length > 0) {
    const reg = labeledRegular[0]!;
    const sale = labeledSale[0]!;
    if (sale < reg) return { priceDollars: reg, salePriceDollars: sale };
    return { priceDollars: sale, salePriceDollars: null };
  }

  const allTop = [...labeledRegular, ...labeledSale, ...genericPrices];
  if (allTop.length >= 2) {
    const first = allTop[0]!;
    const second = allTop[1]!;
    const high = Math.max(first, second);
    const low = Math.min(first, second);
    if (high > low && low >= high * 0.45) {
      return { priceDollars: high, salePriceDollars: low };
    }
    return { priceDollars: first, salePriceDollars: null };
  }

  if (allTop.length === 1) {
    return { priceDollars: allTop[0]!, salePriceDollars: null };
  }

  return { priceDollars: 0, salePriceDollars: null };
}

function extractSkuAndMpn(lines: string[], title: string): { sku: string; mpn: string } {
  let sku = "";
  let mpn = "";

  for (const raw of lines.slice(0, 60)) {
    const skuM = raw.match(/\b(?:sku|item\s*#|item\s*number)\s*[:#]?\s*([A-Z0-9][A-Z0-9._-]{2,32})\b/i);
    if (skuM?.[1] && !sku) sku = skuM[1].toUpperCase();

    const mpnM = raw.match(
      /\b(?:mpn|oem\s*(?:part|mpn)|part\s*(?:#|no\.?|number)|model\s*(?:#|no\.?|number)?)\s*[:#]?\s*([A-Z0-9][A-Z0-9._-]{2,32})\b/i
    );
    if (mpnM?.[1] && !mpn && !/^(number|name|year|type|for)$/i.test(mpnM[1])) {
      mpn = mpnM[1].toUpperCase();
    }
  }

  // Also check parenthesized model/part # in title like "Hustler Super Z 60" (943977)"
  if (!sku && !mpn) {
    const paren = title.match(/\(([A-Z0-9][A-Z0-9-]{3,24})\)/i);
    if (paren?.[1] && /\d/.test(paren[1])) {
      sku = paren[1].toUpperCase();
      mpn = paren[1].toUpperCase();
    }
  }

  return { sku: sku || mpn, mpn: mpn || sku };
}

export function parseRawPastedProductText(params: {
  rawText: string;
  imageUrls?: string[];
  brands: CatalogBrandRef[];
  categories: CatalogCategoryRef[];
  departmentTarget: ImportDepartmentTarget;
  defaultCondition: ProductCondition;
  defaultStatus: "draft" | "published";
  priceAdjustPercent: number;
  defaultStock: number;
}): ExtractedProductDraft {
  const normalizedRaw = params.rawText.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const rawLines = normalizedRaw.split("\n");

  // Trim everything after "Related Products" / "Customer Reviews" footer markers
  const activeLines: string[] = [];
  for (const line of rawLines) {
    const trimmed = line.trim();
    if (STOP_SECTION_PATTERNS.some((re) => re.test(trimmed))) {
      break;
    }
    activeLines.push(line);
  }

  const nonEmptyLines = activeLines.map((l) => l.trim()).filter(Boolean);

  // 1. Identify Product Title (first meaningful non-noise, non-price, non-SKU line)
  let title = "";
  let titleLineIndex = -1;
  for (let i = 0; i < Math.min(nonEmptyLines.length, 15); i++) {
    const candidate = cleanLine(nonEmptyLines[i]!);
    if (isNoiseLine(candidate)) continue;
    if (/^\$[\d,.]+/.test(candidate)) continue;
    if (/^(sku|mpn|part\s*#|model\s*#|brand|price|msrp|sale)\s*[:#]/i.test(candidate)) {
      continue;
    }
    if (candidate.length >= 6 && candidate.length <= 180) {
      title = candidate;
      titleLineIndex = i;
      break;
    }
  }

  if (!title) {
    title = cleanLine(nonEmptyLines[0] ?? "Imported Equipment Listing").slice(0, 180);
  }

  // 2. Extract Price & Sale Price
  const { priceDollars: rawPrice, salePriceDollars: rawSale } =
    extractPricesFromLines(nonEmptyLines);
  const adjust = (n: number) =>
    n > 0 && params.priceAdjustPercent !== 0
      ? Number(Math.max(0, n * (1 + params.priceAdjustPercent / 100)).toFixed(2))
      : Number(n.toFixed(2));
  const priceDollars = adjust(rawPrice);
  const salePriceDollars =
    rawSale != null && rawSale < rawPrice ? adjust(rawSale) : null;

  // 3. Extract SKU & MPN
  const { sku: detectedSku, mpn: detectedMpn } = extractSkuAndMpn(
    nonEmptyLines,
    title
  );

  // 4. Separate Technical Specifications & Structured Description blocks
  const specifications: Record<string, string> = {};
  const addSpec = (kRaw: string, vRaw: string) => {
    if (Object.keys(specifications).length >= 18) return;
    const k = cleanLine(kRaw).replace(/:$/, "").trim();
    const v = cleanLine(vRaw).trim();
    if (
      k.length >= 2 &&
      k.length <= 52 &&
      v.length >= 1 &&
      v.length <= 160 &&
      !/^(price|msrp|sale price|our price|add to cart)$/i.test(k) &&
      !specifications[k]
    ) {
      specifications[k] = v;
    }
  };

  const descBlocks: string[] = [];
  let inSpecSection = false;
  let inFeatureSection = false;
  const titleNorm = title.toLowerCase().replace(/[^a-z0-9]/g, "");

  for (let i = 0; i < activeLines.length; i++) {
    const rawLine = activeLines[i]!;
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    // Preserve tab detection before cleaning spaces
    const tabParts = rawLine
      .split("\t")
      .map((s) => cleanLine(s))
      .filter(Boolean);
    if (
      tabParts.length === 2 &&
      tabParts[0]!.length >= 2 &&
      tabParts[0]!.length <= 52 &&
      tabParts[1]!.length <= 160
    ) {
      addSpec(tabParts[0]!, tabParts[1]!);
      continue;
    }

    const cleaned = cleanLine(trimmed);
    if (isNoiseLine(cleaned)) continue;

    // Skip lines that are just standalone prices or SKU labels at the top
    if (i <= titleLineIndex + 6) {
      if (cleaned.toLowerCase().replace(/[^a-z0-9]/g, "") === titleNorm) {
        continue;
      }
      if (/^(?:was|msrp|regular|sale|price)?\s*\$[\d,.]+(?:\s*\$[\d,.]+)?$/i.test(cleaned)) {
        continue;
      }
      if (/^(?:sku|mpn|item\s*#|part\s*#|model\s*#)\s*[:#]?\s*[A-Z0-9._-]+$/i.test(cleaned)) {
        continue;
      }
    }

    // Skip trailing opaque factory serial codes (e.g. HTHSZV072KAWFX1000VEFIA)
    if (/^[A-Z0-9]{12,}$/.test(cleaned)) continue;

    // Detect "Specifications" / "Technical Specifications" section start
    if (/^(?:technical\s+)?specifications?$/i.test(cleaned) || /^specs$/i.test(cleaned)) {
      inSpecSection = true;
      inFeatureSection = false;
      continue;
    }

    // Detect "Key Features" / "Features" section start
    if (/^(?:key\s+)?features?(?:\s*&\s*benefits)?$|^highlights$/i.test(cleaned)) {
      inSpecSection = false;
      inFeatureSection = true;
      descBlocks.push(`## ${cleaned.replace(/^key features$/i, "Key Features")}`);
      continue;
    }

    // Colon-separated spec line (e.g. "Engine: Kawasaki FX1000 EFI")
    const colonSpec = cleaned.match(/^([A-Za-z][A-Za-z0-9\s()/-]{1,42}):\s+(.{1,150})$/);
    if (
      colonSpec?.[1] &&
      colonSpec?.[2] &&
      (inSpecSection || KNOWN_SPEC_KEY_PATTERN.test(colonSpec[1].trim()))
    ) {
      addSpec(colonSpec[1], colonSpec[2]);
      continue;
    }

    // Inside Specifications section: handle alternating 2-line Key / Value pairs
    if (inSpecSection) {
      // Check if next non-empty line is the value for this key
      let nextIdx = i + 1;
      while (nextIdx < activeLines.length && !activeLines[nextIdx]!.trim()) {
        nextIdx++;
      }
      const nextLine = nextIdx < activeLines.length ? cleanLine(activeLines[nextIdx]!) : "";
      if (
        cleaned.length <= 48 &&
        nextLine &&
        nextLine.length <= 160 &&
        !SECTION_HEADING_PATTERN.test(nextLine) &&
        !/^[A-Z0-9]{12,}$/.test(nextLine)
      ) {
        addSpec(cleaned, nextLine);
        i = nextIdx;
        continue;
      }
      // If we hit a long narrative sentence after specs, exit spec mode
      if (cleaned.length > 90) {
        inSpecSection = false;
      } else {
        continue;
      }
    }

    // Explicit bullet marker (•, -, *, ✓, ✔)
    if (/^[•\-*✓✔▸►]\s+/.test(cleaned)) {
      descBlocks.push(`- ${cleaned.replace(/^[•\-*✓✔▸►]\s+/, "").trim()}`);
      continue;
    }

    // Feature line inside Features section (e.g. "16 mph Top Speed – Exceptional productivity...")
    if (
      inFeatureSection &&
      cleaned.length <= 190 &&
      (/[–—:]/.test(cleaned) || cleaned.length <= 110)
    ) {
      descBlocks.push(`- ${cleaned}`);
      continue;
    }

    // Short standalone subheading (Title-like line without terminal punctuation)
    if (
      cleaned.length >= 4 &&
      cleaned.length <= 54 &&
      !/[.!?]$/.test(cleaned) &&
      !/^\$/.test(cleaned) &&
      (SECTION_HEADING_PATTERN.test(cleaned) ||
        (cleaned.split(/\s+/).length <= 6 && /^[A-Z]/.test(cleaned)))
    ) {
      inFeatureSection = false;
      descBlocks.push(`## ${cleaned}`);
      continue;
    }

    // Standard narrative paragraph
    inFeatureSection = false;
    descBlocks.push(cleaned);
  }

  // Assemble structured description cleanly (merge consecutive bullets, space sections)
  const assembled: string[] = [];
  for (let i = 0; i < descBlocks.length; i++) {
    const curr = descBlocks[i]!;
    const prev = descBlocks[i - 1];
    if (i === 0) {
      assembled.push(curr);
    } else if (curr.startsWith("- ") && prev?.startsWith("- ")) {
      assembled.push(`\n${curr}`);
    } else {
      assembled.push(`\n\n${curr}`);
    }
  }
  const structuredDescription = assembled.join("").trim().slice(0, 4000);
  const shortDescription = buildCleanShortDescription(structuredDescription).slice(0, 260);

  // 5. Match Brand, Department, Category & Shipping Class
  const brandSlug = matchBrandSlug(
    specifications["Brand"] ?? specifications["Manufacturer"] ?? null,
    `${title} ${shortDescription}`,
    params.brands
  );

  const inferred = inferCategoryAndShipping(
    title,
    structuredDescription,
    params.defaultCondition,
    params.categories
  );
  const { categorySlug, shippingClass, condition } = applyDepartmentOverride(
    inferred,
    params.departmentTarget,
    params.categories,
    params.defaultCondition
  );

  const finalSku = (
    detectedSku ||
    generateFallbackSku(brandSlug, title, `${slugify(title)}-${Date.now()}`)
  )
    .toUpperCase()
    .slice(0, 64);

  const cleanImages = (params.imageUrls ?? [])
    .map((u) => u.trim())
    .filter((u) => /^https?:\/\//i.test(u) || u.startsWith("/"))
    .slice(0, 6);

  return {
    sourceUrl: "manual-smart-paste",
    sourceHost: "Smart Paste",
    ok: true,
    extractionMethod: "open-graph",
    name: title.slice(0, 220),
    sku: finalSku,
    mpn: (detectedMpn || finalSku).toUpperCase().slice(0, 64),
    brandSlug,
    brandNameDetected:
      specifications["Brand"] ?? specifications["Manufacturer"] ?? null,
    categorySlug,
    condition,
    status: params.defaultStatus,
    priceDollars,
    salePriceDollars,
    shippingClass,
    quantityOnHand: params.defaultStock,
    shortDescription,
    description: structuredDescription,
    specifications,
    imageUrls: cleanImages,
  };
}
