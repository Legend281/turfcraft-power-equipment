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
import {
  buildBreadcrumbSchema,
  buildCollectionPageSchema,
} from "@/lib/seo/structured-data";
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
      description: "The requested mower model could not be found.",
      path: `/used-mowers/${brandSlug}/${modelSlug}`,
      noIndex: true,
    });
  }
  const deptProducts = await fetchStorefrontDepartmentProducts(
    "used-mowers",
    brand.slug
  );
  const modelProducts = filterProductsForBrandModel(deptProducts, model);

  return buildPageMetadata({
    title: `${brand.name} ${model.modelNumber} Used Mowers`,
    description: `Browse shop-certified pre-owned ${brand.name} ${model.modelNumber} (${model.seriesName}) mowers backed by our 90-day powertrain guarantee.`,
    path: `/used-mowers/${brand.slug}/${model.slug}`,
    noIndex: modelProducts.length === 0,
    followWhenNoIndex: true,
  });
}

export default async function UsedMowersByBrandModelPage({
  params,
}: PageProps) {
  const { brand: brandSlug, model: modelSlug } = await params;
  const [brand, model] = await Promise.all([
    fetchStorefrontBrandBySlug(brandSlug),
    fetchStorefrontModelBySlug(brandSlug, modelSlug),
  ]);
  if (!brand || brand.brandKind === "engine" || !model) {
    notFound();
  }

  const [deptProducts, modelDeptCounts] = await Promise.all([
    fetchStorefrontDepartmentProducts("used-mowers", brand.slug),
    fetchModelDepartmentCounts(model),
  ]);

  const modelProducts = filterProductsForBrandModel(deptProducts, model);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Used Mowers", path: "/used-mowers" },
          { name: brand.name, path: `/used-mowers/${brand.slug}` },
          {
            name: model.modelNumber,
            path: `/used-mowers/${brand.slug}/${model.slug}`,
          },
        ])}
      />
      {modelProducts.length > 0 && (
        <JsonLd
          data={buildCollectionPageSchema({
            name: `${brand.name} ${model.modelNumber} Used Mowers`,
            description: `Shop-certified pre-owned ${brand.name} ${model.modelNumber} (${model.seriesName}) mowers at TurfCraft Power Equipment.`,
            path: `/used-mowers/${brand.slug}/${model.slug}`,
            items: modelProducts.map((p) => ({
              name: p.name,
              path: `/products/${p.slug}`,
              imageUrl: p.imageUrl,
            })),
          })}
        />
      )}
      <DepartmentBrandCatalogClient
        department="used-mowers"
        brand={brand}
        model={model}
        products={modelProducts}
        brandDepartmentCounts={modelDeptCounts}
      />
    </>
  );
}
