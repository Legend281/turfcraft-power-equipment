import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  fetchBrandModelCounts,
  fetchStorefrontDepartmentBrands,
  fetchStorefrontDepartmentProducts,
} from "@/lib/data/catalog-repository";
import { DepartmentHero } from "@/components/storefront/department-hero";
import { DepartmentBrandDirectory } from "@/components/storefront/department-brand-directory";

export const metadata = buildPageMetadata({
  title: "Used Mowers by Brand — 42-Point Shop-Certified Pre-Owned Mowers",
  description:
    "Select a manufacturer to browse inspected, shop-certified used commercial zero-turn mowers, riding tractors, and walk-behind mowers backed by our 90-day powertrain guarantee.",
  path: "/used-mowers",
});

export default async function UsedMowersPage() {
  const [liveBrands, liveProducts, brandModelCounts] = await Promise.all([
    fetchStorefrontDepartmentBrands("used-mowers"),
    fetchStorefrontDepartmentProducts("used-mowers"),
    fetchBrandModelCounts(),
  ]);

  return (
    <>
      <DepartmentHero department="used-mowers" />
      <DepartmentBrandDirectory
        department="used-mowers"
        liveBrands={liveBrands}
        liveProducts={liveProducts}
        brandModelCounts={brandModelCounts}
      />
    </>
  );
}
