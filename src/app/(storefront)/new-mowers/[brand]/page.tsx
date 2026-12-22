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
  return getBrandsForDepartment("new-mowers").map((b) => ({ brand: b.slug }));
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
      path: `/new-mowers/${slug}`,
      noIndex: true,
    });
  }
  return buildPageMetadata({
    title: `${brand.name} New Mowers — Models & Pricing`,
    description: `Shop brand-new ${brand.name} lawn mowers across zero-turn, riding tractor, and walk-behind models at TurfCraft Power Equipment.`,
    path: `/new-mowers/${brand.slug}`,
  });
}

export default async function NewMowersByBrandPage({ params }: PageProps) {
  const { brand: slug } = await params;
  const brand = getBrandBySlug(slug);
  if (!brand || brand.brandKind === "engine") {
    notFound();
  }

  const products = await fetchStorefrontDepartmentProducts(
    "new-mowers",
    brand.slug
  );

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "New Mowers", path: "/new-mowers" },
          { name: brand.name, path: `/new-mowers/${brand.slug}` },
        ])}
      />
      <DepartmentBrandCatalogClient
        department="new-mowers"
        brand={brand}
        products={products}
      />
    </>
  );
}
