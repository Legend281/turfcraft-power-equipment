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
      path: `/new-parts/${slug}`,
      noIndex: true,
    });
  }
  return buildPageMetadata({
    title: `${brand.name} New OEM Parts — Blades, Belts, Spindles & Engines`,
    description: `Shop brand-new genuine OEM ${brand.name} replacement parts, deck rebuild kits, filters, and crate engines dispatched same-day from TurfCraft Power Equipment.`,
    path: `/new-parts/${brand.slug}`,
  });
}

export default async function NewPartsByBrandPage({ params }: PageProps) {
  const { brand: slug } = await params;
  const brand = await fetchStorefrontBrandBySlug(slug);
  if (!brand) {
    notFound();
  }

  const [products, brandDepartmentCounts] = await Promise.all([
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
      <DepartmentBrandCatalogClient
        department="new-parts"
        brand={brand}
        products={products}
        brandDepartmentCounts={brandDepartmentCounts}
      />
    </>
  );
}
