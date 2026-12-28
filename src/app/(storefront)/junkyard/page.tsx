import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbSchema,
  buildCollectionPageSchema,
} from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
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
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Mower Junkyard", path: "/junkyard" },
        ])}
      />
      <JsonLd
        data={buildCollectionPageSchema({
          name: "Mower Junkyard & Salvage Donor Machines",
          description:
            "Donor lawn mowers and custom OEM part pulls tested and shipped nationwide from the TurfCraft salvage yard.",
          path: "/junkyard",
        })}
      />
      <JunkyardClient units={units} />
    </>
  );
}
