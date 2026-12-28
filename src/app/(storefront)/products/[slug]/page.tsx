import { notFound } from "next/navigation";
import {
  fetchApprovedReviewsForProduct,
  fetchStorefrontProducts,
} from "@/lib/data/catalog-repository";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbSchema,
  buildProductSchema,
} from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { ProductDetailsClient } from "@/components/storefront/product-details-client";
import { ProductReviewsSection } from "@/components/storefront/product-reviews-section";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const allProducts = await fetchStorefrontProducts();
  const product = allProducts.find((p) => p.slug === slug);
  if (!product) {
    return buildPageMetadata({
      title: "Product Not Found",
      description: "The requested equipment or OEM part could not be found.",
      path: `/products/${slug}`,
      noIndex: true,
    });
  }

  return buildPageMetadata({
    title: `${product.name} (MPN: ${product.mpn})`,
    description: product.shortDescription,
    path: `/products/${product.slug}`,
    ogImage: product.imageUrl,
    keywords: [
      product.name,
      product.mpn,
      product.sku,
      product.brandName,
      product.categoryName,
      `${product.brandName} OEM parts`,
    ].filter(Boolean),
  });
}

export default async function ProductDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const allProducts = await fetchStorefrontProducts();
  const product = allProducts.find((p) => p.slug === slug);

  if (!product) {
    notFound();
  }

  const [approvedReviews, supabase] = await Promise.all([
    fetchApprovedReviewsForProduct(product.id),
    createServerSupabaseClient(),
  ]);

  let isLoggedIn = false;
  let initialAuthorName: string | null = null;

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      isLoggedIn = true;
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();

      const metaName =
        typeof user.user_metadata?.full_name === "string"
          ? user.user_metadata.full_name.trim()
          : "";
      const emailPrefix = (user.email ?? "").split("@")[0]?.trim() ?? "";

      initialAuthorName =
        profile?.full_name?.trim() || metaName || emailPrefix || null;
    }
  }

  return (
    <>
      <JsonLd data={buildProductSchema(product, approvedReviews)} />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Shop All", path: "/shop" },
          { name: product.brandName, path: `/brands/${product.brandSlug}` },
          { name: product.name, path: `/products/${product.slug}` },
        ])}
      />
      <ProductDetailsClient product={product} allProducts={allProducts} />
      <ProductReviewsSection
        productId={product.id}
        productName={product.name}
        initialReviews={approvedReviews}
        isLoggedIn={isLoggedIn}
        initialAuthorName={initialAuthorName}
      />
    </>
  );
}
