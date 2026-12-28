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
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "New Parts", path: "/new-parts" },
        ])}
      />
      <JsonLd
        data={buildCollectionPageSchema({
          name: "New OEM Mower & Engine Parts by Brand",
          description:
            "Genuine factory-new OEM blades, spindles, Kevlar belts, deck rebuild kits, filters, and engine parts by manufacturer.",
          path: "/new-parts",
          items: liveBrands.map((b) => ({
            name: `${b.name} New OEM Parts`,
            path: `/new-parts/${b.slug}`,
          })),
        })}
      />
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
