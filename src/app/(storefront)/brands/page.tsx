import { fetchStorefrontBrands } from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbSchema,
  buildCollectionPageSchema,
} from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { BrandsDirectoryClient } from "@/components/storefront/brands-directory-client";

export const metadata = buildPageMetadata({
  title: "Authorized Mower & Engine Brands Directory",
  description:
    "Browse new mowers, used mowers, new OEM parts, tested used parts, and replacement engines across 31 mower brands and 14 engine brands.",
  path: "/brands",
});

export default async function BrandDirectoryPage() {
  const brands = await fetchStorefrontBrands();
  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Brands", path: "/brands" },
        ])}
      />
      <JsonLd
        data={buildCollectionPageSchema({
          name: "Authorized Mower & Engine Brands Directory",
          description:
            "All 31 mower brands and 14 small-engine manufacturers supported by TurfCraft Power Equipment.",
          path: "/brands",
          items: brands.map((b) => ({
            name: b.name,
            path: b.brandKind === "engine" ? `/engines/${b.slug}` : `/brands/${b.slug}`,
          })),
        })}
      />
      <BrandsDirectoryClient brands={brands} />
    </>
  );
}
