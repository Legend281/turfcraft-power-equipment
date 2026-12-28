import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  fetchBrandDepartmentCounts,
  fetchStorefrontBrandBySlug,
  fetchStorefrontDepartmentProducts,
  fetchStorefrontModelsForBrand,
} from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/structured-data";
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
      description: "The requested parts brand could not be found.",
      path: `/new-parts/${slug}`,
      noIndex: true,
    });
  }
  return buildPageMetadata({
    title: `${brand.name} New OEM Parts — Select Your Model`,
    description: `Select your ${brand.name} mower model to shop exact-fit brand-new genuine OEM blades, belts, spindles, deck kits, and engine parts.`,
    path: `/new-parts/${brand.slug}`,
  });
}

export default async function NewPartsByBrandPage({ params }: PageProps) {
  const { brand: slug } = await params;
  const brand = await fetchStorefrontBrandBySlug(slug);
  if (!brand) {
    notFound();
  }

  const [models, products, brandDepartmentCounts] = await Promise.all([
    fetchStorefrontModelsForBrand(brand.slug),
    fetchStorefrontDepartmentProducts("new-parts", brand.slug),
    fetchBrandDepartmentCounts(brand.slug),
  ]);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "New Parts", path: "/new-parts" },
          { name: brand.name, path: `/new-parts/${brand.slug}` },
        ])}
      />
      {models.length > 0 ? (
        <DepartmentBrandModelsClient
          department="new-parts"
          brand={brand}
          models={models}
          products={products}
          brandDepartmentCounts={brandDepartmentCounts}
        />
      ) : (
        <DepartmentBrandCatalogClient
          department="new-parts"
          brand={brand}
          products={products}
          brandDepartmentCounts={brandDepartmentCounts}
        />
      )}
    </>
  );
}
