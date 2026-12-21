import type { Metadata } from "next";
import { DEV_PRODUCTS } from "@/lib/data/dev-storefront";
import { UsedFleetCatalogClient } from "@/components/storefront/used-fleet-catalog-client";

export const metadata: Metadata = {
  title: "Certified Used Fleet & Seasonal Deals",
  description:
    "Save on 42-point shop-certified used commercial zero-turn mowers, dealer-reconditioned tractors, and seasonal markdowns on OEM engines and deck rebuild kits.",
};

export default function UsedFleetDealsPage() {
  const dealProducts = DEV_PRODUCTS.filter(
    (p) =>
      p.condition === "used" ||
      p.condition === "refurbished" ||
      (p.salePriceCents != null && p.salePriceCents < p.priceCents)
  );

  return <UsedFleetCatalogClient products={dealProducts} />;
}
