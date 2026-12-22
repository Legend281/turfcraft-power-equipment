import { buildPageMetadata } from "@/lib/seo/metadata";
import { fetchStorefrontJunkyardUnits } from "@/lib/data/catalog-repository";
import { JunkyardClient } from "@/components/storefront/junkyard-client";

export const metadata = buildPageMetadata({
  title: "Mower Junkyard & Salvage Yard — Donor Machines & Custom Part Pulls",
  description:
    "Browse commercial zero-turn, riding tractor, and walk-behind donor mowers in the TurfCraft Power Equipment salvage junkyard. Request custom OEM part pulls or whole parts mowers shipped nationwide.",
  path: "/junkyard",
});

export default async function JunkyardPage() {
  const units = await fetchStorefrontJunkyardUnits();
  return <JunkyardClient units={units} />;
}
