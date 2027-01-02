import "server-only";
import dns from "node:dns/promises";
import net from "node:net";
import { slugify } from "@/lib/utils";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, ProductCondition, ShippingClass } from "@/types/database";

import {
  applySmartPriceAdjustment,
  detectCompatibleModelSlugs,
  detectUsedConditionSignal,
  extractCleanOemMpn,
  extractCrossReferenceMpns,
  extractEngineSpecifications,
  extractUsedYearAndHours,
  generateTurfcraftSku,
  matchSmartBrandSlug,
  type PriceRoundingMode,
} from "@/lib/admin/import-intelligence";
import { getStaticModelsBySlugs } from "@/lib/data/brand-models-catalog";
import { sanitizeProductSpecifications } from "@/lib/admin/spec-sanitizer";
import { inferPartTaxonomyFromTitle } from "@/lib/data/mower-parts-taxonomy";

export type ImportDepartmentTarget =
  | "auto"
  | "new-mowers"
  | "used-mowers"
  | "new-parts"
  | "used-parts"
  | "engines";

export interface CatalogBrandRef {
  id: string;
  name: string;
  slug: string;
}

export interface CatalogCategoryRef {
  id: string;
  name: string;
  slug: string;
}

export interface ExtractedProductDraft {
  sourceUrl: string;
  sourceHost: string;
  ok: boolean;
  blocked?: boolean;
  error?: string;
  extractionMethod?: "shopify-json" | "json-ld" | "open-graph";
  name: string;
  sku: string;
  mpn: string;
  brandSlug: string;
  brandNameDetected: string | null;
  categorySlug: string;
  partSystem?: string | null;
  partType?: string | null;
  condition: ProductCondition;
  status: "draft" | "published";
  priceDollars: number;
  salePriceDollars: number | null;
  shippingClass: ShippingClass;
  quantityOnHand: number;
  shortDescription: string;
  description: string;
  specifications: Record<string, string>;
  imageUrls: string[];
  compatibleModelSlugs?: string[];
  crossReferenceMpns?: string[];
  usedYear?: number | null;
  usedHours?: number | null;
  existingProduct?: { id: string; name: string; slug: string } | null;
  aiClassified?: boolean;
}

const FETCH_TIMEOUT_MS = 12_000;
const MAX_HTML_BYTES = 4 * 1024 * 1024; // 4 MB
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

const BROWSER_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const ALLOWED_IMAGE_MIME = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/jpg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
]);

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b !== undefined && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b !== undefined && b >= 64 && b <= 127) return true; // CGNAT
  if (a !== undefined && a >= 224) return true; // Multicast / reserved
  return false;
}

function isPrivateIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::1" || normalized === "::") return true;
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true;
  if (normalized.startsWith("fe80")) return true;
  if (normalized.startsWith("::ffff:")) {
    const v4 = normalized.slice("::ffff:".length);
    if (net.isIPv4(v4)) return isPrivateIpv4(v4);
  }
  return false;
}

function isBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) return isPrivateIpv4(ip);
  if (net.isIPv6(ip)) return isPrivateIpv6(ip);
  return true;
}

/**
 * Validates that a remote URL is a safe public HTTP(S) target (blocks SSRF to
 * localhost, internal networks, and cloud metadata IPs).
 */
export async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error("Invalid URL format.");
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Only http:// and https:// URLs are supported.");
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new Error("Private or local network URLs are not allowed.");
  }

  if (net.isIP(host)) {
    if (isBlockedIp(host)) {
      throw new Error("Private IP addresses are not allowed.");
    }
    return parsed;
  }

  const records = await dns.lookup(host, { all: true }).catch(() => []);
  if (records.length === 0) {
    throw new Error("Could not resolve domain name.");
  }
  for (const rec of records) {
    if (isBlockedIp(rec.address)) {
      throw new Error("URL resolves to a restricted private network address.");
    }
  }

  return parsed;
}

async function fetchTextSafe(
  url: string,
  accept: string
): Promise<{ status: number; finalUrl: string; text: string; contentType: string }> {
  await assertSafePublicUrl(url);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": BROWSER_USER_AGENT,
        Accept: accept,
        "Accept-Language": "en-US,en;q=0.9",
      },
    });

    if (res.url && res.url !== url) {
      await assertSafePublicUrl(res.url);
    }

    const reader = res.body?.getReader();
    if (!reader) {
      return {
        status: res.status,
        finalUrl: res.url || url,
        text: "",
        contentType: res.headers.get("content-type") ?? "",
      };
    }

    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > MAX_HTML_BYTES) {
        reader.cancel().catch(() => {});
        break;
      }
      chunks.push(value);
    }

    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }

    return {
      status: res.status,
      finalUrl: res.url || url,
      text: new TextDecoder("utf-8", { fatal: false }).decode(merged),
      contentType: res.headers.get("content-type") ?? "",
    };
  } finally {
    clearTimeout(timer);
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&ndash;/gi, "–")
    .replace(/&mdash;/gi, "—")
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) ? String.fromCharCode(code) : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCharCode(code) : "";
    });
}

function stripHtmlToText(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function resolveUrl(candidate: string, base: string): string | null {
  const cleaned = candidate.trim();
  if (!cleaned || cleaned.startsWith("data:")) return null;
  try {
    const u = new URL(cleaned, base);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.toString();
  } catch {
    return null;
  }
}

function dedupeImageUrls(urls: Array<string | null | undefined>, base: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of urls) {
    if (!raw) continue;
    const resolved = resolveUrl(raw, base);
    if (!resolved) continue;
    if (/sprite|favicon|logo-small|pixel|tracking|1x1|\.svg(\?|$)/i.test(resolved)) {
      continue;
    }
    if (!seen.has(resolved)) {
      seen.add(resolved);
      out.push(resolved);
      if (out.length >= 6) break;
    }
  }
  return out;
}

function isBotChallengePage(status: number, html: string): boolean {
  const sample = html.slice(0, 12_000).toLowerCase();
  if (
    sample.includes("cf-browser-verification") ||
    sample.includes("attention required! | cloudflare") ||
    sample.includes("just a moment...") ||
    sample.includes("verify you are human") ||
    sample.includes("px-captcha") ||
    sample.includes("datadome") ||
    sample.includes("robot check") ||
    sample.includes("access denied")
  ) {
    return true;
  }
  return status === 403 || status === 429 || status === 503;
}

function parsePriceValue(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) {
    return Number(raw.toFixed(2));
  }
  if (typeof raw !== "string") return null;
  const match = raw.replace(/,/g, "").match(/(\d+(?:\.\d{1,2})?)/);
  if (!match) return null;
  const val = Number(match[1]);
  return Number.isFinite(val) && val >= 0 ? Number(val.toFixed(2)) : null;
}

function collectJsonLdProducts(node: unknown, acc: Record<string, unknown>[]) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) collectJsonLdProducts(item, acc);
    return;
  }
  const obj = node as Record<string, unknown>;
  const rawType = obj["@type"];
  const types = Array.isArray(rawType)
    ? rawType.map(String)
    : rawType
      ? [String(rawType)]
      : [];
  if (
    types.some(
      (t) =>
        t.toLowerCase() === "product" ||
        t.toLowerCase() === "productgroup" ||
        t.toLowerCase().endsWith("/product")
    )
  ) {
    acc.push(obj);
  }
  if (obj["@graph"]) collectJsonLdProducts(obj["@graph"], acc);
  if (obj.mainEntity) collectJsonLdProducts(obj.mainEntity, acc);
}

function extractImagesFromJsonLd(raw: unknown): string[] {
  if (!raw) return [];
  if (typeof raw === "string") return [raw];
  if (Array.isArray(raw)) {
    return raw.flatMap((item) => extractImagesFromJsonLd(item));
  }
  if (typeof raw === "object") {
    const o = raw as Record<string, unknown>;
    const candidate = o.url ?? o.contentUrl;
    return typeof candidate === "string" ? [candidate] : [];
  }
  return [];
}

