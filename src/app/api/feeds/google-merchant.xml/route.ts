import { NextResponse } from "next/server";
import type { StorefrontProduct } from "@/lib/data/dev-storefront";
import {
  fetchStorefrontProducts,
  fetchStoreSettings,
} from "@/lib/data/catalog-repository";
import { getSiteUrl } from "@/lib/seo/metadata";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function mapMerchantCondition(condition: StorefrontProduct["condition"]): string {
  if (condition === "used") return "used";
  if (condition === "refurbished") return "refurbished";
  return "new";
}

/**
 * Live Google Merchant Center RSS 2.0 XML Product Feed (/api/feeds/google-merchant.xml).
 * Syncs automatically from published Supabase products & store settings.
 */
export async function GET() {
  const siteUrl = getSiteUrl();
  const [products, settings] = await Promise.all([
    fetchStorefrontProducts(),
    fetchStoreSettings(),
  ]);

  const itemsXml = products.map((p) => {
    const link = `${siteUrl}/products/${p.slug}`;
    const imageLink = p.imageUrl.startsWith("http")
      ? p.imageUrl
      : `${siteUrl}${p.imageUrl}`;
    const price = `${(p.priceCents / 100).toFixed(2)} USD`;
    const salePriceXml =
      p.salePriceCents != null && p.salePriceCents < p.priceCents
        ? `\n      <g:sale_price>${(p.salePriceCents / 100).toFixed(2)} USD</g:sale_price>`
        : "";
    const availability = p.stockQty > 0 ? "in_stock" : "out_of_stock";

    return `    <item>
      <g:id>${escapeXml(p.sku)}</g:id>
      <g:title>${escapeXml(p.name)}</g:title>
      <g:description>${escapeXml(p.shortDescription)}</g:description>
      <g:link>${escapeXml(link)}</g:link>
      <g:image_link>${escapeXml(imageLink)}</g:image_link>
      <g:availability>${availability}</g:availability>
      <g:price>${price}</g:price>${salePriceXml}
      <g:brand>${escapeXml(p.brandName)}</g:brand>
      <g:mpn>${escapeXml(p.mpn)}</g:mpn>
      <g:condition>${mapMerchantCondition(p.condition)}</g:condition>
      <g:product_type>${escapeXml(p.categoryName)}</g:product_type>
    </item>`;
  }).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>${escapeXml(settings.legalName)} Product Catalog</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>Commercial lawn mowers, inspected used fleet, crate engines, and genuine OEM parts.</description>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
    },
  });
}
