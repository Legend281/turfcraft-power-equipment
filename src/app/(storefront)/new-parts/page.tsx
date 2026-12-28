import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  fetchBrandModelCounts,
  fetchStorefrontDepartmentBrands,
  fetchStorefrontDepartmentProducts,
} from "@/lib/data/catalog-repository";
import { DepartmentHero } from "@/components/storefront/department-hero";
import { DepartmentBrandDirectory } from "@/components/storefront/department-brand-directory";

export const metadata = buildPageMetadata({
  title: "New OEM Mower & Engine Parts by Brand",
  description:
    "Select your mower or engine manufacturer to shop brand-new genuine OEM blades, spindles, Kevlar belts, deck rebuild kits, filters, and crate replacement engines.",
  path: "/new-parts",
});

export default async function NewPartsPage() {
  const [liveBrands, liveProducts, brandModelCounts] = await Promise.all([
    fetchStorefrontDepartmentBrands("new-parts"),
    fetchStorefrontDepartmentProducts("new-parts"),
    fetchBrandModelCounts(),
  ]);

  return (
    <>
      <DepartmentHero department="new-parts" />
      <DepartmentBrandDirectory
        department="new-parts"
        liveBrands={liveBrands}
        liveProducts={liveProducts}
        brandModelCounts={brandModelCounts}
      />
    </>
  );
}
