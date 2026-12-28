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
  title: "New Mowers by Brand — Zero-Turn, Riding & Walk-Behind Mowers",
  description:
    "Select a manufacturer to browse brand-new commercial zero-turn mowers, riding lawn tractors, and walk-behind mowers across 31 mower brands including John Deere, Toro, Husqvarna, Cub Cadet, Exmark, and Scag.",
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
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "New Mowers", path: "/new-mowers" },
        ])}
      />
      <JsonLd
        data={buildCollectionPageSchema({
          name: "New Mowers by Brand",
          description:
            "Brand-new commercial zero-turn mowers, riding tractors, and walk-behind mowers organized by manufacturer and model.",
          path: "/new-mowers",
          items: liveBrands.map((b) => ({
            name: `${b.name} New Mowers`,
            path: `/new-mowers/${b.slug}`,
          })),
        })}
      />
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
