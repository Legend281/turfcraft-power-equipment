import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo/metadata";

/**
 * Search-engine crawl directives protecting private/transactional routes
 * while exposing the storefront catalog and XML sitemap.
 */
export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/api/",
          "/cart",
          "/checkout",
          "/account",
          "/login",
          "/register",
          "/forgot-password",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
