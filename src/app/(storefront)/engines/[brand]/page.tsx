import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  fetchStorefrontEngineBrands,
  fetchStorefrontEngineProducts,
} from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbSchema,
  buildCollectionPageSchema,
} from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { EngineBrandCatalogClient } from "@/components/storefront/engine-brand-catalog-client";
import { getEngineDisplayName } from "@/lib/data/engine-brands";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ brand: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { brand: slug } = await params;
  const allEngineBrands = await fetchStorefrontEngineBrands();
  const brand = allEngineBrands.find((b) => b.slug === slug);
  if (!brand) {
    return buildPageMetadata({
      title: "Engine Brand Not Found",
      description: "The requested engine manufacturer could not be found.",
      path: `/engines/${slug}`,
      noIndex: true,
    });
  }
  const displayName = getEngineDisplayName(brand);
  return buildPageMetadata({
    title: `${displayName} Lawn Mower Engines & OEM Parts`,
    description: `Shop ${displayName} replacement crate engines, tune-up kits, carburetors, starters, and genuine OEM engine parts at TurfCraft Power Equipment.`,
    path: `/engines/${brand.slug}`,
  });
}

export default async function EngineBrandPage({ params }: PageProps) {
  const { brand: slug } = await params;
  const allEngineBrands = await fetchStorefrontEngineBrands();
  const brand = allEngineBrands.find((b) => b.slug === slug);
  if (!brand) {
    notFound();
  }

  const products = await fetchStorefrontEngineProducts(brand.slug);
  const displayName = getEngineDisplayName(brand);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Engines", path: "/engines" },
          {
            name: displayName,
            path: `/engines/${brand.slug}`,
          },
        ])}
      />
      <JsonLd
        data={buildCollectionPageSchema({
          name: `${displayName} Lawn Mower Engines & OEM Parts`,
          description: `Shop ${displayName} replacement crate engines, tune-up kits, carburetors, starters, and genuine OEM engine parts.`,
          path: `/engines/${brand.slug}`,
          items: products.map((p) => ({
            name: p.name,
            path: `/products/${p.slug}`,
            imageUrl: p.imageUrl,
          })),
        })}
      />
      <EngineBrandCatalogClient
        brand={brand}
        products={products}
        allEngineBrands={allEngineBrands}
      />
    </>
  );
}
