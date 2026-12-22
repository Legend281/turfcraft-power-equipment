import { buildPageMetadata } from "@/lib/seo/metadata";
import { DEV_PRODUCTS } from "@/lib/data/dev-storefront";
import { UsedFleetCatalogClient } from "@/components/storefront/used-fleet-catalog-client";

export const metadata = buildPageMetadata({
  title: "Used Mowers — Shop-Certified Pre-Owned Zero-Turns & Tractors",
  description:
    "Save thousands on 42-point shop-certified used commercial zero-turn mowers, dealer-reconditioned riding tractors, and low-hour fleet trade-ins backed by our 90-day powertrain guarantee.",
  path: "/used-mowers",
});

export default function UsedMowersPage() {
  const usedMowersAndDeals = DEV_PRODUCTS.filter(
    (p) =>
      (p.categoryHint === "mower" &&
        (p.condition === "used" || p.condition === "refurbished")) ||
      (p.categoryHint === "mower" &&
        p.salePriceCents != null &&
        p.salePriceCents < p.priceCents)
  );

  return <UsedFleetCatalogClient products={usedMowersAndDeals} />;
}
