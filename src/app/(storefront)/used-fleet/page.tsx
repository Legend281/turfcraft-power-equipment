import type { Metadata } from "next";
import { fetchStorefrontProducts } from "@/lib/data/catalog-repository";
import { UsedFleetCatalogClient } from "@/components/storefront/used-fleet-catalog-client";

export const metadata: Metadata = {
  title: "Certified Used Fleet & Seasonal Deals",
  description:
    "Save on 42-point shop-certified used commercial zero-turn mowers, dealer-reconditioned tractors, and seasonal markdowns on OEM engines and deck rebuild kits.",
};

export default async function UsedFleetDealsPage() {
  const allProducts = await fetchStorefrontProducts();
  const dealProducts = allProducts.filter(
    (p) =>
      p.condition === "used" ||
      p.condition === "refurbished" ||
      (p.salePriceCents != null && p.salePriceCents < p.priceCents)
  );

  return <UsedFleetCatalogClient products={dealProducts} />;
}
