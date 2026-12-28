import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  fetchStorefrontCategories,
  fetchStorefrontProducts,
} from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbSchema,
  buildCollectionPageSchema,
} from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { CategoryLandingClient } from "@/components/storefront/category-landing-client";

export const dynamic = "force-dynamic";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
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
      noIndex: true,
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
  const accessorySlugs = new Set([
    "accessories",
    "attachments",
    "batteries",
    "tires-wheels",
  ]);
  const products = allProducts.filter((p) => {
    if (category.slug === "accessories") {
      return (
        accessorySlugs.has(p.categorySlug) ||
        (p.subcategorySlug ? accessorySlugs.has(p.subcategorySlug) : false)
      );
    }
    if (category.slug === "used-equipment") {
      return p.categoryHint === "mower" && p.condition !== "new";
    }
    if (category.slug === "lawn-mowers") {
      return p.categoryHint === "mower" && p.condition === "new";
    }
    return (
      p.subcategorySlug === category.slug || p.categorySlug === category.slug
    );
  });

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: category.parentLabel, path: category.parentHref },
          { name: category.name, path: `/categories/${category.slug}` },
        ])}
      />
      <JsonLd
        data={buildCollectionPageSchema({
          name: category.name,
          description: category.description,
          path: `/categories/${category.slug}`,
          items: products.map((p) => ({
            name: p.name,
            path: `/products/${p.slug}`,
            imageUrl: p.imageUrl,
          })),
        })}
      />
      <CategoryLandingClient
        category={category}
        siblingCategories={siblingCategories}
        products={products}
      />
    </>
  );
}
