import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  fetchStorefrontBrands,
  fetchStorefrontProducts,
} from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbSchema,
  buildCollectionPageSchema,
} from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { BrandLandingClient } from "@/components/storefront/brand-landing-client";

export const dynamic = "force-dynamic";

interface BrandPageProps {
  params: Promise<{ slug: string }>;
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
      noIndex: true,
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
      <JsonLd
        data={buildCollectionPageSchema({
          name: `${brand.name} Mowers & Genuine OEM Parts`,
          description: `Shop ${brand.name} complete mowers, crate engines, and genuine OEM replacement parts at TurfCraft Power Equipment.`,
          path: `/brands/${brand.slug}`,
          items: products.map((p) => ({
            name: p.name,
            path: `/products/${p.slug}`,
            imageUrl: p.imageUrl,
          })),
        })}
      />
      <BrandLandingClient
        brand={brand}
        products={products}
        relatedBrands={relatedBrands}
      />
    </>
  );
}
