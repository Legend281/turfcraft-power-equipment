import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo/metadata";

const PRIVATE_PATHS = [
  "/admin",
  "/admin/",
  "/api/",
  "/cart",
  "/checkout",
  "/checkout/",
  "/account",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/order-tracking",
];

/**
 * Search-engine & AI-crawler directives protecting private/transactional routes
 * while exposing the full storefront catalog, XML sitemap, and /llms.txt.
 */
export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: PRIVATE_PATHS,
      },
      {
        userAgent: [
          "GPTBot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "PerplexityBot",
          "ClaudeBot",
          "Google-Extended",
        ],
        allow: ["/", "/llms.txt"],
        disallow: PRIVATE_PATHS,
      },
    ],
    host: baseUrl,
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
