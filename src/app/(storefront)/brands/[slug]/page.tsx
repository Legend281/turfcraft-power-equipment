import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DEV_BRANDS } from "@/lib/data/dev-storefront";
import {
  fetchStorefrontBrands,
  fetchStorefrontProducts,
} from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { BrandLandingClient } from "@/components/storefront/brand-landing-client";

interface BrandPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return DEV_BRANDS.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({
  params,
}: BrandPageProps): Promise<Metadata> {
  const { slug } = await params;
  const brands = await fetchStorefrontBrands();
  const brand = brands.find((b) => b.slug === slug);
  if (!brand) {
    return buildPageMetadata({
      title: "Brand Not Found",
      description: "Browse authorized lawn mower and small-engine brands.",
      path: `/brands/${slug}`,
    });
  }
  return buildPageMetadata({
    title: `${brand.name} Mowers & Genuine OEM Parts`,
    description: `Shop ${brand.name} (${brand.tagline}) — complete mowers, crate engines, and genuine OEM replacement parts from TurfCraft Power Equipment.`,
    path: `/brands/${brand.slug}`,
  });
}

export default async function BrandDetailPage({ params }: BrandPageProps) {
  const { slug } = await params;
  const [brands, allProducts] = await Promise.all([
    fetchStorefrontBrands(),
    fetchStorefrontProducts(),
  ]);

  const brand = brands.find((b) => b.slug === slug);
  if (!brand) {
    notFound();
  }

  const products = allProducts.filter((p) => p.brandSlug === brand.slug);
  const relatedBrands = brands
    .filter((b) => b.slug !== brand.slug && b.isFeatured)
    .slice(0, 10);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Brands", path: "/brands" },
          { name: brand.name, path: `/brands/${brand.slug}` },
        ])}
      />
      <BrandLandingClient
        brand={brand}
        products={products}
        relatedBrands={relatedBrands}
      />
    </>
  );
}
