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
      path: `/used-mowers/${slug}`,
      noIndex: true,
    });
  }
  return buildPageMetadata({
    title: `${brand.name} Used Mowers — Select Your Model`,
    description: `Choose your ${brand.name} model to browse 42-point shop-certified used and reconditioned mowers backed by our 90-day powertrain guarantee.`,
    path: `/used-mowers/${brand.slug}`,
  });
}

export default async function UsedMowersByBrandPage({ params }: PageProps) {
  const { brand: slug } = await params;
  const brand = await fetchStorefrontBrandBySlug(slug);
  if (!brand || brand.brandKind === "engine") {
    notFound();
  }

  const [models, products, brandDepartmentCounts] = await Promise.all([
    fetchStorefrontModelsForBrand(brand.slug),
    fetchStorefrontDepartmentProducts("used-mowers", brand.slug),
    fetchBrandDepartmentCounts(brand.slug),
  ]);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Used Mowers", path: "/used-mowers" },
          { name: brand.name, path: `/used-mowers/${brand.slug}` },
        ])}
      />
      <JsonLd
        data={buildCollectionPageSchema({
          name: `${brand.name} Used Mowers`,
          description: `Browse 42-point shop-certified used and reconditioned ${brand.name} lawn mowers by model at TurfCraft Power Equipment.`,
          path: `/used-mowers/${brand.slug}`,
          items: products.map((p) => ({
            name: p.name,
            path: `/products/${p.slug}`,
            imageUrl: p.imageUrl,
          })),
        })}
      />
      {models.length > 0 ? (
        <DepartmentBrandModelsClient
          department="used-mowers"
          brand={brand}
          models={models}
          products={products}
          brandDepartmentCounts={brandDepartmentCounts}
        />
      ) : (
        <DepartmentBrandCatalogClient
          department="used-mowers"
          brand={brand}
          products={products}
          brandDepartmentCounts={brandDepartmentCounts}
        />
      )}
    </>
  );
}