function extractMetaContent(html: string, attrName: string, attrValue: string): string | null {
  const escaped = attrValue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(
      `<meta[^>]+${attrName}=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
      "i"
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+${attrName}=["']${escaped}["']`,
      "i"
    ),
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1]) return decodeHtmlEntities(m[1]).trim();
  }
  return null;
}

function extractSpecPairsFromHtml(html: string): Record<string, string> {
  const specs: Record<string, string> = {};
  const addSpec = (rawKey: string, rawVal: string) => {
    if (Object.keys(specs).length >= 16) return;
    const key = stripHtmlToText(rawKey)
      .replace(/\s+/g, " ")
      .replace(/:$/, "")
      .trim();
    const val = stripHtmlToText(rawVal).replace(/\s+/g, " ").trim();
    if (
      key.length >= 2 &&
      key.length <= 52 &&
      val.length >= 1 &&
      val.length <= 160 &&
      !/^(specifications?|overview|description|features?)$/i.test(key) &&
      !specs[key]
    ) {
      specs[key] = val;
    }
  };

  // 1. Standard HTML tables: <tr><th>Key</th><td>Val</td></tr> or <tr><td>Key</td><td>Val</td></tr>
  const rowRegex =
    /<tr[^>]*>\s*<t[hd][^>]*>([\s\S]*?)<\/t[hd]>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<\/tr>/gi;
  let m: RegExpExecArray | null;
  while ((m = rowRegex.exec(html)) !== null) {
    addSpec(m[1] ?? "", m[2] ?? "");
  }

  // 2. Definition lists: <dt>Key</dt><dd>Val</dd>
  const dlRegex = /<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/gi;
  while ((m = dlRegex.exec(html)) !== null) {
    addSpec(m[1] ?? "", m[2] ?? "");
  }

  // 3. Key-value list items inside a Specifications section: <li><strong>Engine:</strong> Kawasaki...</li>
  if (Object.keys(specs).length === 0) {
    const specSectionMatch = html.match(
      /<h[1-6][^>]*>[\s\S]*?specifications?[\s\S]*?<\/h[1-6]>([\s\S]{0,6000})/i
    );
    const scope = specSectionMatch?.[1] ?? html;
    const liKvRegex =
      /<li[^>]*>\s*(?:<strong[^>]*>|<b[^>]*>)([^<:]{2,48}):?(?:<\/strong>|<\/b>)\s*:?\s*([\s\S]{1,160}?)<\/li>/gi;
    while ((m = liKvRegex.exec(scope)) !== null) {
      addSpec(m[1] ?? "", m[2] ?? "");
    }
  }

  return specs;
}

function cleanInlineSpaces(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim();
}

/**
 * Converts partner product HTML (Shopify body_html, WooCommerce description, etc.)
 * into clean, well-organized structured text with `## Headings`, `- Bullets`,
 * and crisp paragraphs—while stripping out spec tables that already live in
 * `specifications`.
 */
function htmlToStructuredDescription(
  rawHtml: string,
  productTitle: string,
  hasExtractedSpecs: boolean
): string {
  if (!rawHtml) return "";

  let html = rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "");

  // Remove HTML spec tables (and definition lists) so they don't duplicate raw text at the bottom
  if (hasExtractedSpecs) {
    html = html
      .replace(/<table[\s\S]*?<\/table>/gi, "\n")
      .replace(/<dl[\s\S]*?<\/dl>/gi, "\n");
  }

  // Normalize block elements into structured markers before stripping remaining tags
  const blocks: string[] = [];
  const tokenRegex =
    /<(h[1-6]|p|li|div)[^>]*>([\s\S]*?)<\/\1>/gi;

  // Check if HTML actually contains structured tags
  const hasBlockTags = /<(h[1-6]|p|li|ul|ol)\b/i.test(html);
  if (!hasBlockTags) {
    const plain = stripHtmlToText(html);
    return plain
      .split(/\n{2,}/)
      .map((para) => cleanInlineSpaces(para))
      .filter(Boolean)
      .join("\n\n");
  }

  // Extract headings, list items, and paragraphs in document order
  const linearHtml = html
    .replace(/<(h[1-6])[^>]*>([\s\S]*?)<\/\1>/gi, (_, _tag, inner) => {
      const txt = cleanInlineSpaces(stripHtmlToText(inner));
      if (!txt) return "\n";
      return `\n\n__HEADING__${txt}\n\n`;
    })
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, inner) => {
      const txt = cleanInlineSpaces(stripHtmlToText(inner));
      if (!txt) return "\n";
      return `\n__BULLET__${txt}\n`;
    })
    .replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, (_, inner) => {
      const txt = cleanInlineSpaces(stripHtmlToText(inner));
      if (!txt) return "\n";
      return `\n\n${txt}\n\n`;
    })
    .replace(/<br\s*\/?>/gi, "\n");

  // Keep reference to tokenRegex unused warning clean by using linearHtml cleanly
  void tokenRegex;

  const stripped = stripHtmlToText(linearHtml);
  const titleNorm = productTitle.toLowerCase().replace(/[^a-z0-9]/g, "");

  const rawLines = stripped.split(/\n+/);
  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i]?.trim();
    if (!line) continue;

    if (line.startsWith("__HEADING__")) {
      const heading = cleanInlineSpaces(line.slice("__HEADING__".length));
      if (!heading) continue;
      // Drop a leading H1/H2 that just repeats the product title verbatim
      if (
        blocks.length === 0 &&
        heading.toLowerCase().replace(/[^a-z0-9]/g, "") === titleNorm
      ) {
        continue;
      }
      // Drop an orphaned "Specifications" heading if the table below it was moved to Technical Specifications
      if (hasExtractedSpecs && /^specifications?$/i.test(heading)) {
        continue;
      }
      blocks.push(`## ${heading}`);
    } else if (line.startsWith("__BULLET__")) {
      const bullet = cleanInlineSpaces(line.slice("__BULLET__".length));
      if (bullet) blocks.push(`- ${bullet}`);
    } else {
      const para = cleanInlineSpaces(line);
      if (!para) continue;
      if (
        blocks.length === 0 &&
        para.toLowerCase().replace(/[^a-z0-9]/g, "") === titleNorm
      ) {
        continue;
      }
      // Skip bare trailing factory code strings (single all-caps alphanumeric token 12+ chars)
      if (/^[A-Z0-9]{12,}$/.test(para)) continue;
      blocks.push(para);
    }
  }

  // Group consecutive bullets with single newlines and separate sections with double newlines
  const output: string[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const curr = blocks[i]!;
    const prev = blocks[i - 1];
    if (i === 0) {
      output.push(curr);
    } else if (curr.startsWith("- ") && prev?.startsWith("- ")) {
      output.push(`\n${curr}`);
    } else {
      output.push(`\n\n${curr}`);
    }
  }

  return output.join("").trim();
}

export function buildCleanShortDescription(structuredDesc: string): string {
  const paragraphs = structuredDesc
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p && !p.startsWith("## ") && !p.startsWith("- "));
  const first = paragraphs[0] ?? structuredDesc.replace(/^##\s+/gm, "").trim();
  if (first.length <= 240) return first;
  const cut = first.slice(0, 237);
  const lastSpace = cut.lastIndexOf(" ");
  return `${lastSpace > 120 ? cut.slice(0, lastSpace) : cut}...`;
}

export function matchBrandSlug(
  detectedBrand: string | null,
  title: string,
  brands: CatalogBrandRef[],
  description = "",
  departmentTarget?: ImportDepartmentTarget
): string {
  return matchSmartBrandSlug({
    detectedBrand,
    title,
    description,
    departmentTarget,
    brands,
  });
}

