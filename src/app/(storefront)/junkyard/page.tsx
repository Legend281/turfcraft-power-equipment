import { buildPageMetadata } from "@/lib/seo/metadata";
import { DEV_JUNKYARD_UNITS } from "@/lib/data/dev-storefront";
import { JunkyardClient } from "@/components/storefront/junkyard-client";

export const metadata = buildPageMetadata({
  title: "Mower Junkyard & Salvage Yard — Donor Machines & Custom Part Pulls",
  description:
    "Browse commercial zero-turn, riding tractor, and walk-behind donor mowers in the TurfCraft Power Equipment salvage junkyard. Request custom OEM part pulls or whole parts mowers shipped nationwide.",
  path: "/junkyard",
});

export default function JunkyardPage() {
  return <JunkyardClient units={DEV_JUNKYARD_UNITS} />;
}
