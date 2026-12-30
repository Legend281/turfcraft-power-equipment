import "server-only";
import { slugify } from "@/lib/utils";
import {
  applyDepartmentOverride,
  buildCleanShortDescription,
  inferCategoryAndShipping,
  matchBrandSlug,
  type CatalogBrandRef,
  type CatalogCategoryRef,
  type ExtractedProductDraft,
  type ImportDepartmentTarget,
} from "@/lib/admin/product-url-extractor";
import {
  detectCompatibleModelSlugs,
  detectUsedConditionSignal,
  extractCleanOemMpn,
  extractCrossReferenceMpns,
  extractEngineSpecifications,
  extractUsedYearAndHours,
  generateTurfcraftSku,
} from "@/lib/admin/import-intelligence";
import type { ProductCondition } from "@/types/database";

const BREADCRUMB_CATEGORY_PATTERNS = [
  /^(home|shop|shop all|all products|all departments?|all categories|categories|catalog|store)$/i,
  /^(lawn\s*&\s*garden|patio,?\s*lawn\s*&\s*garden|outdoor\s+power\s+equipment|outdoor\s+living|yard\s*&\s*garden)$/i,
  /^(lawn\s+mowers?|mowers?|walk[- ]behind(?:\s+lawn)?\s+mowers?|push(?:\s+lawn)?\s+mowers?|self[- ]propelled(?:\s+lawn)?\s+mowers?|riding(?:\s+lawn)?\s+mowers?|zero[- ]turn(?:\s+lawn)?\s+mowers?|lawn\s+tractors?|garden\s+tractors?|commercial\s+mowers?|cordless\s+(?:lawn\s+)?mowers?|battery\s+(?:lawn\s+)?mowers?)$/i,
  /^(parts|mower\s+parts|replacement\s+parts|oem\s+parts|parts\s*&\s*accessories|accessories|engines|small\s+engines|tools|power\s+tools|equipment)$/i,
];

