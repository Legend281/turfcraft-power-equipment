import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getBrandBySlug,
  getBrandsForDepartment,
} from "@/lib/data/dev-storefront";
import { fetchStorefrontDepartmentProducts } from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { DepartmentBrandCatalogClient } from "@/components/storefront/department-brand-catalog-client";

interface PageProps {
  params: Promise<{ brand: string }>;
}

export function generateStaticParams() {
  return getBrandsForDepartment("used-mowers").map((b) => ({ brand: b.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { brand: slug } = await params;
  const brand = getBrandBySlug(slug);
  if (!brand) {
    return buildPageMetadata({
      title: "Brand Not Found",
      description: "The requested mower brand could not be found.",
      path: `/used-mowers/${slug}`,
      noIndex: true,
    });
  }
  return buildPageMetadata({
    title: `${brand.name} Used Mowers — Shop-Certified Pre-Owned Units`,
    description: `Browse 42-point shop-certified used and reconditioned ${brand.name} lawn mowers with verified engine hours and our 90-day powertrain guarantee.`,
    path: `/used-mowers/${brand.slug}`,
  });
}

export default async function UsedMowersByBrandPage({ params }: PageProps) {
  const { brand: slug } = await params;
  const brand = getBrandBySlug(slug);
  if (!brand || brand.brandKind === "engine") {
    notFound();
  }

  const products = await fetchStorefrontDepartmentProducts(
    "used-mowers",
    brand.slug
  );

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Used Mowers", path: "/used-mowers" },
          { name: brand.name, path: `/used-mowers/${brand.slug}` },
        ])}
      />
      <DepartmentBrandCatalogClient
        department="used-mowers"
        brand={brand}
        products={products}
      />
    </>
  );
}
