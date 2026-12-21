import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  DEV_CATEGORIES,
  getCategoryBySlug,
  getProductsByCategorySlug,
} from "@/lib/data/dev-storefront";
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
  const category = getCategoryBySlug(slug);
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
  const category = getCategoryBySlug(slug);
  if (!category) {
    notFound();
  }

  const siblingCategories = DEV_CATEGORIES.filter(
    (c) => c.group === category.group
  );
  const products = getProductsByCategorySlug(category.slug);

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
