import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  fetchBrandDepartmentCounts,
  fetchStorefrontBrandBySlug,
  fetchStorefrontDepartmentProducts,
  fetchStorefrontModelsForBrand,
} from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbSchema,
  buildCollectionPageSchema,
} from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { DepartmentBrandCatalogClient } from "@/components/storefront/department-brand-catalog-client";
import { DepartmentBrandModelsClient } from "@/components/storefront/department-brand-models-client";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ brand: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { brand: slug } = await params;
  const brand = await fetchStorefrontBrandBySlug(slug);
  if (!brand) {
    return buildPageMetadata({
      title: "Brand Not Found",
      description: "The requested mower brand could not be found.",
      path: `/new-mowers/${slug}`,
      noIndex: true,
    });
  }
  return buildPageMetadata({
    title: `${brand.name} New Mowers — Select Your Model`,
    description: `Choose your ${brand.name} model to browse brand-new zero-turn, riding tractor, and walk-behind mowers at TurfCraft Power Equipment.`,
    path: `/new-mowers/${brand.slug}`,
  });
}

export default async function NewMowersByBrandPage({ params }: PageProps) {
  const { brand: slug } = await params;
  const brand = await fetchStorefrontBrandBySlug(slug);
  if (!brand || brand.brandKind === "engine") {
    notFound();
  }

  const [models, products, brandDepartmentCounts] = await Promise.all([
    fetchStorefrontModelsForBrand(brand.slug),
    fetchStorefrontDepartmentProducts("new-mowers", brand.slug),
    fetchBrandDepartmentCounts(brand.slug),
  ]);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "New Mowers", path: "/new-mowers" },
          { name: brand.name, path: `/new-mowers/${brand.slug}` },
        ])}
      />
      <JsonLd
        data={buildCollectionPageSchema({
          name: `${brand.name} New Mowers`,
          description: `Browse brand-new ${brand.name} zero-turn, riding tractor, and walk-behind lawn mowers by model at TurfCraft Power Equipment.`,
          path: `/new-mowers/${brand.slug}`,
          items: products.map((p) => ({
            name: p.name,
            path: `/products/${p.slug}`,
            imageUrl: p.imageUrl,
          })),
        })}
      />
      {models.length > 0 ? (
        <DepartmentBrandModelsClient
          department="new-mowers"
          brand={brand}
          models={models}
          products={products}
          brandDepartmentCounts={brandDepartmentCounts}
        />
      ) : (
        <DepartmentBrandCatalogClient
          department="new-mowers"
          brand={brand}
          products={products}
          brandDepartmentCounts={brandDepartmentCounts}
        />
      )}
    </>
  );
}
