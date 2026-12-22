import type { Metadata } from "next";
import { DEV_PRODUCTS } from "@/lib/data/dev-storefront";
import { PartsCatalogClient } from "@/components/storefront/parts-catalog-client";

export const metadata: Metadata = {
  title: "OEM Mower & Engine Parts",
  description:
    "Shop genuine OEM mower deck rebuild kits, spindles, forged high-lift blades, Kevlar belts, Hydro-Gear transaxles, and Kohler & Vanguard crate replacement engines.",
};

export default function MowerEnginePartsPage() {
  const partsProducts = DEV_PRODUCTS.filter(
    (p) => p.categorySlug === "mower-engine-parts" && p.condition === "new"
  );

  return <PartsCatalogClient products={partsProducts} />;
}
