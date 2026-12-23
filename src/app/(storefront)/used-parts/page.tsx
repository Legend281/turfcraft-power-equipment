import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  fetchStorefrontDepartmentBrands,
  fetchStorefrontDepartmentProducts,
} from "@/lib/data/catalog-repository";
import { DepartmentHero } from "@/components/storefront/department-hero";
import { DepartmentBrandDirectory } from "@/components/storefront/department-brand-directory";

export const metadata = buildPageMetadata({
  title: "Used OEM Mower & Engine Parts by Brand — Tested Salvage Pulls",
  description:
    "Select your mower or engine brand to browse tested, shop-inspected used OEM spindles, transaxles, deck shells, PTO clutches, and engine parts — save 40%–65% off retail.",
  path: "/used-parts",
});

export default async function UsedPartsPage() {
  const [liveBrands, liveProducts] = await Promise.all([
    fetchStorefrontDepartmentBrands("used-parts"),
    fetchStorefrontDepartmentProducts("used-parts"),
  ]);

  return (
    <>
      <DepartmentHero department="used-parts" />
      <DepartmentBrandDirectory
        department="used-parts"
        liveBrands={liveBrands}
        liveProducts={liveProducts}
      />
    </>
  );
}
