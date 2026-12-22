import { buildPageMetadata } from "@/lib/seo/metadata";
import { DEV_PRODUCTS } from "@/lib/data/dev-storefront";
import { UsedPartsCatalogClient } from "@/components/storefront/used-parts-catalog-client";

export const metadata = buildPageMetadata({
  title: "Used Mower Parts — Shop-Tested OEM Salvage & Pulled Components",
  description:
    "Save 40%–65% on bench-tested used OEM mower parts including Hydro-Gear transaxles, running Kohler engines, Ogura PTO clutches, fabricated decks, and cast spindles.",
  path: "/used-parts",
});

export default function UsedPartsPage() {
  const usedParts = DEV_PRODUCTS.filter(
    (p) => p.categorySlug === "used-parts"
  );

  return <UsedPartsCatalogClient products={usedParts} />;
}
