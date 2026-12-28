import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  fetchStorefrontEngineBrands,
  fetchStorefrontEngineProducts,
} from "@/lib/data/catalog-repository";
import {
  buildBreadcrumbSchema,
  buildCollectionPageSchema,
} from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { EnginesDirectoryClient } from "@/components/storefront/engines-directory-client";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  title: "Lawn Mower Engines by Brand — Kawasaki, Kohler, Briggs & Stratton, Vanguard, Honda & More",
  description:
    "Browse crate replacement lawn mower engines, commercial V-twin and diesel engines, and genuine OEM engine parts across 14 leading engine brands.",
  path: "/engines",
});

export default async function EnginesDirectoryPage() {
  const [engineBrands, engineProducts] = await Promise.all([
    fetchStorefrontEngineBrands(),
    fetchStorefrontEngineProducts(),
  ]);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Engines", path: "/engines" },
        ])}
      />
      <JsonLd
        data={buildCollectionPageSchema({
          name: "Lawn Mower Engines by Brand",
          description:
            "Replacement crate engines, commercial V-twin and diesel engines, and genuine OEM engine parts across 14 engine brands.",
          path: "/engines",
          items: engineBrands.map((b) => ({
            name: b.name,
            path: `/engines/${b.slug}`,
          })),
        })}
      />
      <EnginesDirectoryClient
        brands={engineBrands}
        products={engineProducts}
      />
    </>
  );
}
