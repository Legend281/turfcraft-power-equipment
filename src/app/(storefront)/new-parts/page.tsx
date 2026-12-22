import { buildPageMetadata } from "@/lib/seo/metadata";
import { DepartmentHero } from "@/components/storefront/department-hero";
import { DepartmentBrandDirectory } from "@/components/storefront/department-brand-directory";

export const metadata = buildPageMetadata({
  title: "New Parts by Brand — Genuine OEM Mower & Small-Engine Parts",
  description:
    "Select your mower or engine manufacturer to shop brand-new OEM deck kits, spindles, blades, Kevlar belts, tune-up filters, Hydro-Gear drives, and crate engines.",
  path: "/new-parts",
});

export default function NewPartsPage() {
  return (
    <>
      <DepartmentHero department="new-parts" />
      <DepartmentBrandDirectory department="new-parts" />
    </>
  );
}
