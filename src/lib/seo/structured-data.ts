import {
  STORE_SETTINGS,
  getEffectivePriceCents,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import { getSiteUrl } from "./metadata";

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface FaqSchemaItem {
  question: string;
  answer: string;
}

export interface ArticleSchemaInput {
  title: string;
  description: string;
  slug: string;
  publishedAt: string;
  updatedAt?: string;
  imageUrl: string;
  authorName: string;
}

function toAbsoluteUrl(pathOrUrl: string): string {
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    return pathOrUrl;
  }
  const normalized = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${getSiteUrl()}${normalized}`;
}

function mapConditionSchema(condition: StorefrontProduct["condition"]): string {
  if (condition === "used") return "https://schema.org/UsedCondition";
  if (condition === "refurbished") {
    return "https://schema.org/RefurbishedCondition";
  }
  return "https://schema.org/NewCondition";
}

/**
 * Organization + HardwareStore + WebSite (SearchAction) JSON-LD graph
 * emitted on the root layout for Google Knowledge Graph & Sitelinks Searchbox.
 */
export function buildOrganizationSchema(): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "HardwareStore"],
        "@id": `${siteUrl}/#organization`,
        name: STORE_SETTINGS.legalName,
        url: siteUrl,
        logo: toAbsoluteUrl(STORE_SETTINGS.logoUrl),
        telephone: STORE_SETTINGS.phone,
        email: STORE_SETTINGS.email,
        address: {
          "@type": "PostalAddress",
          streetAddress: "66 North Kniffin Street",
          addressLocality: "Greenwich",
          addressRegion: "OH",
          postalCode: "44837",
          addressCountry: "US",
        },
        openingHours: STORE_SETTINGS.hours,
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: STORE_SETTINGS.legalName,
        publisher: { "@id": `${siteUrl}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${siteUrl}/shop?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

/**
 * Product + Offer + AggregateRating JSON-LD schema for Google Rich Results
 * (surfaces price, In Stock status, MPN/SKU, condition, and star ratings).
 */
export function buildProductSchema(
  product: StorefrontProduct
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const productUrl = `${siteUrl}/products/${product.slug}`;
  const priceDollars = (getEffectivePriceCents(product) / 100).toFixed(2);
  const images = (
    product.galleryUrls && product.galleryUrls.length > 0
      ? product.galleryUrls
      : [product.imageUrl]
  ).map(toAbsoluteUrl);

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.sku,
    mpn: product.mpn,
    image: images,
    brand: {
      "@type": "Brand",
      name: product.brandName,
    },
    category: product.categoryName,
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "USD",
      price: priceDollars,
      itemCondition: mapConditionSchema(product.condition),
      availability:
        product.stockQty > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Organization",
        name: STORE_SETTINGS.legalName,
      },
    },
    ...(product.reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating.toFixed(1),
            reviewCount: product.reviewCount,
          },
        }
      : {}),
  };
}

export function buildBreadcrumbSchema(
  items: BreadcrumbItem[]
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: toAbsoluteUrl(item.path),
    })),
  };
}

export function buildFaqSchema(faqs: FaqSchemaItem[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildArticleSchema(
  article: ArticleSchemaInput
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const url = `${siteUrl}/guides/${article.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.description,
    image: [toAbsoluteUrl(article.imageUrl)],
    datePublished: article.publishedAt,
    dateModified: article.updatedAt ?? article.publishedAt,
    author: {
      "@type": "Organization",
      name: article.authorName,
    },
    publisher: {
      "@type": "Organization",
      name: STORE_SETTINGS.legalName,
      logo: {
        "@type": "ImageObject",
        url: toAbsoluteUrl(STORE_SETTINGS.logoUrl),
      },
    },
    mainEntityOfPage: url,
  };
}
