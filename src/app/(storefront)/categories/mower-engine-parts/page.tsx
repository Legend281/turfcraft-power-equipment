import type { Metadata } from "next";
import { fetchStorefrontProducts } from "@/lib/data/catalog-repository";
import { PartsCatalogClient } from "@/components/storefront/parts-catalog-client";

export const metadata: Metadata = {
  title: "OEM Mower & Engine Parts",
  description:
    "Shop genuine OEM mower deck rebuild kits, spindles, forged high-lift blades, Kevlar belts, Hydro-Gear transaxles, and Kohler & Vanguard crate replacement engines.",
};

export default async function MowerEnginePartsPage() {
  const allProducts = await fetchStorefrontProducts();
  const partsProducts = allProducts.filter(
    (p) => p.categoryHint !== "mower" && p.condition === "new"
  );

  return <PartsCatalogClient products={partsProducts} />;
}
