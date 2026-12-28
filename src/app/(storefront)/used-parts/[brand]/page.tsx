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
      description: "The requested parts brand could not be found.",
      path: `/used-parts/${slug}`,
      noIndex: true,
    });
  }
  const isEngine = brand.brandKind === "engine";
  return buildPageMetadata({
    title: isEngine
      ? `${brand.name} Used OEM Engine Parts`
      : `${brand.name} Used OEM Parts — Select Your Model`,
    description: isEngine
      ? `Browse tested, shop-inspected used OEM ${brand.name} engine components pulled by our technicians.`
      : `Select your ${brand.name} mower model to browse tested, shop-inspected used OEM parts pulled by our technicians.`,
    path: `/used-parts/${brand.slug}`,
  });
}

export default async function UsedPartsByBrandPage({ params }: PageProps) {
  const { brand: slug } = await params;
  const brand = await fetchStorefrontBrandBySlug(slug);
  if (!brand) {
    notFound();
  }

  const [models, products, brandDepartmentCounts] = await Promise.all([
    fetchStorefrontModelsForBrand(brand.slug),
    fetchStorefrontDepartmentProducts("used-parts", brand.slug),
    fetchBrandDepartmentCounts(brand.slug),
  ]);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Used Parts", path: "/used-parts" },
          { name: brand.name, path: `/used-parts/${brand.slug}` },
        ])}
      />
      <JsonLd
        data={buildCollectionPageSchema({
          name: `${brand.name} Used OEM Parts`,
          description: `Shop-tested used OEM ${brand.name} replacement parts and salvage pulls at TurfCraft Power Equipment.`,
          path: `/used-parts/${brand.slug}`,
          items: products.map((p) => ({
            name: p.name,
            path: `/products/${p.slug}`,
            imageUrl: p.imageUrl,
          })),
        })}
      />
      {models.length > 0 ? (
        <DepartmentBrandModelsClient
          department="used-parts"
          brand={brand}
          models={models}
          products={products}
          brandDepartmentCounts={brandDepartmentCounts}
        />
      ) : (
        <DepartmentBrandCatalogClient
          department="used-parts"
          brand={brand}
          products={products}
          brandDepartmentCounts={brandDepartmentCounts}
        />
      )}
    </>
  );
}