const RETAIL_CHROME_PATTERNS = [
  /^(menu|search|cart|bag|checkout|secure\s+checkout|sign\s+in|log\s*in|login|sign\s+up|register|account|my\s+account|wishlist|contact|contact\s+us|about|about\s+us|faq|help|skip\s+to\s+(?:main\s+)?content|back\s+to\s+top)$/i,
  /^(add\s+to\s+(?:cart|bag|list|wishlist|registry|compare)|buy\s+(?:now|it\s+now)|compare|share(?:\s+listing)?|print|email\s+a\s+friend|price\s+alert|in\s+stock|out\s+of\s+stock|sold\s+out|quantity|qty|select\s+option|choose\s+an\s+option|free\s+shipping|ships\s+today|free\s+delivery)$/i,
  /^(price\s+drop|on\s+sale|clearance|new\s+arrival|best\s+seller|top\s+rated|featured|limited\s+time|hot\s+deal|exclusive|special\s+offer|deal\s+of\s+the\s+day)$/i,
  /^visit\s+.+\s+store$/i,
  /^(?:\d+%\s*off|save\s+\d+%?|code\s*:\s*\S+)$/i,
  /^(?:previous|next|prev|close|show\s+more|show\s+less|read\s+more|view\s+all|see\s+more|see\s+less|expand|collapse)$/i,
  /^\+\s*\d+\s+more$/i,
  /\b(?:large|small|medium|thumbnail|zoom)\s+image\s+(?:number\s*)?\d+\b/i,
  /^displaying\s+.+image\s+(?:number\s*)?\d+/i,
  /^(?:rated\s+\d(?:\.\d+)?\s+out\s+of\s+\d|\d(?:\.\d+)?\s+out\s+of\s+5|\d+\s+reviews?.*|write\s+a\s+review|be\s+the\s+first\s+to\s+review|no\s+reviews?\s+yet)$/i,
  /^(?:not\s+available\s+for\s+pick\s*up|available\s+for\s+pick\s*up|free\s+store\s+pick\s*up|in[- ]store\s+pick\s*up|pick\s*up\s+(?:at|in)\b|selected\s+delivery\s+method|delivery\s+options?|shipping\s+options?|store\s+address\b|contact\s+store\b|check\s+store\s+availability|change\s+store|find\s+a\s+store)/i,
  /^(?:affirm|klarna|afterpay|sezzle|paypal\s+pay\s+in\s+4|financing\s+available)$/i,
  /^(?:pay\s+as\s+low\s+as|as\s+low\s+as|with\s+(?:affirm|klarna|afterpay)|starting\s+at\s+\$\d+\/mo)/i,
  /^(?:manuals?|owner'?s?\s+manual|warranty\s*[-–—]\s*pdf|spec\s+sheet(?:\s*[-–—]\s*pdf)?|download\s+pdf|brochure|parts\s+diagram|user\s+guide(?:\s*[-–—]\s*pdf)?|safety\s+data\s+sheet)$/i,
  /^(?:california\s+proposition\s+65\s+warning\.?|prop\s*65\s+warning\.?|warning:\s*cancer\s+and\s+reproductive\s+harm.*)$/i,
  /^(?:join\s+the\s+conversation|start\s+a\s+discussion|tool\s+crib|please\s+follow\s+our\s+community\s+guidelines.*|log\s+into\s+your\s+.+\s+account.*)$/i,
  /^item\s*no\.?$/i,
  /^©\s*\d{4}/i,
  /^home\s*[>/»›]\s*/i,
];

const UPSELL_OR_COMMUNITY_START_PATTERNS = [
  /^(?:don'?t\s+forget|frequently\s+bought\s+together|related\s+products?|you\s+may\s+also\s+like|similar\s+(?:items|products)|recommended(?:\s+(?:for\s+you|products?|accessories))?|customers\s+also\s+(?:bought|viewed|shopped)|recently\s+viewed|people\s+also\s+viewed|compatible\s+accessories|complete\s+the\s+(?:kit|system)|compare\s+similar\s+items|tool\s+crib|start\s+a\s+discussion|customer\s+reviews?|ratings?\s*&\s*reviews?|questions?\s*&\s*answers?|q\s*&\s*a)$/i,
];

const EXPLICIT_DESC_HEADING_PATTERN =
  /^(?:product\s+)?description$|^about\s+this\s+(?:item|product)$|^product\s+overview$|^overview$/i;

const EXPLICIT_FEATURES_HEADING_PATTERN =
  /^(?:key\s+)?features?(?:\s*(?:&|and)\s*benefits)?$|^highlights$|^product\s+highlights$/i;

const EXPLICIT_SPECS_HEADING_PATTERN =
  /^(?:technical\s+)?specifications?$|^product\s+specifications?$|^specs$|^tech\s+specs$/i;

const EXPLICIT_INCLUDED_HEADING_PATTERN =
  /^(?:what'?s\s+in\s+the\s+box|what'?s\s+included|in\s+the\s+box|includes)$/i;

const EXPLICIT_DETAILS_HEADING_PATTERN = /^product\s+details$|^details$/i;

const KNOWN_SPEC_KEY_PATTERN =
  /^(brand|brand name|manufacturer|make|engine|engine brand|engine model|engine horsepower|horsepower|hp|displacement|cc|cylinders|fuel|fuel capacity|fuel type|transmission|drive|drive system|hydrostatic|transaxle|ground speed|top speed|forward speed|reverse speed|cutting width(?:\s*\([^)]+\))?|deck|deck size|deck width|mower deck width(?:\s*\([^)]+\))?|deck construction|deck material|cutting height|spindles|blades|blade count|number of blades|blade tip speed|pto|pto clutch|front tires|rear tires|drive tires|caster tires|tires|wheels|seat|suspension|frame|weight(?:\s*\([^)]+\))?|assembled weight(?:\s*\([^)]+\))?|dry weight|length|width|height|wheelbase|dimensions|warranty|warranty type|commercial warranty|residential warranty|battery|batteries included|number of batteries included|charger included|voltage|amp hours|run time|charge time|shaft|shaft diameter|shaft length|crankshaft|rotation|starting system|start type|starter|cooling|lubrication|air filter|oil capacity|replaces|oem part|mfg part #(?:\s*\(oem\))?|part number|mpn|sku|model|model number|upc|fits|compatibility|material|color|belt width|belt length|outside diameter|inside diameter|bolt pattern|ply rating|mulching|discharge|discharge location|bagger|yard size|country of origin|product condition|commercial\s*\/\s*residential|package contents)$/i;

const IGNORED_SPEC_KEY_PATTERN =
  /^(price|msrp|sale price|our price|was|add to cart|quantity|qty|contact store|store address|selected delivery method|code|save|rating|reviews?|restrictions)$/i;

function cleanLine(s: string): string {
  return s
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim();
}

/**
 * Strips duplicated screen-reader price echoes that many retailers emit on copy-paste,
 * e.g. "$349.91$34991" -> "$349.91" or "$1,599.91$1,59991" -> "$1,599.91".
 */
function stripScreenReaderPrices(line: string): string {
  return line.replace(
    /(\$\s*([0-9]{1,3}(?:,[0-9]{3})*|[0-9]+)\.([0-9]{2}))\s*\$\s*([0-9,]+)\b/g,
    (
      full,
      firstPrice: string,
      intPart: string,
      cents: string,
      secondDigits: string
    ) => {
      const expected = `${intPart.replace(/,/g, "")}${cents}`;
      if (secondDigits.replace(/,/g, "") === expected) {
        return firstPrice;
      }
      return full;
    }
  );
}

/**
 * Fixes accidental consecutive duplicate words in retailer copy
 * (e.g. "walk-behind walk-behind" -> "walk-behind").
 */
