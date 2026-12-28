import type { MetadataRoute } from "next";
import {
  fetchStorefrontBrands,
  fetchStorefrontCategories,
  fetchStorefrontEngineBrands,
  fetchStorefrontGuides,
  fetchStorefrontProducts,
} from "@/lib/data/catalog-repository";
import { getSiteUrl } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

/**
 * Dynamic XML Sitemap synced directly with live Supabase published products,
 * active brands, active categories, and published maintenance guides.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const now = new Date();

  const [products, brands, engineBrands, categories, guides] = await Promise.all([
    fetchStorefrontProducts(),
    fetchStorefrontBrands(),
    fetchStorefrontEngineBrands(),
    fetchStorefrontCategories(),
    fetchStorefrontGuides(),
  ]);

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
    { url: `${baseUrl}/engines`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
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

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((c) => ({
    url: `${baseUrl}/categories/${c.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const brandRoutes: MetadataRoute.Sitemap = brands.map((b) => ({
    url: `${baseUrl}/brands/${b.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${baseUrl}/products/${p.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const guideRoutes: MetadataRoute.Sitemap = guides.map((g) => ({
    url: `${baseUrl}/guides/${g.slug}`,
    lastModified: new Date(g.publishedAt),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const mowerBrands = brands.filter((b) => b.brandKind !== "engine");
  const departmentBrandRoutes: MetadataRoute.Sitemap = [
    ...mowerBrands.map((b) => ({
      url: `${baseUrl}/new-mowers/${b.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
    ...mowerBrands.map((b) => ({
      url: `${baseUrl}/used-mowers/${b.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...brands.map((b) => ({
      url: `${baseUrl}/new-parts/${b.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
    ...brands.map((b) => ({
      url: `${baseUrl}/used-parts/${b.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...engineBrands.map((b) => ({
      url: `${baseUrl}/engines/${b.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.85,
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
