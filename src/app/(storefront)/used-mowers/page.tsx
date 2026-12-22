import { buildPageMetadata } from "@/lib/seo/metadata";
import { DepartmentHero } from "@/components/storefront/department-hero";
import { DepartmentBrandDirectory } from "@/components/storefront/department-brand-directory";

export const metadata = buildPageMetadata({
  title: "Used Mowers by Brand — Shop-Certified Pre-Owned Lawn Mowers",
  description:
    "Select a manufacturer to browse 42-point shop-certified used zero-turn mowers, riding tractors, and reconditioned fleet units backed by our 90-day powertrain guarantee.",
  path: "/used-mowers",
});

export default function UsedMowersPage() {
  return (
    <>
      <DepartmentHero department="used-mowers" />
      <DepartmentBrandDirectory department="used-mowers" />
    </>
  );
}
