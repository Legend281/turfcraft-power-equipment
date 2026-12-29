import {
  STORE_SETTINGS,
  getEffectivePriceCents,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import type {
  LiveProductReview,
  LiveStoreSettings,
} from "@/lib/data/catalog-repository";
import { getSiteUrl, toAbsoluteSeoUrl } from "./metadata";
import { parseUsAddress } from "./address";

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

export interface CollectionListItem {
  name: string;
  path: string;
  imageUrl?: string | null;
}

function mapConditionSchema(condition: StorefrontProduct["condition"]): string {
  if (condition === "used") return "https://schema.org/UsedCondition";
  if (condition === "refurbished") {
    return "https://schema.org/RefurbishedCondition";
  }
  return "https://schema.org/NewCondition";
}

function getPriceValidUntilDate(): string {
  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);
  return nextYear.toISOString().slice(0, 10);
}

/**
 * Organization + HardwareStore + WebSite (SearchAction) JSON-LD graph
 * emitted on the root layout for Google Knowledge Graph & Sitelinks Searchbox.
 */
export function buildOrganizationSchema(
  storeSettings?: LiveStoreSettings
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const name = storeSettings?.legalName || STORE_SETTINGS.legalName;
  const logoUrl = storeSettings?.logoUrl || STORE_SETTINGS.logoUrl;
  const phone = storeSettings?.phone || STORE_SETTINGS.phone;
  const email = storeSettings?.email || STORE_SETTINGS.email;
  const hours = storeSettings?.hours || STORE_SETTINGS.hours;
  const parsedAddress = parseUsAddress(
    storeSettings?.address || STORE_SETTINGS.address
  );

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "HardwareStore"],
        "@id": `${siteUrl}/#organization`,
        name,
        alternateName: "TurfCraft",
        url: siteUrl,
        logo: {
          "@type": "ImageObject",
          url: toAbsoluteSeoUrl(logoUrl),
        },
        image: toAbsoluteSeoUrl("/opengraph-image"),
        description:
          "Commercial and residential new & shop-certified used lawn mowers, 14 engine brands, genuine OEM parts, tested used parts, and mower salvage yard across 31 mower brands and 1,835+ models.",
        telephone: phone,
        email,
        priceRange: "$$-$$$$",
        areaServed: {
          "@type": "Country",
          name: "United States",
        },
        address: {
          "@type": "PostalAddress",
          streetAddress: parsedAddress.streetAddress,
          addressLocality: parsedAddress.addressLocality,
          addressRegion: parsedAddress.addressRegion,
          postalCode: parsedAddress.postalCode,
          addressCountry: "US",
        },
        contactPoint: [
          {
            "@type": "ContactPoint",
            telephone: phone,
            email,
            contactType: "customer service",
            areaServed: "US",
            availableLanguage: "English",
          },
        ],
        openingHours: hours,
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name,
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
 * Product + Offer + Merchant Return Policy + Shipping Details + Live Approved Reviews
 * JSON-LD schema for Google Product Snippets & Merchant Listings Rich Results.
 */
export function buildProductSchema(
  product: StorefrontProduct,
  approvedReviews?: LiveProductReview[]
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const productUrl = `${siteUrl}/products/${product.slug}`;
  const effectiveCents = getEffectivePriceCents(product);
  const priceDollars = (effectiveCents / 100).toFixed(2);
  const images = (
    product.galleryUrls && product.galleryUrls.length > 0
      ? product.galleryUrls
      : [product.imageUrl]
  ).map(toAbsoluteSeoUrl);

  const isFreight = product.shippingClass === "freight_ltl";
  const shippingRateValue = isFreight
    ? "195.00"
    : effectiveCents >= STORE_SETTINGS.freeGroundThresholdCents
      ? "0.00"
      : "14.95";

  const liveReviews = approvedReviews ?? [];
  const hasLiveReviews = liveReviews.length > 0;
  const averageLiveRating = hasLiveReviews
    ? liveReviews.reduce((sum, r) => sum + r.rating, 0) / liveReviews.length
    : 0;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${productUrl}#product`,
    name: product.name,
    description: product.description || product.shortDescription,
    sku: product.sku,
    mpn: product.mpn,
    image: images,
    brand: {
      "@type": "Brand",
      name: product.brandName,
    },
    category: product.categoryName,
    itemCondition: mapConditionSchema(product.condition),
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "USD",
      price: priceDollars,
      priceValidUntil: getPriceValidUntilDate(),
      itemCondition: mapConditionSchema(product.condition),
      availability:
        product.stockQty > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: STORE_SETTINGS.legalName,
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "US",
        returnPolicyCategory:
          "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 30,
        returnMethod: "https://schema.org/ReturnByMail",
        returnFees: "https://schema.org/ReturnShippingFees",
      },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: shippingRateValue,
          currency: "USD",
        },
        shippingDestination: {
          "@type": "DefinedRegion",
          addressCountry: "US",
        },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: {
            "@type": "QuantitativeValue",
            minValue: 0,
            maxValue: isFreight ? 2 : 1,
            unitCode: "DAY",
          },
          transitTime: {
            "@type": "QuantitativeValue",
            minValue: isFreight ? 3 : 2,
            maxValue: isFreight ? 7 : 5,
            unitCode: "DAY",
          },
        },
      },
    },
    ...(hasLiveReviews
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: averageLiveRating.toFixed(1),
            reviewCount: liveReviews.length,
            bestRating: 5,
            worstRating: 1,
          },
          review: liveReviews.slice(0, 10).map((r) => ({
            "@type": "Review",
            author: {
              "@type": "Person",
              name: r.authorName,
            },
            datePublished: (r.experienceDate || r.createdAt).slice(0, 10),
            ...(r.title ? { name: r.title } : {}),
            reviewBody: r.body,
            reviewRating: {
              "@type": "Rating",
              ratingValue: r.rating,
              bestRating: 5,
              worstRating: 1,
            },
          })),
        }
      : {}),
  };
}

/**
 * CollectionPage + ItemList JSON-LD schema for department, brand, engine,
 * model, and category catalog pages.
 */
export function buildCollectionPageSchema(input: {
  name: string;
  description: string;
  path: string;
  items?: CollectionListItem[];
}): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const pageUrl = toAbsoluteSeoUrl(input.path);
  const listItems = (input.items ?? []).slice(0, 50);

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${pageUrl}#collection`,
    name: input.name,
    description: input.description,
    url: pageUrl,
    isPartOf: { "@id": `${siteUrl}/#website` },
    ...(listItems.length > 0
      ? {
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: listItems.length,
            itemListElement: listItems.map((item, idx) => ({
              "@type": "ListItem",
              position: idx + 1,
              name: item.name,
              url: toAbsoluteSeoUrl(item.path),
              ...(item.imageUrl
                ? { image: toAbsoluteSeoUrl(item.imageUrl) }
                : {}),
            })),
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
      item: toAbsoluteSeoUrl(item.path),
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
    image: [toAbsoluteSeoUrl(article.imageUrl)],
    datePublished: article.publishedAt,
    dateModified: article.updatedAt ?? article.publishedAt,
    author: {
      "@type": "Organization",
      name: article.authorName,
    },
    publisher: {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: STORE_SETTINGS.legalName,
      logo: {
        "@type": "ImageObject",
        url: toAbsoluteSeoUrl(STORE_SETTINGS.logoUrl),
      },
    },
    mainEntityOfPage: url,
  };
}
