import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  fetchBrandModelCounts,
  fetchStorefrontDepartmentBrands,
  fetchStorefrontDepartmentProducts,
} from "@/lib/data/catalog-repository";
import { DepartmentHero } from "@/components/storefront/department-hero";
import { DepartmentBrandDirectory } from "@/components/storefront/department-brand-directory";

export const metadata = buildPageMetadata({
  title: "New Mowers by Brand — Zero-Turn, Riding & Walk-Behind Mowers",
  description:
    "Select a manufacturer to browse brand-new commercial zero-turn mowers, riding lawn tractors, and walk-behind mowers from John Deere, Toro, Husqvarna, Cub Cadet, Exmark, and 20+ brands.",
  path: "/new-mowers",
});

export default async function NewMowersPage() {
  const [liveBrands, liveProducts, brandModelCounts] = await Promise.all([
    fetchStorefrontDepartmentBrands("new-mowers"),
    fetchStorefrontDepartmentProducts("new-mowers"),
    fetchBrandModelCounts(),
  ]);

  return (
    <>
      <DepartmentHero department="new-mowers" />
      <DepartmentBrandDirectory
        department="new-mowers"
        liveBrands={liveBrands}
        liveProducts={liveProducts}
        brandModelCounts={brandModelCounts}
      />
    </>
  );
}
