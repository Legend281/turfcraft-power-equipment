import type { MetadataRoute } from "next";
import {
  DEV_BRANDS,
  DEV_CATEGORIES,
  DEV_PRODUCTS,
  getBrandsForDepartment,
} from "@/lib/data/dev-storefront";
import { DEV_GUIDES } from "@/lib/data/dev-content";
import { getSiteUrl } from "@/lib/seo/metadata";

/**
 * Dynamic XML Sitemap for Google Search Console & Bing Webmaster Tools.
 * In Phase 4 this swaps seamlessly to live Supabase published catalog rows.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/new-mowers`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    { url: `${baseUrl}/used-mowers`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    { url: `${baseUrl}/new-parts`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    {
      url: `${baseUrl}/categories/mower-engine-parts`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.85,
    },
    { url: `${baseUrl}/used-parts`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/junkyard`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/shop`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    {
      url: `${baseUrl}/categories/zero-turn-riding`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${baseUrl}/used-fleet`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    },
    { url: `${baseUrl}/brands`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/guides`, lastModified: now, changeFrequency: "weekly", priority: 0.75 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    {
      url: `${baseUrl}/shipping-returns`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = DEV_CATEGORIES.map((c) => ({
    url: `${baseUrl}/categories/${c.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const brandRoutes: MetadataRoute.Sitemap = DEV_BRANDS.map((b) => ({
    url: `${baseUrl}/brands/${b.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const productRoutes: MetadataRoute.Sitemap = DEV_PRODUCTS.map((p) => ({
    url: `${baseUrl}/products/${p.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const guideRoutes: MetadataRoute.Sitemap = DEV_GUIDES.map((g) => ({
    url: `${baseUrl}/guides/${g.slug}`,
    lastModified: new Date(g.publishedAt),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const departmentBrandRoutes: MetadataRoute.Sitemap = [
    ...getBrandsForDepartment("new-mowers").map((b) => ({
      url: `${baseUrl}/new-mowers/${b.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
    ...getBrandsForDepartment("used-mowers").map((b) => ({
      url: `${baseUrl}/used-mowers/${b.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...getBrandsForDepartment("new-parts").map((b) => ({
      url: `${baseUrl}/new-parts/${b.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
    ...getBrandsForDepartment("used-parts").map((b) => ({
      url: `${baseUrl}/used-parts/${b.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];

  return [
    ...staticRoutes,
    ...departmentBrandRoutes,
    ...categoryRoutes,
    ...brandRoutes,
    ...productRoutes,
    ...guideRoutes,
  ];
}
