import { NextResponse } from "next/server";
import {
  fetchStorefrontBrands,
  fetchStorefrontEngineBrands,
  fetchStorefrontGuides,
  fetchStorefrontProducts,
  fetchStoreSettings,
} from "@/lib/data/catalog-repository";
import { getEngineDisplayName } from "@/lib/data/engine-brands";
import { getSiteUrl } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

/**
 * Dynamic /llms.txt endpoint (GEO / AI Search visibility)
 * Gives ChatGPT, Perplexity, Claude, and AI search engines a clean,
 * authoritative map of TurfCraft Power Equipment's live catalog.
 */
export async function GET() {
  const siteUrl = getSiteUrl();
  const [settings, brands, engineBrands, products, guides] = await Promise.all([
    fetchStoreSettings(),
    fetchStorefrontBrands(),
    fetchStorefrontEngineBrands(),
    fetchStorefrontProducts(),
    fetchStorefrontGuides(),
  ]);

  const mowerBrands = brands.filter((b) => b.brandKind !== "engine");
  const featuredProducts = products.slice(0, 20);

  const lines: string[] = [
    `# ${settings.legalName}`,
    "",
    `> ${settings.tagline || "Mow More. Spend Less!"} Commercial & residential new and 42-point shop-certified used lawn mowers, replacement small engines across 14 engine brands, genuine new & bench-tested used OEM parts, and a mower salvage junkyard supporting ${mowerBrands.length} mower brands and 1,835+ equipment models.`,
    "",
    `- Website: ${siteUrl}`,
    `- Location: ${settings.address}`,
    `- Phone: ${settings.phone}`,
    `- Email: ${settings.email}`,
    `- Hours: ${settings.hours}`,
    `- Sitemap: ${siteUrl}/sitemap.xml`,
    `- Google Merchant Feed: ${siteUrl}/api/feeds/google-merchant.xml`,
    "",
    "## Core Storefront Departments",
    `- [New Mowers by Brand & Model](${siteUrl}/new-mowers): Factory-new zero-turn, riding lawn tractors, and walk-behind mowers across ${mowerBrands.length} brands.`,
    `- [Used Mowers by Brand & Model](${siteUrl}/used-mowers): 42-point shop-certified pre-owned mowers backed by our 90-day powertrain guarantee.`,
    `- [New OEM Parts by Brand & Model](${siteUrl}/new-parts): Genuine factory-new blades, spindles, Kevlar belts, deck rebuild kits, filters, and engine parts.`,
    `- [Used OEM Parts by Brand & Model](${siteUrl}/used-parts): Bench-tested used OEM transaxles, decks, PTO clutches, spindles, and salvage pulls.`,
    `- [Lawn Mower Engines by Brand](${siteUrl}/engines): Crate replacement engines and OEM engine parts across ${engineBrands.length} engine manufacturers.`,
    `- [Mower Salvage Junkyard](${siteUrl}/junkyard): Donor machines and custom OEM part pulls shipped nationwide.`,
    `- [Shop All Equipment & Parts](${siteUrl}/shop): Full searchable catalog with MPN & model cross-reference.`,
    "",
    `## Supported Mower Brands (${mowerBrands.length})`,
    ...mowerBrands.map(
      (b) => `- [${b.name}](${siteUrl}/new-mowers/${b.slug}) — [Used Mowers](${siteUrl}/used-mowers/${b.slug}) | [New Parts](${siteUrl}/new-parts/${b.slug}) | [Used Parts](${siteUrl}/used-parts/${b.slug})`
    ),
    "",
    `## Supported Lawn Mower Engine Brands (${engineBrands.length})`,
    ...engineBrands.map(
      (b) => `- [${getEngineDisplayName(b)}](${siteUrl}/engines/${b.slug})`
    ),
    "",
  ];

  if (featuredProducts.length > 0) {
    lines.push("## Featured In-Stock Products");
    for (const p of featuredProducts) {
      lines.push(
        `- [${p.name} (MPN: ${p.mpn})](${siteUrl}/products/${p.slug}): ${p.shortDescription}`
      );
    }
    lines.push("");
  }

  if (guides.length > 0) {
    lines.push("## Maintenance Guides & Technical Field Notes");
    for (const g of guides) {
      lines.push(`- [${g.title}](${siteUrl}/guides/${g.slug}): ${g.excerpt}`);
    }
    lines.push("");
  }

  lines.push(
    "## Policies & Support",
    `- [About TurfCraft](${siteUrl}/about)`,
    `- [Mower & Equipment Financing](${siteUrl}/financing)`,
    `- [Customer Reviews](${siteUrl}/reviews)`,
    `- [Shipping & 30-Day Returns](${siteUrl}/shipping-returns)`,
    `- [Frequently Asked Questions](${siteUrl}/faq)`,
    `- [Contact a Small-Engine Specialist](${siteUrl}/contact)`
  );

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
    },
  });
}
