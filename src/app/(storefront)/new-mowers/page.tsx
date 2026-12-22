import { buildPageMetadata } from "@/lib/seo/metadata";
import { MowersHeroSlider } from "@/components/storefront/mowers-hero-slider";
import { MowersCatalogClient } from "@/components/storefront/mowers-catalog-client";

export const metadata = buildPageMetadata({
  title: "New Mowers — Commercial Zero-Turns, Riding Tractors & Walk-Behinds",
  description:
    "Shop brand-new commercial zero-turn mowers, estate riding lawn tractors, and wide-area walk-behinds from Husqvarna, John Deere, Exmark, Toro, and Craftsman.",
  path: "/new-mowers",
});

export default function NewMowersPage() {
  return (
    <>
      <MowersHeroSlider />
      <MowersCatalogClient />
    </>
  );
}
