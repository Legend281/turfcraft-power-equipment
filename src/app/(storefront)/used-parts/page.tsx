import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbSchema,
  buildCollectionPageSchema,
} from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import {
  fetchBrandModelCounts,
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
  const [liveBrands, liveProducts, brandModelCounts] = await Promise.all([
    fetchStorefrontDepartmentBrands("used-parts"),
    fetchStorefrontDepartmentProducts("used-parts"),
    fetchBrandModelCounts(),
  ]);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Used Parts", path: "/used-parts" },
        ])}
      />
      <JsonLd
        data={buildCollectionPageSchema({
          name: "Used OEM Mower & Engine Parts by Brand",
          description:
            "Shop-tested used OEM spindles, transaxles, decks, PTO clutches, and replacement pulls organized by brand.",
          path: "/used-parts",
          items: liveBrands.map((b) => ({
            name: `${b.name} Used OEM Parts`,
            path: `/used-parts/${b.slug}`,
          })),
        })}
      />
      <DepartmentHero department="used-parts" />
      <DepartmentBrandDirectory
        department="used-parts"
        liveBrands={liveBrands}
        liveProducts={liveProducts}
        brandModelCounts={brandModelCounts}
      />
    </>
  );
}
