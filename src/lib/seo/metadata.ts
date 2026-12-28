import type { Metadata } from "next";

const PRODUCTION_SITE_URL = "https://turfcraftpowerequipment.store";

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    const cleaned = configured.replace(/\/+$/, "");
    const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(
      cleaned
    );
    if (!(process.env.NODE_ENV === "production" && isLocalhost)) {
      return cleaned;
    }
  }
  if (process.env.NODE_ENV === "production") {
    return PRODUCTION_SITE_URL;
  }
  return "http://localhost:3000";
}

export function buildCanonicalUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${getSiteUrl()}${normalized}`;
}

export function toAbsoluteSeoUrl(pathOrUrl: string): string {
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    return pathOrUrl;
  }
  const normalized = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${getSiteUrl()}${normalized}`;
}

export function buildPageMetadata(input: {
  title: string;
  /** Skip the root layout's `| TurfCraft Power Equipment` template (e.g. homepage). */
  absoluteTitle?: boolean;
  description: string;
  path: string;
  noIndex?: boolean;
  /** Keep link discovery enabled when noIndex is true (e.g. empty catalog model pages). */
  followWhenNoIndex?: boolean;
  ogImage?: string | null;
  ogType?: "website" | "article";
  keywords?: string[];
}): Metadata {
  const canonical = buildCanonicalUrl(input.path);
  const absoluteOgImage = input.ogImage
    ? toAbsoluteSeoUrl(input.ogImage)
    : undefined;

  return {
    title: input.absoluteTitle ? { absolute: input.title } : input.title,
    description: input.description,
    ...(input.keywords && input.keywords.length > 0
      ? { keywords: input.keywords }
      : {}),
    alternates: {
      canonical,
    },
    robots: input.noIndex
      ? {
          index: false,
          follow: input.followWhenNoIndex ?? false,
          googleBot: {
            index: false,
            follow: input.followWhenNoIndex ?? false,
          },
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
    openGraph: {
      title: input.title,
      description: input.description,
      url: canonical,
      siteName: "TurfCraft Power Equipment",
      locale: "en_US",
      type: input.ogType ?? "website",
      ...(absoluteOgImage
        ? { images: [{ url: absoluteOgImage, alt: input.title }] }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      ...(absoluteOgImage ? { images: [absoluteOgImage] } : {}),
    },
  };
}