const ENGINE_BRAND_SLUGS_SET = new Set([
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

export function inferCategoryAndShipping(
  title: string,
  description: string,
  condition: ProductCondition,
  categories: CatalogCategoryRef[],
  priceDollars = 0,
  brandSlug = "",
  sourceUrl = "",
  specifications: Record<string, string> = {}
): { categorySlug: string; shippingClass: ShippingClass } {
  const titleLower = title.toLowerCase();
  const urlLower = sourceUrl.toLowerCase();
  const specsText = Object.entries(specifications)
    .map(([k, v]) => `${k} ${v}`)
    .join(" ")
    .toLowerCase();
  const descHead = description.slice(0, 700).toLowerCase();
  const text = `${titleLower} ${descHead}`.toLowerCase();
  const hasCat = (slug: string) => categories.some((c) => c.slug === slug);

  // 0. Non-mower power equipment & standalone attachments (generators, snow blowers, tillers, debris loaders, enclosures)
  if (
    /\b(inverter\s+generator|portable\s+generator|generator|pressure\s+washer|leaf\s+blower|backpack\s+blower|debris\s+loader|string\s+trimmer|hedge\s+trimmer|chainsaw|edger|snow\s*blower|snow\s*thrower|driftbuster|winter\s+enclosure|cab\s+enclosure|tiller|rototiller|aerator|dethatcher|stump\s+grinder|wood\s+chipper|log\s+splitter)\b/.test(
      titleLower
    ) &&
    !/\bmower\b/.test(titleLower)
  ) {
    const isAttachment =
      /\b(driftbuster|winter\s+enclosure|cab\s+enclosure|snow\s*blower|snow\s*thrower|for\s+tractors|for\s+700|for\s+900)\b/.test(
        titleLower
      );
    return {
      categorySlug:
        isAttachment && hasCat("attachments")
          ? "attachments"
          : hasCat("accessories")
            ? "accessories"
            : hasCat("attachments")
              ? "attachments"
              : categories[0]?.slug ?? "",
      shippingClass: priceDollars >= 800 ? "freight_ltl" : "parcel",
    };
  }

  // 1. Distinguish "part/accessory FOR a mower" vs "complete mower machine".
  //    CRITICAL: Words like "wheel" (rear-wheel drive), "battery & charger" (included with cordless mower),
  //    "blade" (dual-blade mower), "spring" (coil-over spring suspension), or "electric start" appear in
  //    COMPLETE MOWER titles — so NEVER let those turn a mower into a part!
  const titleExplicitlyPartForMower =
    /\b(for\s+(?:[a-z0-9-]+\s+){0,5}mower|fits\s+(?:[a-z0-9-]+\s+){0,5}mower|replaces\s+(?:oem|part)|replacement\s+(?:part|blade|belt|spindle|filter|tire|wheel|caster|clutch|pto|seat|starter|carburetor|deck|chute|cable|pulley|battery|charger)|oem\s+(?:part|blade|belt|spindle|filter|clutch|pulley|gasket|carburetor)|mulch(?:ing)?\s+kit|bagger(?:\s+kit)?|grass\s+catcher(?:\s+kit)?|deck\s+(?:rebuild|overhaul|belt|blade|spindle|baffle|shell|kit)|rebuild\s+kit|overhaul\s+kit|tune[- ]?up\s+kit|maintenance\s+kit|service\s+kit|striping\s+kit|hitch\s+kit|chute\s+blocker|mower\s+(?:blade|blades|belt|belts|spindle|spindles|cover|lift|jack|ramp|trailer|oil|tire|tires|wheel|wheels|caster|casters|seat|bag|chute|part|parts|battery|charger))\b/.test(
      titleLower
    );

  const titleWalkBehind =
    /\b(walk[- ]?behind|push\s+(?:lawn\s+)?mower|self[- ]?propelled(?:\s+lawn)?\s+mower|timemaster|turfmaster|turf\s+tracer|trimstar|pro[- ]?walk|commercial\s+21|commercial\s+30|fw15|fw25|fw35|fw45|wb700|hydrocut|wide[- ]?area\s+mower|reel\s+mower|recycler|super\s+recycler)\b/.test(
      titleLower
    );

  const titleRidingTractor =
    /\b(riding\s+(?:lawn\s+)?(?:mower|tractor)|lawn\s+tractor|garden\s+tractor|select\s+series|enduro\s+series)\b/.test(
      titleLower
    );

  const titleFrontMountOrSpecialty =
    /\b(front[- ]?mount(?:\s+mower)?|procut\s*s|out[- ]?front\s+mower|remote[- ]?control\s+mower|slope\s+mower|robotic\s+mower|flail\s+mower|brush\s+mower|finish\s+mower|frc7|talon\s+r\/c)\b/.test(
      titleLower
    );

  const titleZeroTurnOrStandOn =
    /\b(zero[- ]?turn|z[- ]?trak|lazer\s+z|timecutter|ultima\s+zt|isx\s*\d+|is\s*\d{3,4}z?|raptor|super\s+z|super\s+s|super\s+104|fas\s*trak|dash\s*xd?|x[- ]?ride|surfer\s+pro|pro[- ]?turn|maverick|rebel|renegade|rogue|turf\s+tiger|cheetah|tiger\s+cat|liberty\s+z|freedom\s+z|patriot|v[- ]?ride|stand[- ]?on(?:\s+(?:commercial\s+)?(?:lawn\s+)?mower)?|stander|pro[- ]?stance|vantage|vertex|revolt|srs\s*z?\d\w*|z[- ]?force|pro\s+z\s+\d+|apex\s+\d+|ikon\s+\d+|zenith\s+\d+|zt\d{4}|zs\d{4}|300r|300s|400s|500s)\b/.test(
      titleLower
    );

  const titleMentionsCompleteMower =
    /\b(lawn\s+mower|commercial\s+(?:lawn\s+)?mower|electric\s+(?:lawn\s+)?mower|cordless\s+(?:lawn\s+)?mower|gas\s+(?:lawn\s+)?mower|battery\s+(?:lawn\s+)?mower|zero[- ]?turn\s+mower|walk[- ]?behind\s+mower|stand[- ]?on\s+mower|front[- ]?mount\s+mower|riding\s+mower|push\s+mower)\b/.test(
      titleLower
    );

  const titleIsStandalonePartOnly =
    !titleMentionsCompleteMower &&
    !titleWalkBehind &&
    !titleRidingTractor &&
    !titleZeroTurnOrStandOn &&
    !titleFrontMountOrSpecialty &&
    /\b(blade(?:s)?|spindle(?:s)?|belt(?:s)?|pulley(?:s)?|idler|filter(?:s)?|tune[- ]?up|spark\s+plug|carburetor|clutch|pto|transaxle|wheel\s+motor|drive\s+pump|tire(?:s)?|caster(?:s)?|rim(?:s)?|battery\s+pack|charger|solenoid|ignition\s+coil|gasket(?:s)?|cable|muffler|seal|fuel\s+pump|starter\s+motor|recoil\s+starter|o[- ]?ring|bearing(?:s)?|bushing(?:s)?|switch|relay|harness)\b/.test(
      titleLower
    );

  // Also treat explicit part phrases in title like "Exmark Lazer Z 60\" Deck Belt" as parts (unless high-ticket complete mower)
  const titleEndsInPartNoun =
    /\b(blade|blades|belt|belts|spindle|spindles|pulley|idler|filter|filters|carburetor|clutch|transaxle|wheel\s+motor|tire|tires|caster|seat\s+kit|seat\s+cover|mulch\s+kit|bagger|baffle|chute|kit|gasket|coil|starter|solenoid|muffler|cable|switch|harness|battery|charger)\s*(?:\([^)]*\))?$/i.test(
      titleLower
    );

  const isPartByTitle =
    titleExplicitlyPartForMower ||
    titleIsStandalonePartOnly ||
    (titleEndsInPartNoun && !(priceDollars >= 900 && titleMentionsCompleteMower));

  // Model-catalog fallback: if title matches a known model from our 1,835 mower models
  // AND is not a part AND is priced >= $500 (or has a cutting deck size like 42"/54"/60"),
  // use that model's exact equipmentType!
  let catalogMowerType: "Zero-Turn Mower" | "Riding Lawn Tractor" | "Walk-Behind Mower" | null =
    null;
  if (!isPartByTitle && brandSlug) {
    const hasDeckOrMowerPrice =
      priceDollars >= 500 ||
      /\b(21|22|30|32|34|36|38|42|44|46|48|50|52|54|60|61|66|72|104)\s*(?:"|”|''|-?in(?:ch)?)\b/i.test(
        titleLower
      );
    if (hasDeckOrMowerPrice) {
      const matchedSlugs = detectCompatibleModelSlugs({
        brandSlug,
        name: title,
      });
      const matchedModels = getStaticModelsBySlugs(matchedSlugs);
      const firstMowerModel = matchedModels.find(
        (m) => m.equipmentType !== "Small Engine"
      );
      if (firstMowerModel && firstMowerModel.equipmentType !== "Small Engine") {
        catalogMowerType = firstMowerModel.equipmentType;
      }
    }
  }

  // URL path & spec-sheet mower signals (catches cryptic dealer titles like "GRASSHOPPER 226V61" or "GRASSHOPPER 729BT")
  const urlIndicatesMower =
    /\/(zero[-_]?turn|walk[-_]?behind|riding[-_]?mower|front[-_]?mount|stand[-_]?on|lawn[-_]?mower|used[-_]?mower|mowers?)\b/i.test(
      urlLower
    ) && !/\/(parts?|blades?|belts?|filters?|spindles?|engines?|accessories?)\b/i.test(urlLower);

  const specsOrDescIndicateMower =
    /\b(zero[- ]?turn\s+mower|frontmount|midmount|walk[- ]?behind\s+mower|stand[- ]?on\s+mower|riding\s+(?:lawn\s+)?mower|lawn\s+tractor|cutting\s+width|mowing\s+deck|ground\s+speed|forward\s+speed)\b/.test(
      `${specsText} ${descHead}`
    ) &&
    !/\b(snow\s*blower|snow\s*thrower|generator|debris\s+loader|leaf\s+blower|tiller|enclosure)\b/.test(
      titleLower
    );

  const isCrateEngineTitle =
    !isPartByTitle &&
    /\b(crate\s+engine|replacement\s+engine|vertical\s+(?:shaft\s+)?engine|horizontal\s+(?:shaft\s+)?engine|small\s+engine|short\s+block|long\s+block|repower\s+kit|diesel\s+engine|v-?twin\s+engine|engine\s+assembly|gas\s+engine|command\s+pro\s+engine)\b/.test(
      titleLower
    );

  const highTicketMowerBrandMachine =
    !isPartByTitle &&
    !isCrateEngineTitle &&
    Boolean(brandSlug) &&
    !ENGINE_BRAND_SLUGS_SET.has(brandSlug) &&
    priceDollars >= 1800 &&
    !/\b(deck\s+only|powerfold\s+deck|pf\s+deck|complete\s+deck|mower\s+deck\b|snow|generator|loader|blower|tiller|enclosure|bagger|mulch|cab|spreader|sprayer|trailer|transaxle)\b/.test(
      titleLower
    );

  const isCompleteMower =
    !isPartByTitle &&
    !isCrateEngineTitle &&
    (titleWalkBehind ||
      titleRidingTractor ||
      titleFrontMountOrSpecialty ||
      titleZeroTurnOrStandOn ||
      titleMentionsCompleteMower ||
      catalogMowerType !== null ||
      urlIndicatesMower ||
      (specsOrDescIndicateMower && priceDollars >= 350) ||
      highTicketMowerBrandMachine);

  if (isCompleteMower) {
    if (condition !== "new" && hasCat("used-equipment")) {
      return { categorySlug: "used-equipment", shippingClass: "freight_ltl" };
    }
    if (
      (titleWalkBehind || catalogMowerType === "Walk-Behind Mower") &&
      hasCat("walk-behind-mowers")
    ) {
      return { categorySlug: "walk-behind-mowers", shippingClass: "freight_ltl" };
    }
    if (
      (titleRidingTractor || catalogMowerType === "Riding Lawn Tractor") &&
      hasCat("riding-mowers")
    ) {
      return { categorySlug: "riding-mowers", shippingClass: "freight_ltl" };
    }
    if (titleFrontMountOrSpecialty && hasCat("lawn-mowers")) {
      return { categorySlug: "lawn-mowers", shippingClass: "freight_ltl" };
    }
    return {
      categorySlug: hasCat("zero-turn-mowers")
        ? "zero-turn-mowers"
        : hasCat("lawn-mowers")
          ? "lawn-mowers"
          : categories[0]?.slug ?? "",
      shippingClass: "freight_ltl",
    };
  }

  // 2. Crate / Replacement Engines (only when NOT a complete mower and NOT a small tune-up part)
  const isCrateEngine =
    !isPartByTitle &&
    /\b(crate\s+engine|replacement\s+engine|vertical\s+shaft\s+engine|horizontal\s+shaft\s+engine|small\s+engine|short\s+block|long\s+block|repower\s+kit|diesel\s+engine|v-?twin\s+engine|engine\s+assembly|gas\s+engine|kawasaki\s+(?:fx|fs|fr|fj)\d+|kohler\s+(?:command\s+pro|confidant|courage|7000|kt\d+|ch\d+|cv\d+).*engine|vanguard.*engine|honda\s+(?:gx|gcv|gxv)\d+|predator\s+(?:212|301|420|670)|kubota\s+(?:d\d{3,4}|z\d{3})|yanmar.*engine|loncin.*engine|subaru\s*\/?\s*robin.*engine|tecumseh.*engine|onan.*engine)\b/.test(
      titleLower
    );

  if (isCrateEngine) {
    return {
      categorySlug: hasCat("replacement-engines")
        ? "replacement-engines"
        : hasCat("mower-engine-parts")
          ? "mower-engine-parts"
          : categories[0]?.slug ?? "",
      shippingClass: "freight_ltl",
    };
  }

  // 3. OEM Parts & Accessories (check title first, then opening description)
  if (
    /\b(blade|spindle|deck\s+kit|deck\s+rebuild|deck\s+shell)\b/.test(titleLower) &&
    hasCat("blades-spindles")
  ) {
    return { categorySlug: "blades-spindles", shippingClass: "parcel" };
  }
  if (
    /\b(belt|pulley|idler|clutch|pto)\b/.test(titleLower) &&
    hasCat("belts-pulleys")
  ) {
    return { categorySlug: "belts-pulleys", shippingClass: "parcel" };
  }
  if (
    /\b(filter|tune[- ]?up|spark\s+plug|oil\s+kit|air\s+filter|fuel\s+filter|maintenance\s+kit)\b/.test(
      titleLower
    ) &&
    hasCat("filters-tune-up")
  ) {
    return { categorySlug: "filters-tune-up", shippingClass: "parcel" };
  }
  if (
    /\b(hydro|transaxle|hydraulic|drive\s+pump|wheel\s+motor|axle)\b/.test(
      titleLower
    ) &&
    hasCat("drivetrain-transaxles")
  ) {
    return { categorySlug: "drivetrain-transaxles", shippingClass: "parcel" };
  }
  if (
    /\b(tire|wheel|caster|rim)\b/.test(titleLower) &&
    hasCat("tires-wheels")
  ) {
    return { categorySlug: "tires-wheels", shippingClass: "parcel" };
  }
  if (
    /\b(battery|charger|lithium|56v|60v|80v|agm)\b/.test(titleLower) &&
    hasCat("batteries")
  ) {
    return { categorySlug: "batteries", shippingClass: "parcel" };
  }
  if (
    /\b(mulch|bagger|attachment|striping|baffle|hitch|chute|catcher)\b/.test(
      titleLower
    ) &&
    hasCat("attachments")
  ) {
    return { categorySlug: "attachments", shippingClass: "parcel" };
  }

  // Fallback on combined text if title was very brief
  if (/\b(blade|spindle|deck\s+rebuild)\b/.test(text) && hasCat("blades-spindles")) {
    return { categorySlug: "blades-spindles", shippingClass: "parcel" };
  }
  if (/\b(belt|pulley|idler|pto\s+clutch)\b/.test(text) && hasCat("belts-pulleys")) {
    return { categorySlug: "belts-pulleys", shippingClass: "parcel" };
  }
  if (/\b(filter|tune[- ]?up|spark\s+plug)\b/.test(text) && hasCat("filters-tune-up")) {
    return { categorySlug: "filters-tune-up", shippingClass: "parcel" };
  }
  if (/\b(transaxle|hydro-gear|wheel\s+motor)\b/.test(text) && hasCat("drivetrain-transaxles")) {
    return { categorySlug: "drivetrain-transaxles", shippingClass: "parcel" };
  }
  if (/\b(tire|caster|rim)\b/.test(text) && hasCat("tires-wheels")) {
    return { categorySlug: "tires-wheels", shippingClass: "parcel" };
  }
  if (/\b(mulch\s+kit|bagger|striping\s+kit)\b/.test(text) && hasCat("attachments")) {
    return { categorySlug: "attachments", shippingClass: "parcel" };
  }

  return {
    categorySlug: hasCat("mower-engine-parts")
      ? "mower-engine-parts"
      : categories[0]?.slug ?? "",
    shippingClass: "parcel",
  };
}

function applyPriceAdjustment(
  price: number,
  adjustPercent: number,
  rounding: PriceRoundingMode = "exact"
): number {
  return applySmartPriceAdjustment(price, adjustPercent, rounding);
}

export function generateFallbackSku(brandSlug: string, name: string, sourceUrl: string): string {
  const brandCode = (brandSlug || "TC")
    .replace(/[^a-z0-9]/gi, "")
    .slice(0, 3)
    .toUpperCase();
  const titleCode = slugify(name)
    .replace(/-/g, "")
    .slice(0, 5)
    .toUpperCase();
  let hash = 0;
  for (let i = 0; i < sourceUrl.length; i++) {
    hash = (hash * 31 + sourceUrl.charCodeAt(i)) >>> 0;
  }
  const suffix = (hash % 9000 + 1000).toString();
  return `TC-${brandCode || "IMP"}-${titleCode || "ITEM"}-${suffix}`;
}

async function tryShopifyJson(
  parsedUrl: URL
): Promise<{
  name: string;
  sku: string;
  mpn: string;
  brand: string | null;
  price: number;
  compareAtPrice: number | null;
  description: string;
  shortDescription: string;
  specifications: Record<string, string>;
  images: string[];
} | null> {
  const match = parsedUrl.pathname.match(/\/products\/([^/?#]+?)(?:\.json)?\/?$/i);
  if (!match?.[1]) return null;

  const jsonUrl = `${parsedUrl.origin}/products/${match[1]}.json`;
  try {
    const res = await fetchTextSafe(jsonUrl, "application/json");
    if (res.status !== 200 || !res.contentType.includes("json")) return null;
    const data = JSON.parse(res.text) as {
      product?: {
        title?: string;
        vendor?: string;
        body_html?: string;
        variants?: Array<{
          sku?: string;
          price?: string | number;
          compare_at_price?: string | number | null;
        }>;
        images?: Array<{ src?: string }>;
        image?: { src?: string };
      };
    };
    const p = data.product;
    if (!p?.title) return null;

    const firstVariant = p.variants?.[0];
    const basePrice = parsePriceValue(firstVariant?.price) ?? 0;
    const compareAt = parsePriceValue(firstVariant?.compare_at_price);
    const hasSale = compareAt != null && compareAt > basePrice && basePrice > 0;

    const rawImages = [
      ...(p.images ?? []).map((img) => img.src),
      p.image?.src,
    ];

    const bodyHtml = p.body_html ?? "";
    const specs = extractSpecPairsFromHtml(bodyHtml);
    const structuredDesc = htmlToStructuredDescription(
      bodyHtml,
      p.title.trim(),
      Object.keys(specs).length > 0
    );

    return {
      name: p.title.trim(),
      sku: (firstVariant?.sku ?? "").trim(),
      mpn: (firstVariant?.sku ?? "").trim(),
      brand: p.vendor?.trim() || null,
      price: hasSale ? compareAt : basePrice,
      compareAtPrice: hasSale ? basePrice : null,
      description: structuredDesc,
      shortDescription: buildCleanShortDescription(structuredDesc),
      specifications: specs,
      images: dedupeImageUrls(rawImages, parsedUrl.origin),
    };
  } catch {
    return null;
  }
}

export function applyDepartmentOverride(
  inferred: { categorySlug: string; shippingClass: ShippingClass },
  target: ImportDepartmentTarget,
  categories: CatalogCategoryRef[],
  defaultCondition: ProductCondition
): {
  categorySlug: string;
  shippingClass: ShippingClass;
  condition: ProductCondition;
} {
  const hasCat = (slug: string) => categories.some((c) => c.slug === slug);
  const mowerCats = new Set([
    "zero-turn-mowers",
    "riding-mowers",
    "walk-behind-mowers",
    "lawn-mowers",
    "used-equipment",
  ]);

  if (target === "auto") {
    return { ...inferred, condition: defaultCondition };
  }

  if (target === "new-mowers") {
    const keepMowerCat =
      mowerCats.has(inferred.categorySlug) &&
      inferred.categorySlug !== "used-equipment"
        ? inferred.categorySlug
        : hasCat("zero-turn-mowers")
          ? "zero-turn-mowers"
          : hasCat("lawn-mowers")
            ? "lawn-mowers"
            : inferred.categorySlug;
    return {
      categorySlug: keepMowerCat,
      shippingClass: "freight_ltl",
      condition: "new",
    };
  }

  if (target === "used-mowers") {
    const cat = hasCat("used-equipment")
      ? "used-equipment"
      : mowerCats.has(inferred.categorySlug)
        ? inferred.categorySlug
        : hasCat("zero-turn-mowers")
          ? "zero-turn-mowers"
          : inferred.categorySlug;
    return {
      categorySlug: cat,
      shippingClass: "freight_ltl",
      condition: "used",
    };
  }

  if (target === "engines") {
    const cat = hasCat("replacement-engines")
      ? "replacement-engines"
      : hasCat("mower-engine-parts")
        ? "mower-engine-parts"
        : inferred.categorySlug;
    return {
      categorySlug: cat,
      shippingClass: cat === "replacement-engines" ? "freight_ltl" : "parcel",
      condition: defaultCondition,
    };
  }

  // new-parts or used-parts
  const keepPartCat = !mowerCats.has(inferred.categorySlug)
    ? inferred.categorySlug
    : hasCat("mower-engine-parts")
      ? "mower-engine-parts"
      : categories.find((c) => !mowerCats.has(c.slug))?.slug ??
        inferred.categorySlug;

  return {
    categorySlug: keepPartCat,
    shippingClass:
      keepPartCat === "replacement-engines" ? "freight_ltl" : "parcel",
    condition: target === "new-parts" ? "new" : "used",
  };
}

export async function extractProductFromUrl(
  rawUrl: string,
  options: {
    brands: CatalogBrandRef[];
    categories: CatalogCategoryRef[];
    departmentTarget?: ImportDepartmentTarget;
    defaultCondition: ProductCondition;
    defaultStatus: "draft" | "published";
    priceAdjustPercent: number;
    priceRounding?: PriceRoundingMode;
    defaultStock: number;
  }
): Promise<ExtractedProductDraft> {
  let parsedUrl: URL;
  try {
    parsedUrl = await assertSafePublicUrl(rawUrl);
  } catch (err) {
    return {
      sourceUrl: rawUrl,
      sourceHost: rawUrl,
      ok: false,
      error: err instanceof Error ? err.message : "Invalid URL.",
      name: "",
      sku: "",
      mpn: "",
      brandSlug: "",
      brandNameDetected: null,
      categorySlug: "",
      condition: options.defaultCondition,
      status: options.defaultStatus,
      priceDollars: 0,
      salePriceDollars: null,
      shippingClass: "parcel",
      quantityOnHand: options.defaultStock,
      shortDescription: "",
      description: "",
      specifications: {},
      imageUrls: [],
    };
  }

  const sourceHost = parsedUrl.hostname.replace(/^www\./, "");

  try {
    // Strategy 1: Native Shopify JSON endpoint (fastest & cleanest for Shopify partners)
    const shopify = await tryShopifyJson(parsedUrl);
    if (shopify) {
      const brandSlug = matchBrandSlug(
        shopify.brand,
        shopify.name,
        options.brands,
        shopify.description,
        options.departmentTarget
      );
      const cleanShopifySpecs = sanitizeProductSpecifications(
        shopify.specifications
      );
      const autoCond =
        (options.departmentTarget ?? "auto") === "auto"
          ? detectUsedConditionSignal(shopify.name, cleanShopifySpecs) ??
            options.defaultCondition
          : options.defaultCondition;
      const inferred = inferCategoryAndShipping(
        shopify.name,
        shopify.description,
        autoCond,
        options.categories,
        shopify.price,
        brandSlug,
        parsedUrl.toString(),
        cleanShopifySpecs
      );
      const { categorySlug, shippingClass, condition } =
        applyDepartmentOverride(
          inferred,
          options.departmentTarget ?? "auto",
          options.categories,
          autoCond
        );
      const adjustedPrice = applyPriceAdjustment(
        shopify.price,
        options.priceAdjustPercent,
        options.priceRounding
      );
      const adjustedSale =
        shopify.compareAtPrice != null
          ? applyPriceAdjustment(
              shopify.compareAtPrice,
              options.priceAdjustPercent,
              options.priceRounding
            )
          : null;
      const rawCleanMpn = extractCleanOemMpn({
        rawMpn: shopify.mpn,
        rawSku: shopify.sku,
        title: shopify.name,
      });
      const shopifyDept =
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
      const { sku, mpn: mpnValue } = generateTurfcraftSku({
        department: shopifyDept,
        brandSlug,
        mpn: rawCleanMpn,
        title: shopify.name,
        seed: parsedUrl.toString(),
      });
      const enrichedSpecs = sanitizeProductSpecifications(
        categorySlug === "replacement-engines" ||
          options.departmentTarget === "engines"
          ? extractEngineSpecifications(
              `${shopify.name}\n${shopify.description}`,
              cleanShopifySpecs
            )
          : cleanShopifySpecs
      );
      const isShopifyMower =
        shopifyDept === "new-mowers" || shopifyDept === "used-mowers";
      const inferredTax = inferPartTaxonomyFromTitle({
        name: shopify.name,
        categorySlug,
        isMower: isShopifyMower,
      });
      const compatibleModelSlugs = detectCompatibleModelSlugs({
        brandSlug,
        name: shopify.name,
        mpn: mpnValue,
        sku: sku.toUpperCase(),
        description: shopify.description,
        specifications: enrichedSpecs,
      });
      const crossReferenceMpns = extractCrossReferenceMpns({
        text: `${shopify.name}\n${shopify.description}`,
        specifications: enrichedSpecs,
        primaryMpn: mpnValue,
      });
      const { usedYear, usedHours } = extractUsedYearAndHours({
        title: shopify.name,
        description: shopify.description,
        specifications: enrichedSpecs,
      });

      return {
        sourceUrl: parsedUrl.toString(),
        sourceHost,
        ok: true,
        extractionMethod: "shopify-json",
        name: shopify.name,
        sku: sku.toUpperCase(),
        mpn: mpnValue,
        brandSlug,
        brandNameDetected: shopify.brand,
        categorySlug,
        partSystem: inferredTax.partSystem,
        partType: inferredTax.partType,
        condition,
        status: options.defaultStatus,
        priceDollars: adjustedPrice,
        salePriceDollars:
          adjustedSale != null && adjustedSale < adjustedPrice
            ? adjustedSale
            : null,
        shippingClass,
        quantityOnHand: options.defaultStock,
        shortDescription: shopify.shortDescription.slice(0, 260),
        description: shopify.description.slice(0, 4000),
        specifications: enrichedSpecs,
        imageUrls: shopify.images,
        compatibleModelSlugs,
        crossReferenceMpns,
        usedYear,
        usedHours,
      };
    }

    // Strategy 2 & 3: Fetch HTML and parse JSON-LD Product schema + Open Graph
    const res = await fetchTextSafe(
      parsedUrl.toString(),
      "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
    );

    if (isBotChallengePage(res.status, res.text)) {
      return {
        sourceUrl: parsedUrl.toString(),
        sourceHost,
        ok: false,
        blocked: true,
        error:
          "Blocked by site anti-bot / CAPTCHA protection. Use a partner CSV export or add this product manually.",
        name: "",
        sku: "",
        mpn: "",
        brandSlug: "",
        brandNameDetected: null,
        categorySlug: "",
        condition: options.defaultCondition,
        status: options.defaultStatus,
        priceDollars: 0,
        salePriceDollars: null,
        shippingClass: "parcel",
        quantityOnHand: options.defaultStock,
        shortDescription: "",
        description: "",
        specifications: {},
        imageUrls: [],
      };
    }

    if (res.status >= 400 || !res.text) {
      return {
        sourceUrl: parsedUrl.toString(),
        sourceHost,
        ok: false,
        error: `Partner page returned HTTP ${res.status}.`,
        name: "",
        sku: "",
        mpn: "",
        brandSlug: "",
        brandNameDetected: null,
        categorySlug: "",
        condition: options.defaultCondition,
        status: options.defaultStatus,
        priceDollars: 0,
        salePriceDollars: null,
        shippingClass: "parcel",
        quantityOnHand: options.defaultStock,
        shortDescription: "",
        description: "",
        specifications: {},
        imageUrls: [],
      };
    }

    const html = res.text;
    const jsonLdProducts: Record<string, unknown>[] = [];
    const scriptRe =
      /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    let scriptMatch: RegExpExecArray | null;
    while ((scriptMatch = scriptRe.exec(html)) !== null) {
      const rawJson = (scriptMatch[1] ?? "").trim();
      if (!rawJson) continue;
      try {
        const parsed = JSON.parse(rawJson);
        collectJsonLdProducts(parsed, jsonLdProducts);
      } catch {
        // Ignore malformed script blocks
      }
    }

    const ld = jsonLdProducts[0];
    let name = "";
    let description = "";
    let sku = "";
    let mpn = "";
    let detectedBrand: string | null = null;
    let price = 0;
    const rawImages: string[] = [];

    if (ld) {
      if (typeof ld.name === "string") name = decodeHtmlEntities(ld.name).trim();
      if (typeof ld.description === "string") {
        description = stripHtmlToText(ld.description);
      }
      if (typeof ld.sku === "string") sku = ld.sku.trim();
      if (typeof ld.mpn === "string") mpn = ld.mpn.trim();
      if (typeof ld.brand === "string") {
        detectedBrand = ld.brand.trim();
      } else if (ld.brand && typeof ld.brand === "object") {
        const bObj = ld.brand as Record<string, unknown>;
        if (typeof bObj.name === "string") detectedBrand = bObj.name.trim();
      }

      rawImages.push(...extractImagesFromJsonLd(ld.image));

      const rawOffers = ld.offers;
      const offerList = Array.isArray(rawOffers)
        ? rawOffers
        : rawOffers && typeof rawOffers === "object"
          ? [rawOffers]
          : [];
      for (const o of offerList) {
        if (!o || typeof o !== "object") continue;
        const offer = o as Record<string, unknown>;
        const candidate =
          parsePriceValue(offer.price) ??
          parsePriceValue(offer.lowPrice) ??
          parsePriceValue(
            (offer.priceSpecification as Record<string, unknown> | undefined)
              ?.price
          );
        if (candidate != null && candidate > 0) {
          price = candidate;
          break;
        }
      }
    }

    // Open Graph & HTML fallbacks to enrich missing fields
    const ogTitle = extractMetaContent(html, "property", "og:title");
    const ogDesc =
      extractMetaContent(html, "property", "og:description") ??
      extractMetaContent(html, "name", "description");
    const ogImage =
      extractMetaContent(html, "property", "og:image") ??
      extractMetaContent(html, "property", "og:image:secure_url") ??
      extractMetaContent(html, "name", "twitter:image");
    const ogPrice =
      extractMetaContent(html, "property", "product:price:amount") ??
      extractMetaContent(html, "property", "og:price:amount") ??
      extractMetaContent(html, "itemprop", "price");
    const ogBrand = extractMetaContent(html, "property", "product:brand");

    if (!name) {
      const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      name =
        ogTitle ||
        (h1Match?.[1] ? stripHtmlToText(h1Match[1]) : "") ||
        (titleMatch?.[1] ? stripHtmlToText(titleMatch[1]) : "");
    }
    if (!description && ogDesc) description = stripHtmlToText(ogDesc);
    if (!detectedBrand && ogBrand) detectedBrand = ogBrand;
    if (ogImage) rawImages.push(ogImage);

    if (price === 0 && ogPrice) {
      price = parsePriceValue(ogPrice) ?? 0;
    }

    if (!name || name.length < 3) {
      return {
        sourceUrl: parsedUrl.toString(),
        sourceHost,
        ok: false,
        error:
          "Could not detect product details on this page. Make sure the link points directly to a single product page.",
        name: "",
        sku: "",
        mpn: "",
        brandSlug: "",
        brandNameDetected: null,
        categorySlug: "",
        condition: options.defaultCondition,
        status: options.defaultStatus,
        priceDollars: 0,
        salePriceDollars: null,
        shippingClass: "parcel",
        quantityOnHand: options.defaultStock,
        shortDescription: "",
        description: "",
        specifications: {},
        imageUrls: [],
      };
    }

    const specs = extractSpecPairsFromHtml(html);
    const structuredDesc = htmlToStructuredDescription(
      description,
      name,
      Object.keys(specs).length > 0
    );
    const brandSlug = matchBrandSlug(
      detectedBrand,
      name,
      options.brands,
      structuredDesc || description,
      options.departmentTarget
    );
    const cleanHtmlSpecs = sanitizeProductSpecifications(specs);
    const autoCond =
      (options.departmentTarget ?? "auto") === "auto"
        ? detectUsedConditionSignal(name, cleanHtmlSpecs) ?? options.defaultCondition
        : options.defaultCondition;
    const inferred = inferCategoryAndShipping(
      name,
      structuredDesc || description,
      autoCond,
      options.categories,
      price,
      brandSlug,
      parsedUrl.toString(),
      cleanHtmlSpecs
    );
    const { categorySlug, shippingClass, condition } = applyDepartmentOverride(
      inferred,
      options.departmentTarget ?? "auto",
      options.categories,
      autoCond
    );
    const rawCleanMpn = extractCleanOemMpn({
      rawMpn: mpn,
      rawSku: sku,
      title: name,
    });
    const { sku: finalSku, mpn: finalMpn } = generateTurfcraftSku({
      department:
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
              : "used-parts",
      brandSlug,
      mpn: rawCleanMpn,
      title: name,
      seed: parsedUrl.toString(),
    });
    const adjustedPrice = applyPriceAdjustment(
      price,
      options.priceAdjustPercent,
      options.priceRounding
    );
    const imageUrls = dedupeImageUrls(rawImages, res.finalUrl);
    const enrichedSpecs = sanitizeProductSpecifications(
      categorySlug === "replacement-engines" ||
        options.departmentTarget === "engines"
        ? extractEngineSpecifications(
            `${name}\n${structuredDesc || description}`,
            cleanHtmlSpecs
          )
        : cleanHtmlSpecs
    );
    const isHtmlMower = [
      "zero-turn-riding",
      "zero-turn-mowers",
      "riding-mowers",
      "walk-behind-mowers",
      "used-equipment",
      "lawn-mowers",
    ].includes(categorySlug.toLowerCase());
    const htmlInferredTax = inferPartTaxonomyFromTitle({
      name,
      categorySlug,
      isMower: isHtmlMower,
    });
    const compatibleModelSlugs = detectCompatibleModelSlugs({
      brandSlug,
      name,
      mpn: finalMpn,
      sku: finalSku,
      description: structuredDesc || description,
      specifications: enrichedSpecs,
    });
    const crossReferenceMpns = extractCrossReferenceMpns({
      text: `${name}\n${structuredDesc || description}`,
      specifications: enrichedSpecs,
      primaryMpn: finalMpn,
    });
    const { usedYear, usedHours } = extractUsedYearAndHours({
      title: name,
      description: structuredDesc || description,
      specifications: enrichedSpecs,
    });

    return {
      sourceUrl: parsedUrl.toString(),
      sourceHost,
      ok: true,
      extractionMethod: ld ? "json-ld" : "open-graph",
      name: name.slice(0, 220),
      sku: finalSku.slice(0, 64),
      mpn: finalMpn,
      brandSlug,
      brandNameDetected: detectedBrand,
      categorySlug,
      partSystem: htmlInferredTax.partSystem,
      partType: htmlInferredTax.partType,
      condition,
      status: options.defaultStatus,
      priceDollars: adjustedPrice,
      salePriceDollars: null,
      shippingClass,
      quantityOnHand: options.defaultStock,
      shortDescription: buildCleanShortDescription(structuredDesc || description).slice(0, 260),
      description: (structuredDesc || description).slice(0, 4000),
      specifications: enrichedSpecs,
      imageUrls,
      compatibleModelSlugs,
      crossReferenceMpns,
      usedYear,
      usedHours,
    };
  } catch (err) {
    const isAbort =
      err instanceof Error &&
      (err.name === "AbortError" || err.message.includes("aborted"));
    return {
      sourceUrl: parsedUrl.toString(),
      sourceHost,
      ok: false,
      error: isAbort
        ? "Timed out waiting for partner site to respond."
        : err instanceof Error
          ? err.message
          : "Failed to fetch product page.",
      name: "",
      sku: "",
      mpn: "",
      brandSlug: "",
      brandNameDetected: null,
      categorySlug: "",
      condition: options.defaultCondition,
      status: options.defaultStatus,
      priceDollars: 0,
      salePriceDollars: null,
      shippingClass: "parcel",
      quantityOnHand: options.defaultStock,
      shortDescription: "",
      description: "",
      specifications: {},
      imageUrls: [],
    };
  }
}

/**
 * Downloads a remote partner image safely and uploads it into Supabase Storage
 * (`product-media` bucket) so storefront images are fast, reliable, and never break.
 */
export async function mirrorRemoteImageToSupabase(params: {
  imageUrl: string;
  productSlug: string;
  index: number;
  altText: string;
  db: SupabaseClient<Database>;
  actorId: string;
}): Promise<string | null> {
  try {
    await assertSafePublicUrl(params.imageUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const res = await fetch(params.imageUrl, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        headers: {
          "User-Agent": BROWSER_USER_AGENT,
          Accept: "image/avif,image/webp,image/png,image/jpeg,*/*;q=0.8",
        },
      });
      if (!res.ok) return null;
      if (res.url && res.url !== params.imageUrl) {
        await assertSafePublicUrl(res.url);
      }

      const rawMime = (res.headers.get("content-type") ?? "")
        .split(";")[0]
        ?.trim()
        .toLowerCase();
      const ext = rawMime ? ALLOWED_IMAGE_MIME.get(rawMime) : undefined;
      if (!ext || !rawMime) return null;

      const buf = await res.arrayBuffer();
      if (buf.byteLength <= 0 || buf.byteLength > MAX_IMAGE_BYTES) return null;

      const safeSlug = slugify(params.productSlug).slice(0, 48) || "item";
      const storagePath = `products/imported/${Date.now()}-${safeSlug}-${params.index + 1}.${ext}`;
      const bytes = new Uint8Array(buf);

      const { error: uploadErr } = await params.db.storage
        .from("product-media")
        .upload(storagePath, bytes, {
          contentType: rawMime === "image/jpg" ? "image/jpeg" : rawMime,
          upsert: false,
        });

      if (uploadErr) return null;

      const { data: pub } = params.db.storage
        .from("product-media")
        .getPublicUrl(storagePath);

      await params.db.from("media").insert({
        bucket: "product-media",
        storage_path: storagePath,
        public_url: pub.publicUrl,
        file_name: `${safeSlug}-${params.index + 1}.${ext}`,
        mime_type: rawMime === "image/jpg" ? "image/jpeg" : rawMime,
        size_bytes: buf.byteLength,
        alt_text: params.altText.slice(0, 200),
        uploaded_by: params.actorId,
      });

      return pub.publicUrl;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

/**
 * Scans a partner category / collection / brand listing URL and extracts up to
 * 200 individual product page URLs (supports Shopify collections JSON + multi-page HTML links).
 */
export async function scanCollectionPageForProductUrls(
  rawCollectionUrl: string,
  limit = 200
): Promise<{
  ok: boolean;
  blocked?: boolean;
  sourceHost: string;
  urls: string[];
  error?: string;
}> {
  let parsedUrl: URL;
  try {
    parsedUrl = await assertSafePublicUrl(rawCollectionUrl);
  } catch (err) {
    return {
      ok: false,
      sourceHost: rawCollectionUrl,
      urls: [],
      error: err instanceof Error ? err.message : "Invalid collection URL.",
    };
  }

  const sourceHost = parsedUrl.hostname.replace(/^www\./, "");
  const maxItems = Math.min(Math.max(1, limit), 200);

  // Strategy 1: Native Shopify Collection JSON (/collections/<handle>/products.json)
  // Supports up to 250 items per page natively — fetches 200 links in 1 fast JSON request!
  const shopifyColl = parsedUrl.pathname.match(/\/collections\/([^/?#]+)/i);
  if (shopifyColl?.[1]) {
    const startPage = Math.max(
      1,
      Number.parseInt(parsedUrl.searchParams.get("page") ?? "1", 10) || 1
    );
    const collected: string[] = [];
    const seenHandles = new Set<string>();

    for (let page = startPage; page < startPage + 2 && collected.length < maxItems; page++) {
      const jsonEndpoint = `${parsedUrl.origin}/collections/${shopifyColl[1]}/products.json?limit=250&page=${page}`;
      try {
        const res = await fetchTextSafe(jsonEndpoint, "application/json");
        if (res.status !== 200 || !res.contentType.includes("json")) break;
        const data = JSON.parse(res.text) as {
          products?: Array<{ handle?: string }>;
        };
        const pageProducts = data.products ?? [];
        if (pageProducts.length === 0) break;
        for (const p of pageProducts) {
          if (p.handle && !seenHandles.has(p.handle)) {
            seenHandles.add(p.handle);
            collected.push(`${parsedUrl.origin}/products/${p.handle}`);
            if (collected.length >= maxItems) break;
          }
        }
        if (pageProducts.length < 250) break;
      } catch {
        break;
      }
    }

    if (collected.length > 0) {
      return { ok: true, sourceHost, urls: collected.slice(0, maxItems) };
    }
  }

  // Strategy 2: HTML link discovery on category/brand page (follows up to 4 pages if needed)
  try {
    const highConfidence: string[] = [];
    const mediumConfidence: string[] = [];
    const seen = new Set<string>();
    const visitedPages = new Set<string>();
    let currentPageUrl: string | null = parsedUrl.toString();

    const nonProductPath =
      /\/(cart|checkout|account|login|register|search|blog|blogs|news|contact|about|privacy|terms|faq|support|help|pages|policies|wishlist|compare|tag|tags|author|wp-content|wp-json|feed)(\/|$)/i;

    for (let pageIdx = 0; pageIdx < 4 && currentPageUrl; pageIdx++) {
      if (visitedPages.has(currentPageUrl)) break;
      visitedPages.add(currentPageUrl);

      const res = await fetchTextSafe(
        currentPageUrl,
        "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
      );

      if (pageIdx === 0 && isBotChallengePage(res.status, res.text)) {
        return {
          ok: false,
          blocked: true,
          sourceHost,
          urls: [],
          error:
            "This site uses anti-bot / Cloudflare protection on its category page. Open individual product pages and use Smart Paste (Ctrl+V) instead.",
        };
      }

      if (res.status >= 400 || !res.text) {
        if (pageIdx === 0) {
          return {
            ok: false,
            sourceHost,
            urls: [],
            error: `Category page returned HTTP ${res.status}.`,
          };
        }
        break;
      }

      const baseOrigin = new URL(res.finalUrl).origin;

      // Detect next-page pagination link before stripping header/footer
      let nextPageUrl: string | null = null;
      const relNextMatch =
        res.text.match(/<link[^>]+rel=["']next["'][^>]+href=["']([^"']+)["']/i) ??
        res.text.match(/<a[^>]+rel=["']next["'][^>]+href=["']([^"']+)["']/i) ??
        res.text.match(
          /<a[^>]+href=["']([^"']*(?:[?&]page=|\/page\/)\d+[^"']*)["'][^>]*>\s*(?:Next|›|»|&raquo;|&rsaquo;)/i
        );
      if (relNextMatch?.[1]) {
        const resolvedNext = resolveUrl(relNextMatch[1], res.finalUrl);
        if (resolvedNext && resolvedNext.startsWith(baseOrigin)) {
          nextPageUrl = resolvedNext;
        }
      }

      const cleanedHtml = res.text
        .replace(/<header[\s\S]*?<\/header>/gi, " ")
        .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
        .replace(/<nav[\s\S]*?<\/nav>/gi, " ");

      const hrefRegex = /<a[^>]+href=["']([^"'#]+)["']/gi;
      const beforeCount = highConfidence.length + mediumConfidence.length;

      let m: RegExpExecArray | null;
      while ((m = hrefRegex.exec(cleanedHtml)) !== null) {
        const rawHref = (m[1] ?? "").trim();
        if (
          !rawHref ||
          rawHref.startsWith("mailto:") ||
          rawHref.startsWith("tel:") ||
          rawHref.startsWith("javascript:")
        ) {
          continue;
        }
        const resolved = resolveUrl(rawHref, res.finalUrl);
        if (!resolved) continue;

        let u: URL;
        try {
          u = new URL(resolved);
        } catch {
          continue;
        }
        if (u.origin !== baseOrigin) continue;
        if (u.pathname === parsedUrl.pathname || u.pathname === "/") continue;
        if (nonProductPath.test(u.pathname)) continue;
        if (/\.(pdf|jpg|jpeg|png|webp|gif|svg|css|js|xml|zip)$/i.test(u.pathname)) {
          continue;
        }

        // Normalize tracking query params
        u.search = "";
        u.hash = "";
        const canonical = u.toString();
        if (seen.has(canonical)) continue;
        seen.add(canonical);

        if (
          /\/(products?|item|p|pd|dp|sku|parts?|mowers?|engines?)\/[^/]+/i.test(
            u.pathname
          )
        ) {
          highConfidence.push(canonical);
        } else if (
          u.pathname.split("/").filter(Boolean).length >= 2 &&
          /[a-z0-9]+-[a-z0-9]+/i.test(u.pathname) &&
          !/\/(collections?|product-category|categories?|brands?)\/[^/]+\/?$/i.test(
            u.pathname
          )
        ) {
          mediumConfidence.push(canonical);
        }
      }

      const afterCount = highConfidence.length + mediumConfidence.length;
      if (highConfidence.length >= maxItems || afterCount === beforeCount) {
        break;
      }
      currentPageUrl = nextPageUrl;
    }

    const combined = (
      highConfidence.length >= 2
        ? highConfidence
        : [...highConfidence, ...mediumConfidence]
    ).slice(0, maxItems);

    if (combined.length === 0) {
      return {
        ok: false,
        sourceHost,
        urls: [],
        error:
          "No individual product links were found on that page. Make sure it's a category/collection listing page with product links.",
      };
    }

    return { ok: true, sourceHost, urls: combined };
  } catch (err) {
    return {
      ok: false,
      sourceHost,
      urls: [],
      error:
        err instanceof Error
          ? err.message
          : "Failed to scan category page for product links.",
    };
  }
}
