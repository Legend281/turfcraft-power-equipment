import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  fetchModelDepartmentCounts,
  fetchStorefrontBrandBySlug,
  fetchStorefrontDepartmentProducts,
  fetchStorefrontModelBySlug,
} from "@/lib/data/catalog-repository";
import { filterProductsForBrandModel } from "@/lib/data/model-matching";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { DepartmentBrandCatalogClient } from "@/components/storefront/department-brand-catalog-client";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ brand: string; model: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { brand: brandSlug, model: modelSlug } = await params;
  const [brand, model] = await Promise.all([
    fetchStorefrontBrandBySlug(brandSlug),
    fetchStorefrontModelBySlug(brandSlug, modelSlug),
  ]);
  if (!brand || !model) {
    return buildPageMetadata({
      title: "Model Not Found",
      description: "The requested model could not be found.",
      path: `/used-parts/${brandSlug}/${modelSlug}`,
      noIndex: true,
    });
  }
  return buildPageMetadata({
    title: `${brand.name} ${model.modelNumber} Used OEM Parts`,
    description: `Browse shop-tested used OEM spindles, decks, transaxles, and replacement pulls compatible with the ${brand.name} ${model.modelNumber}.`,
    path: `/used-parts/${brand.slug}/${model.slug}`,
  });
}

export default async function UsedPartsByBrandModelPage({ params }: PageProps) {
  const { brand: brandSlug, model: modelSlug } = await params;
  const [brand, model] = await Promise.all([
    fetchStorefrontBrandBySlug(brandSlug),
    fetchStorefrontModelBySlug(brandSlug, modelSlug),
  ]);
  if (!brand || !model) {
    notFound();
  }

  const [deptProducts, modelDeptCounts] = await Promise.all([
    fetchStorefrontDepartmentProducts("used-parts"),
    fetchModelDepartmentCounts(model),
  ]);

  const modelProducts = filterProductsForBrandModel(deptProducts, model);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Used Parts", path: "/used-parts" },
          { name: brand.name, path: `/used-parts/${brand.slug}` },
          {
            name: model.modelNumber,
            path: `/used-parts/${brand.slug}/${model.slug}`,
          },
        ])}
      />
      <DepartmentBrandCatalogClient
        department="used-parts"
        brand={brand}
        model={model}
        products={modelProducts}
        brandDepartmentCounts={modelDeptCounts}
      />
    </>
  );
}
