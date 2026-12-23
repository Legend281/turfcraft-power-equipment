import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DEV_CATEGORIES } from "@/lib/data/dev-storefront";
import {
  fetchStorefrontCategories,
  fetchStorefrontProducts,
} from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { CategoryLandingClient } from "@/components/storefront/category-landing-client";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return DEV_CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const categories = await fetchStorefrontCategories();
  const category = categories.find((c) => c.slug === slug);
  if (!category) {
    return buildPageMetadata({
      title: "Category Not Found",
      description: "Browse lawn mowers, replacement parts, and accessories.",
      path: `/categories/${slug}`,
    });
  }
  return buildPageMetadata({
    title: category.name,
    description: category.description,
    path: `/categories/${category.slug}`,
  });
}

export default async function DynamicCategoryPage({
  params,
}: CategoryPageProps) {
  const { slug } = await params;
  const [categories, allProducts] = await Promise.all([
    fetchStorefrontCategories(),
    fetchStorefrontProducts(),
  ]);
  const category = categories.find((c) => c.slug === slug);
  if (!category) {
    notFound();
  }

  const siblingCategories = categories.filter(
    (c) => c.group === category.group
  );
  const products = allProducts.filter(
    (p) =>
      p.subcategorySlug === category.slug || p.categorySlug === category.slug
  );

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: category.parentLabel, path: category.parentHref },
          { name: category.name, path: `/categories/${category.slug}` },
        ])}
      />
      <CategoryLandingClient
        category={category}
        siblingCategories={siblingCategories}
        products={products}
      />
    </>
  );
}
