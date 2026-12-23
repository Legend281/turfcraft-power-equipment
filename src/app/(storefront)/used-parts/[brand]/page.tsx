import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  fetchBrandDepartmentCounts,
  fetchStorefrontBrandBySlug,
  fetchStorefrontDepartmentProducts,
} from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { DepartmentBrandCatalogClient } from "@/components/storefront/department-brand-catalog-client";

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
  return buildPageMetadata({
    title: `${brand.name} Used OEM Parts — Shop-Tested Pulled Components`,
    description: `Save 40%–65% on bench-tested used ${brand.name} OEM parts pulled by our technicians—backed by our 30-day used parts guarantee.`,
    path: `/used-parts/${brand.slug}`,
  });
}

export default async function UsedPartsByBrandPage({ params }: PageProps) {
  const { brand: slug } = await params;
  const brand = await fetchStorefrontBrandBySlug(slug);
  if (!brand) {
    notFound();
  }

  const [products, brandDepartmentCounts] = await Promise.all([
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
      <DepartmentBrandCatalogClient
        department="used-parts"
        brand={brand}
        products={products}
        brandDepartmentCounts={brandDepartmentCounts}
      />
    </>
  );
}
