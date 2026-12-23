import { notFound } from "next/navigation";
import { DEV_PRODUCTS } from "@/lib/data/dev-storefront";
import {
  fetchApprovedReviewsForProduct,
  fetchStorefrontProductBySlug,
} from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbSchema,
  buildProductSchema,
} from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { ProductDetailsClient } from "@/components/storefront/product-details-client";
import { ProductReviewsSection } from "@/components/storefront/product-reviews-section";

export async function generateStaticParams() {
  return DEV_PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await fetchStorefrontProductBySlug(slug);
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
  });
}

export default async function ProductDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await fetchStorefrontProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const approvedReviews = await fetchApprovedReviewsForProduct(product.id);

  return (
    <>
      <JsonLd data={buildProductSchema(product)} />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Shop All", path: "/shop" },
          { name: product.brandName, path: `/brands/${product.brandSlug}` },
          { name: product.name, path: `/products/${product.slug}` },
        ])}
      />
      <ProductDetailsClient product={product} />
      <ProductReviewsSection
        productId={product.id}
        productName={product.name}
        initialReviews={approvedReviews}
      />
    </>
  );
}
