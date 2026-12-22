import { buildPageMetadata } from "@/lib/seo/metadata";
import { DepartmentHero } from "@/components/storefront/department-hero";
import { DepartmentBrandDirectory } from "@/components/storefront/department-brand-directory";

export const metadata = buildPageMetadata({
  title: "Used Parts by Brand — Bench-Tested OEM Salvage Mower Parts",
  description:
    "Select a manufacturer to shop tested used OEM mower parts including Hydro-Gear transaxles, running engines, PTO clutches, straight decks, and cast spindles.",
  path: "/used-parts",
});

export default function UsedPartsPage() {
  return (
    <>
      <DepartmentHero department="used-parts" />
      <DepartmentBrandDirectory department="used-parts" />
    </>
  );
}
