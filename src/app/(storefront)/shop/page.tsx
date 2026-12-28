import { Suspense } from "react";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbSchema,
  buildCollectionPageSchema,
} from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import {
  fetchStorefrontBrands,
  fetchStorefrontProducts,
} from "@/lib/data/catalog-repository";
import { ShopCatalogClient } from "@/components/storefront/shop-catalog-client";

export const metadata = buildPageMetadata({
  title: "Shop All Equipment & Parts",
  description:
    "Browse commercial zero-turn mowers, riding tractors, replacement V-twin engines, and genuine OEM lawn mower parts.",
  path: "/shop",
});

export default async function ShopAllPage() {
  const [products, brands] = await Promise.all([
    fetchStorefrontProducts(),
    fetchStorefrontBrands(),
  ]);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Shop All", path: "/shop" },
        ])}
      />
      <JsonLd
        data={buildCollectionPageSchema({
          name: "Shop All Commercial Mowers, Engines & OEM Parts",
          description:
            "Complete TurfCraft Power Equipment catalog of new and certified used mowers, replacement engines, and OEM parts.",
          path: "/shop",
          items: products.slice(0, 50).map((p) => ({
            name: p.name,
            path: `/products/${p.slug}`,
            imageUrl: p.imageUrl,
          })),
        })}
      />
      <Suspense
        fallback={
          <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin py-section-sm font-body text-body-md text-on-surface-variant">
            Loading catalog...
          </div>
        }
      >
        <ShopCatalogClient products={products} brands={brands} />
      </Suspense>
    </>
  );
}
