import { buildPageMetadata } from "@/lib/seo/metadata";
import { fetchStorefrontProducts } from "@/lib/data/catalog-repository";
import { MowersHeroSlider } from "@/components/storefront/mowers-hero-slider";
import { MowersCatalogClient } from "@/components/storefront/mowers-catalog-client";

export const metadata = buildPageMetadata({
  title: "Zero-Turn & Riding Lawn Mowers",
  description:
    "Commercial zero-turn mowers, estate riding lawn tractors, and walk-behind mowers pre-inspected and ready for LTL freight or showroom pickup.",
  path: "/categories/zero-turn-riding",
});

export default async function ZeroTurnRidingPage() {
  const products = await fetchStorefrontProducts();
  return (
    <>
      <MowersHeroSlider />
      <MowersCatalogClient products={products} />
    </>
  );
}