function fixConsecutiveDuplicateWords(text: string): string {
  return text.replace(
    /\b([a-zA-Z][a-zA-Z'-]{2,})\s+\1\b/gi,
    "$1"
  );
}

function isBreadcrumbCategory(line: string): boolean {
  return BREADCRUMB_CATEGORY_PATTERNS.some((re) => re.test(line.trim()));
}

function isRetailChrome(line: string): boolean {
  const s = line.trim();
  if (!s) return true;
  if (s.length === 1 && !/[0-9]/.test(s)) return true;
  if (/^[\-_=*•·|]+$/.test(s)) return true;
  if (/^\d(?:\.\d)?$/.test(s)) return true; // standalone "1" (qty) or "5.0" (rating)
  return RETAIL_CHROME_PATTERNS.some((re) => re.test(s));
}

function isAnySectionHeading(line: string): boolean {
  const s = line.trim();
  return (
    EXPLICIT_DESC_HEADING_PATTERN.test(s) ||
    EXPLICIT_FEATURES_HEADING_PATTERN.test(s) ||
    EXPLICIT_SPECS_HEADING_PATTERN.test(s) ||
    EXPLICIT_INCLUDED_HEADING_PATTERN.test(s) ||
    EXPLICIT_DETAILS_HEADING_PATTERN.test(s) ||
    UPSELL_OR_COMMUNITY_START_PATTERNS.some((re) => re.test(s))
  );
}

function isPriceOnlyLine(line: string): boolean {
  const s = stripScreenReaderPrices(line).trim();
  return /^(?:(?:was|msrp|list|regular|sale|now|our price|price)\s*[:\-]?\s*)?\$\s*[0-9,]+(?:\.[0-9]{2})?(?:\s*[-–—]\s*\$\s*[0-9,]+(?:\.[0-9]{2})?)?$/i.test(
    s
  );
}

function isSkuLine(line: string): boolean {
  return /^(?:item\s*no\.?\s*)?(?:sku|mpn|item\s*#|part\s*#|model\s*#?)\s*[:#]?\s*[A-Z0-9][A-Z0-9._-]{1,36}$/i.test(
    line.trim()
  );
}

/**
 * Splits a dense 420+ character single paragraph into two balanced, readable paragraphs
 * at a natural sentence boundary so imported copy never reads like a wall of text.
 */
function splitLongNarrativeParagraph(text: string): string[] {
  const cleaned = fixConsecutiveDuplicateWords(text).trim();
  if (cleaned.length < 430) return [cleaned];

  const sentences = cleaned
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"“])/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length < 4) return [cleaned];

  // Find split point closest to the middle by character count
  const half = cleaned.length / 2;
  let running = 0;
  let splitIdx = Math.ceil(sentences.length / 2);
  let bestDiff = Infinity;

  for (let i = 0; i < sentences.length - 1; i++) {
    running += sentences[i]!.length + 1;
    const diff = Math.abs(running - half);
    if (diff < bestDiff && i >= 1 && i <= sentences.length - 2) {
      bestDiff = diff;
      splitIdx = i + 1;
    }
  }

  const p1 = sentences.slice(0, splitIdx).join(" ").trim();
  const p2 = sentences.slice(splitIdx).join(" ").trim();
  return [p1, p2].filter(Boolean);
}

/**
 * Stage 1: Extract Technical Specifications from tab-separated rows,
 * explicit "Specifications" sections (both Key: Value and 2-line Key / Value pairs),
 * and known spec key-value lines.
 */
function extractSpecifications(rawLines: string[]): Record<string, string> {
  const specs: Record<string, string> = {};
  const normalizedKeys = new Set<string>();

  const addSpec = (kRaw: string, vRaw: string) => {
    if (Object.keys(specs).length >= 22) return;
    const k = cleanLine(kRaw).replace(/:$/, "").trim();
    const v = cleanLine(stripScreenReaderPrices(vRaw)).trim();
    const normK = k.toLowerCase();
    if (
      k.length >= 2 &&
      k.length <= 54 &&
      v.length >= 1 &&
      v.length <= 160 &&
      !IGNORED_SPEC_KEY_PATTERN.test(k) &&
      !isRetailChrome(k) &&
      !isPriceOnlyLine(k) &&
      !normalizedKeys.has(normK)
    ) {
      specs[k] = v;
      normalizedKeys.add(normK);
    }
  };

  let inSpecSection = false;
  let inUpsellBlock = false;

  for (let i = 0; i < rawLines.length; i++) {
    const rawLine = rawLines[i]!;
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const cleaned = cleanLine(stripScreenReaderPrices(trimmed));

    if (EXPLICIT_SPECS_HEADING_PATTERN.test(cleaned)) {
      inSpecSection = true;
      inUpsellBlock = false;
      continue;
    }

    if (
      EXPLICIT_DESC_HEADING_PATTERN.test(cleaned) ||
      EXPLICIT_FEATURES_HEADING_PATTERN.test(cleaned) ||
      EXPLICIT_INCLUDED_HEADING_PATTERN.test(cleaned)
    ) {
      inSpecSection = false;
      inUpsellBlock = false;
      continue;
    }

    if (UPSELL_OR_COMMUNITY_START_PATTERNS.some((re) => re.test(cleaned))) {
      inSpecSection = false;
      inUpsellBlock = true;
      continue;
    }

    if (inUpsellBlock) continue;

    // Tab-separated Key\tValue row
    const tabParts = rawLine
      .split("\t")
      .map((s) => cleanLine(s))
      .filter(Boolean);
    if (
      tabParts.length === 2 &&
      tabParts[0]!.length >= 2 &&
      tabParts[0]!.length <= 54 &&
      tabParts[1]!.length <= 160 &&
      !isPriceOnlyLine(tabParts[0]!) &&
      !isPriceOnlyLine(tabParts[1]!)
    ) {
      addSpec(tabParts[0]!, tabParts[1]!);
      continue;
    }

    // Colon-separated Key: Value row
    const colonSpec = cleaned.match(
      /^([A-Za-z][A-Za-z0-9\s()/#.-]{1,46}):\s+(.{1,150})$/
    );
    if (
      colonSpec?.[1] &&
      colonSpec?.[2] &&
      (inSpecSection || KNOWN_SPEC_KEY_PATTERN.test(colonSpec[1].trim()))
    ) {
      addSpec(colonSpec[1], colonSpec[2]);
      continue;
    }

    // Inside explicit Specifications section: alternating 2-line Key / Value pairs
    if (inSpecSection) {
      if (isRetailChrome(cleaned) || /^(?=[A-Z0-9]*[A-Z])(?=[A-Z0-9]*\d)[A-Z0-9]{14,}$/.test(cleaned)) {
        continue;
      }
      if (cleaned.length > 90) {
        inSpecSection = false;
        continue;
      }

      let nextIdx = i + 1;
      while (nextIdx < rawLines.length && !rawLines[nextIdx]!.trim()) {
        nextIdx++;
      }
      const nextLine =
        nextIdx < rawLines.length
          ? cleanLine(stripScreenReaderPrices(rawLines[nextIdx]!))
          : "";

      const isNumericSpecValue = /^\d+(?:\.\d+)?$/.test(nextLine);
      const isOpaqueSerial = /^(?=[A-Z0-9]*[A-Z])(?=[A-Z0-9]*\d)[A-Z0-9]{14,}$/.test(nextLine);

      if (
        cleaned.length <= 52 &&
        nextLine &&
        nextLine.length <= 160 &&
        !isAnySectionHeading(nextLine) &&
        (isNumericSpecValue || !isRetailChrome(nextLine)) &&
        !isOpaqueSerial
      ) {
        addSpec(cleaned, nextLine);
        i = nextIdx;
      }
    }
  }

  return specs;
}

/**
 * Stage 2: Identify the true product title while ignoring breadcrumbs,
 * store badges, gallery alt lines, and upsell carousel items.
 */
function extractProductTitle(
  nonEmptyLines: string[],
  brands: CatalogBrandRef[],
  specBrand: string | null
): { title: string; titleLineIndex: number } {
  // Count occurrences of normalized standalone lines across the whole paste
  // (e-commerce pages often repeat the exact H1 title under "Product Details" & "Description")
  const freq = new Map<string, number>();
  for (const raw of nonEmptyLines) {
    const c = cleanLine(raw);
    if (c.length < 8 || c.length > 160) continue;
    const key = c.toLowerCase();
    freq.set(key, (freq.get(key) ?? 0) + 1);
  }

  const brandNames = new Set<string>(
    brands.map((b) => b.name.toLowerCase()).filter((n) => n.length >= 3)
  );
  if (specBrand && specBrand.trim().length >= 2) {
    brandNames.add(specBrand.trim().toLowerCase());
  }

  // Collect candidate line indices:
  // 1) Top 35 lines before upsell/description/specs
  // 2) First 2 lines right after "Product Details" or "Description"
  const candidateIndices = new Set<number>();
  for (let i = 0; i < Math.min(nonEmptyLines.length, 36); i++) {
    const c = cleanLine(nonEmptyLines[i]!);
    if (
      UPSELL_OR_COMMUNITY_START_PATTERNS.some((re) => re.test(c)) ||
      EXPLICIT_SPECS_HEADING_PATTERN.test(c)
    ) {
      break;
    }
    candidateIndices.add(i);
  }

  for (let i = 0; i < nonEmptyLines.length; i++) {
    const c = cleanLine(nonEmptyLines[i]!);
    if (
      EXPLICIT_DETAILS_HEADING_PATTERN.test(c) ||
      EXPLICIT_DESC_HEADING_PATTERN.test(c)
    ) {
      if (i + 1 < nonEmptyLines.length) candidateIndices.add(i + 1);
      if (i + 2 < nonEmptyLines.length) candidateIndices.add(i + 2);
    }
  }

  let bestTitle = "";
  let bestScore = -999;
  let bestIdx = -1;

  for (const idx of candidateIndices) {
    const candidate = cleanLine(stripScreenReaderPrices(nonEmptyLines[idx]!));
    if (candidate.length < 6 || candidate.length > 165) continue;
    if (isBreadcrumbCategory(candidate)) continue;
    if (isRetailChrome(candidate)) continue;
    if (isAnySectionHeading(candidate)) continue;
    if (isPriceOnlyLine(candidate)) continue;
    if (isSkuLine(candidate)) continue;
    // Skip full narrative sentences
    if (/[.!?]$/.test(candidate) && candidate.split(/\s+/).length >= 13) continue;
    // Skip lines that look like "Brand: Value" spec pairs
    if (/^[A-Za-z\s]{2,24}:\s+/.test(candidate)) continue;
    // Skip lines that are just a lone brand name when longer candidates exist
    const lower = candidate.toLowerCase();

    let score = 0;

    // Strong boost if candidate contains a known brand name (and isn't ONLY the brand name)
    let matchedBrand = false;
    for (const bn of brandNames) {
      if (lower === bn) {
        score -= 20;
        break;
      }
      if (lower.includes(bn)) {
        matchedBrand = true;
        break;
      }
    }
    if (matchedBrand) score += 40;

    // Strong boost if exact title repeats in Product Details / Description
    const count = freq.get(lower) ?? 1;
    if (count >= 2) score += 35;

    // Strong boost if immediately followed (within 1-3 lines) by SKU / Item No. / Rated / $price
    for (let look = 1; look <= 3; look++) {
      const next = nonEmptyLines[idx + look];
      if (!next) break;
      const nc = cleanLine(next);
      if (
        /^item\s*no\.?/i.test(nc) ||
        isSkuLine(nc) ||
        /^rated\s+\d/i.test(nc) ||
        isPriceOnlyLine(nc)
      ) {
        score += 25;
        break;
      }
    }

    // Boost if it contains model/size/voltage/HP digits (e.g. 60V, 21in, 60", 24HP, 943977)
    if (/\d/.test(candidate)) score += 18;

    // Ideal product title length & word count
    const wordCount = candidate.split(/\s+/).length;
    if (candidate.length >= 16 && candidate.length <= 120) score += 12;
    if (wordCount >= 3 && wordCount <= 18) score += 8;

    // Slight preference for earlier occurrence (hero H1) on ties
    if (idx < 20) score += 6;

    // Penalize short 1-2 word generic phrases without digits or brand
    if (wordCount <= 2 && !matchedBrand && !/\d/.test(candidate)) {
      score -= 30;
    }

    if (score > bestScore) {
      bestScore = score;
      bestTitle = candidate;
      bestIdx = idx;
    }
  }

  if (!bestTitle) {
    for (let i = 0; i < Math.min(nonEmptyLines.length, 20); i++) {
      const c = cleanLine(nonEmptyLines[i]!);
      if (!isRetailChrome(c) && !isBreadcrumbCategory(c) && c.length >= 6) {
        bestTitle = c.slice(0, 180);
        bestIdx = i;
        break;
      }
    }
  }

  return {
    title: bestTitle || cleanLine(nonEmptyLines[0] ?? "Imported Equipment Listing").slice(0, 180),
    titleLineIndex: bestIdx,
  };
}

/**
 * Stage 3: Extract regular & sale price from the primary buy-box scope,
 * ignoring screen-reader duplicate prices, financing "/mo" promos, and upsell carousels.
 */
function extractPricesFromLines(nonEmptyLines: string[]): {
  priceDollars: number;
  salePriceDollars: number | null;
} {
  // Collect primary buy-box lines up to the first upsell / description / specs boundary
  const buyBoxLines: string[] = [];
  for (let i = 0; i < Math.min(nonEmptyLines.length, 50); i++) {
    const line = cleanLine(nonEmptyLines[i]!);
    if (
      UPSELL_OR_COMMUNITY_START_PATTERNS.some((re) => re.test(line)) ||
      EXPLICIT_DESC_HEADING_PATTERN.test(line) ||
      EXPLICIT_FEATURES_HEADING_PATTERN.test(line) ||
      EXPLICIT_SPECS_HEADING_PATTERN.test(line)
    ) {
      break;
    }
    buyBoxLines.push(line);
  }

  const parseScope = (scope: string[]) => {
    const labeledSale: number[] = [];
    const labeledRegular: number[] = [];
    const genericPrices: number[] = [];

    for (const raw of scope) {
      const line = stripScreenReaderPrices(raw).trim();
      if (
        /save\s*\$/i.test(line) ||
        /shipping|delivery|over\s*\$\d+|\/mo\b|per\s+month|as\s+low\s+as|affirm|klarna|afterpay|financing/i.test(
          line
        )
      ) {
        continue;
      }

      const matches = [
        ...line.matchAll(
          /\$\s*([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{2})?|[0-9]+(?:\.[0-9]{2})?)/g
        ),
      ];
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

    // Case 1: Explicit "Was / MSRP" + a lower sale or primary price
    if (labeledRegular.length > 0) {
      const reg = labeledRegular[0]!;
      const saleCandidate = labeledSale[0] ?? genericPrices[0] ?? null;
      if (saleCandidate != null && saleCandidate < reg) {
        return { priceDollars: reg, salePriceDollars: saleCandidate };
      }
      if (saleCandidate != null && saleCandidate > reg) {
        return { priceDollars: saleCandidate, salePriceDollars: reg };
      }
      return { priceDollars: reg, salePriceDollars: null };
    }

    // Case 2: Explicit sale price + a higher generic price
    if (labeledSale.length > 0 && genericPrices.length > 0) {
      const sale = labeledSale[0]!;
      const other = genericPrices[0]!;
      if (sale < other) return { priceDollars: other, salePriceDollars: sale };
      return { priceDollars: sale, salePriceDollars: null };
    }

    const allTop = [...labeledSale, ...genericPrices];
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

    return null;
  };

  const primary = parseScope(buyBoxLines);
  if (primary) return primary;

  // Fallback: check right after "Product Details" if price wasn't in the first block
  const detailsIdx = nonEmptyLines.findIndex((l) =>
    EXPLICIT_DETAILS_HEADING_PATTERN.test(cleanLine(l))
  );
  if (detailsIdx >= 0) {
    const detailsPrices = parseScope(
      nonEmptyLines.slice(detailsIdx + 1, detailsIdx + 18)
    );
    if (detailsPrices) return detailsPrices;
  }

  return { priceDollars: 0, salePriceDollars: null };
}

/**
 * Stage 4: Extract SKU & MPN from buy-box lines, specs ("MFG Part # (OEM)"), or title.
 */
function extractSkuAndMpn(
  nonEmptyLines: string[],
  title: string,
  specs: Record<string, string>
): { sku: string; mpn: string } {
  let sku = "";
  let mpn = "";

  // Scan top buy-box lines (stopping before upsell carousel)
  for (let i = 0; i < Math.min(nonEmptyLines.length, 60); i++) {
    const raw = cleanLine(nonEmptyLines[i]!);
    if (UPSELL_OR_COMMUNITY_START_PATTERNS.some((re) => re.test(raw))) break;

    const skuM = raw.match(
      /\b(?:sku|item\s*#|item\s*number|item\s*no\.?)\s*[:#]?\s*([A-Z0-9][A-Z0-9._-]{2,32})\b/i
    );
    if (
      skuM?.[1] &&
      !sku &&
      !/^(sku|number|no|name|type|for)$/i.test(skuM[1])
    ) {
      sku = skuM[1].toUpperCase();
    }

    const mpnM = raw.match(
      /\b(?:mpn|oem\s*(?:part|mpn)|mfg\s*part\s*#?|part\s*(?:#|no\.?|number)|model\s*(?:#|no\.?|number)?)\s*[:#]?\s*([A-Z0-9][A-Z0-9._-]{2,32})\b/i
    );
    if (
      mpnM?.[1] &&
      !mpn &&
      !/^(number|no|name|year|type|for|sku)$/i.test(mpnM[1])
    ) {
      mpn = mpnM[1].toUpperCase();
    }
  }

  // Fallback to Specifications table (e.g. "MFG Part # (OEM): 21611T")
  for (const [k, v] of Object.entries(specs)) {
    const kl = k.toLowerCase();
    if (
      !mpn &&
      /(?:mfg\s*part|oem\s*part|part\s*#|part\s*number|\bmpn\b|model\s*(?:#|number))/i.test(
        kl
      ) &&
      /^[A-Z0-9][A-Z0-9._-]{2,32}$/i.test(v.trim())
    ) {
      mpn = v.trim().toUpperCase();
    }
    if (
      !sku &&
      /\bsku\b/i.test(kl) &&
      /^[A-Z0-9][A-Z0-9._-]{2,32}$/i.test(v.trim())
    ) {
      sku = v.trim().toUpperCase();
    }
  }

  // Fallback to parenthesized model/part # in title like "Hustler Super Z 60" (943977)"
  if (!sku && !mpn) {
    const paren = title.match(/\(([A-Z0-9][A-Z0-9-]{3,24})\)/i);
    if (paren?.[1] && /\d/.test(paren[1])) {
      sku = paren[1].toUpperCase();
      mpn = paren[1].toUpperCase();
    }
  }

  return { sku: sku || mpn, mpn: mpn || sku };
}

/**
 * Stage 5: Build a clean, structured Markdown-like description (`## Key Features`,
 * `-` bullets, well-spaced paragraphs) free of breadcrumbs, store pickup banners,
 * financing promos, upsell carousels, and discussion widgets.
 */
function buildStructuredDescription(params: {
  rawLines: string[];
  title: string;
}): string {
  const { rawLines, title } = params;
  const titleNorm = title.toLowerCase().replace(/[^a-z0-9]/g, "");

  // Locate explicit content section anchors
  let descHeadingIdx = -1;
  let featuresHeadingIdx = -1;

  for (let i = 0; i < rawLines.length; i++) {
    const c = cleanLine(rawLines[i]!);
    if (!c) continue;
    if (descHeadingIdx === -1 && EXPLICIT_DESC_HEADING_PATTERN.test(c)) {
      descHeadingIdx = i;
    }
    if (featuresHeadingIdx === -1 && EXPLICIT_FEATURES_HEADING_PATTERN.test(c)) {
      featuresHeadingIdx = i;
    }
  }

  const hasExplicitAnchor = descHeadingIdx >= 0 || featuresHeadingIdx >= 0;
  const startIdx = hasExplicitAnchor
    ? descHeadingIdx >= 0 && featuresHeadingIdx >= 0
      ? Math.min(descHeadingIdx, featuresHeadingIdx)
      : descHeadingIdx >= 0
        ? descHeadingIdx
        : featuresHeadingIdx
    : 0;

  const descBlocks: string[] = [];

  // If page has a "Features" heading WITHOUT a "Description" heading, check if there are
  // 1-2 clean narrative paragraphs right before "Features" (e.g. short paste from a Shopify page)
  if (descHeadingIdx === -1 && featuresHeadingIdx > 0) {
    const introCandidates: string[] = [];
    for (let i = Math.max(0, featuresHeadingIdx - 8); i < featuresHeadingIdx; i++) {
      const c = cleanLine(stripScreenReaderPrices(rawLines[i]!));
      if (!c) continue;
      if (
        isRetailChrome(c) ||
        isBreadcrumbCategory(c) ||
        isPriceOnlyLine(c) ||
        isSkuLine(c) ||
        isAnySectionHeading(c) ||
        c.toLowerCase().replace(/[^a-z0-9]/g, "") === titleNorm
      ) {
        continue;
      }
      if (c.length >= 70 && !/\$\s*\d/.test(c)) {
        introCandidates.push(...splitLongNarrativeParagraph(c));
      }
    }
    if (introCandidates.length > 0) {
      descBlocks.push(...introCandidates.slice(-2));
    }
  }

  let inSpecSection = false;
  let inFeatureSection = false;
  let inSkippedBlock = false;
  let emittedFeaturesHeading = false;

  for (let i = startIdx; i < rawLines.length; i++) {
    const rawLine = rawLines[i]!;
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    // Skip tab-separated spec rows
    const tabParts = rawLine
      .split("\t")
      .map((s) => cleanLine(s))
      .filter(Boolean);
    if (tabParts.length === 2 && tabParts[0]!.length <= 54) {
      continue;
    }

    const cleaned = cleanLine(stripScreenReaderPrices(trimmed));
    if (!cleaned) continue;

    // Explicit section heading transitions
    if (EXPLICIT_DESC_HEADING_PATTERN.test(cleaned)) {
      inSpecSection = false;
      inFeatureSection = false;
      inSkippedBlock = false;
      // Do not emit redundant "## Description" — PDP card header already says "Product Description"
      continue;
    }

    if (EXPLICIT_FEATURES_HEADING_PATTERN.test(cleaned)) {
      inSpecSection = false;
      inFeatureSection = true;
      inSkippedBlock = false;
      if (!emittedFeaturesHeading) {
        descBlocks.push("## Key Features");
        emittedFeaturesHeading = true;
      }
      continue;
    }

    if (EXPLICIT_INCLUDED_HEADING_PATTERN.test(cleaned)) {
      inSpecSection = false;
      inFeatureSection = true;
      inSkippedBlock = false;
      descBlocks.push("## What's Included");
      continue;
    }

    if (EXPLICIT_SPECS_HEADING_PATTERN.test(cleaned)) {
      inSpecSection = true;
      inFeatureSection = false;
      inSkippedBlock = false;
      continue;
    }

    if (UPSELL_OR_COMMUNITY_START_PATTERNS.some((re) => re.test(cleaned))) {
      inSpecSection = false;
      inFeatureSection = false;
      inSkippedBlock = true;
      continue;
    }

    // Ignore everything inside Specs or Upsell/Community blocks
    if (inSpecSection || inSkippedBlock) {
      continue;
    }

    // Filter out retail chrome, breadcrumbs, standalone prices, SKUs, and opaque serial codes
    if (isRetailChrome(cleaned)) continue;
    if (isBreadcrumbCategory(cleaned)) continue;
    if (isPriceOnlyLine(cleaned)) continue;
    if (isSkuLine(cleaned)) continue;
    if (/^[A-Z0-9]{12,}$/.test(cleaned)) continue;

    // Skip lines that simply repeat the product title
    const cleanedNorm = cleaned.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (titleNorm && cleanedNorm === titleNorm) {
      continue;
    }

    // Skip lines that are Key: Value specs already captured in the Specifications card
    const colonSpec = cleaned.match(
      /^([A-Za-z][A-Za-z0-9\s()/#.-]{1,46}):\s+(.{1,150})$/
    );
    if (colonSpec?.[1] && KNOWN_SPEC_KEY_PATTERN.test(colonSpec[1].trim())) {
      continue;
    }

    // Explicit bullet marker (•, -, *, ✓, ✔, ▸, ►)
    if (/^[•\-*✓✔▸►]\s+/.test(cleaned)) {
      const bulletText = fixConsecutiveDuplicateWords(
        cleaned.replace(/^[•\-*✓✔▸►]\s+/, "").trim()
      );
      if (bulletText.length >= 3) {
        descBlocks.push(`- ${bulletText}`);
      }
      continue;
    }

    // Inside "## Key Features" / "## What's Included": treat every clean line as a feature bullet
    if (inFeatureSection) {
      const featureText = fixConsecutiveDuplicateWords(cleaned);
      if (featureText.length >= 3 && featureText.length <= 460) {
        descBlocks.push(`- ${featureText}`);
      }
      continue;
    }

    // Compact paste mode (no explicit Description/Features headings):
    // ignore random short UI fragments or lines that look like catalog upsell items
    if (!hasExplicitAnchor) {
      if (EXPLICIT_DETAILS_HEADING_PATTERN.test(cleaned)) continue;
      if (cleaned.length < 24 && !/[.!?]$/.test(cleaned)) continue;
    }

    // Standard narrative paragraph (auto-split giant 430+ char walls of text into 2 paragraphs)
    descBlocks.push(...splitLongNarrativeParagraph(cleaned));
  }

  // Assemble cleanly: keep consecutive bullets tight, space paragraphs & headings nicely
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

  return assembled.join("").trim().slice(0, 6000);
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
  const nonEmptyLines = rawLines.map((l) => l.trim()).filter(Boolean);

  // 1. Extract Technical Specifications first (gives us verified Brand Name & OEM Part #)
  const specifications = extractSpecifications(rawLines);
  const specBrand =
    specifications["Brand Name"] ??
    specifications["Brand"] ??
    specifications["Manufacturer"] ??
    specifications["Make"] ??
    null;

  // 2. Identify the true Product Title (ignoring breadcrumbs & page chrome)
  const { title } = extractProductTitle(nonEmptyLines, params.brands, specBrand);

  // 3. Extract Regular & Sale Price cleanly (stripping screen-reader duplicate echoes)
  const { priceDollars: rawPrice, salePriceDollars: rawSale } =
    extractPricesFromLines(nonEmptyLines);
  const adjust = (n: number) =>
    n > 0 && params.priceAdjustPercent !== 0
      ? Number(Math.max(0, n * (1 + params.priceAdjustPercent / 100)).toFixed(2))
      : Number(n.toFixed(2));
  const priceDollars = adjust(rawPrice);
  const salePriceDollars =
    rawSale != null && rawSale < rawPrice ? adjust(rawSale) : null;

  // 4. Extract SKU & MPN
  const { sku: detectedSku, mpn: detectedMpn } = extractSkuAndMpn(
    nonEmptyLines,
    title,
    specifications
  );

  // 5. Build clean, anchored, structured Product Description
  const structuredDescription = buildStructuredDescription({
    rawLines,
    title,
  });
  const shortDescription = buildCleanShortDescription(
    structuredDescription || title
  ).slice(0, 260);

  // 6. Match Brand, Department, Category, Shipping Class & Compatible Models
  const brandSlug = matchBrandSlug(
    specBrand,
    title,
    params.brands,
    structuredDescription || shortDescription,
    params.departmentTarget
  );

  const autoCond =
    params.departmentTarget === "auto"
      ? detectUsedConditionSignal(title, specifications) ??
        params.defaultCondition
      : params.defaultCondition;

  const inferred = inferCategoryAndShipping(
    title,
    structuredDescription,
    autoCond,
    params.categories,
    priceDollars,
    brandSlug
  );
  const { categorySlug, shippingClass, condition } = applyDepartmentOverride(
    inferred,
    params.departmentTarget,
    params.categories,
    autoCond
  );

  const rawCleanMpn = extractCleanOemMpn({
    rawMpn: detectedMpn,
    rawSku: detectedSku,
    title,
  });
  const skuDept =
    categorySlug === "replacement-engines"
      ? "engines"
      : [
            "zero-turn-riding",
            "zero-turn-mowers",
            "riding-mowers",
            "walk-behind-mowers",
            "used-equipment",
            "lawn-mowers",
          ].includes(categorySlug.toLowerCase())
        ? condition === "new"
          ? "new-mowers"
          : "used-mowers"
        : condition === "new"
          ? "new-parts"
          : "used-parts";

  const { sku: finalSku, mpn: finalMpn } = generateTurfcraftSku({
    department: skuDept,
    brandSlug,
    mpn: rawCleanMpn,
    title,
    seed: `${slugify(title)}-${rawCleanMpn}`,
  });
  const enrichedSpecifications =
    categorySlug === "replacement-engines" || params.departmentTarget === "engines"
      ? extractEngineSpecifications(
          `${title}\n${params.rawText}`,
          specifications
        )
      : specifications;
  const compatibleModelSlugs = detectCompatibleModelSlugs({
    brandSlug,
    name: title,
    mpn: finalMpn,
    sku: finalSku,
    description: structuredDescription,
    specifications: enrichedSpecifications,
  });
  const crossReferenceMpns = extractCrossReferenceMpns({
    text: `${title}\n${params.rawText}`,
    specifications: enrichedSpecifications,
    primaryMpn: finalMpn,
  });
  const { usedYear, usedHours } = extractUsedYearAndHours({
    title,
    description: params.rawText,
    specifications: enrichedSpecifications,
  });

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
    mpn: finalMpn,
    brandSlug,
    brandNameDetected: specBrand,
    categorySlug,
    condition,
    status: params.defaultStatus,
    priceDollars,
    salePriceDollars,
    shippingClass,
    quantityOnHand: params.defaultStock,
    shortDescription,
    description: structuredDescription,
    specifications: enrichedSpecifications,
    imageUrls: cleanImages,
    compatibleModelSlugs,
    crossReferenceMpns,
    usedYear,
    usedHours,
  };
}
