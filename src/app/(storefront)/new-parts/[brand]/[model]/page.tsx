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
      description: "The requested model could not be found.",
      path: `/new-parts/${brandSlug}/${modelSlug}`,
      noIndex: true,
    });
  }
  const deptProducts = await fetchStorefrontDepartmentProducts("new-parts");
  const modelProducts = filterProductsForBrandModel(deptProducts, model);

  return buildPageMetadata({
    title: `${brand.name} ${model.modelNumber} New OEM Parts`,
    description: `Shop exact-fit brand-new genuine OEM blades, belts, spindles, deck rebuild kits, and engine parts for the ${brand.name} ${model.modelNumber}.`,
    path: `/new-parts/${brand.slug}/${model.slug}`,
    noIndex: modelProducts.length === 0,
    followWhenNoIndex: true,
  });
}

export default async function NewPartsByBrandModelPage({ params }: PageProps) {
  const { brand: brandSlug, model: modelSlug } = await params;
  const [brand, model] = await Promise.all([
    fetchStorefrontBrandBySlug(brandSlug),
    fetchStorefrontModelBySlug(brandSlug, modelSlug),
  ]);
  if (!brand || !model) {
    notFound();
  }

  // Query all new parts so cross-brand compatible parts (e.g. engine kits tagged to this model) match too
  const [deptProducts, modelDeptCounts] = await Promise.all([
    fetchStorefrontDepartmentProducts("new-parts"),
    fetchModelDepartmentCounts(model),
  ]);

  const modelProducts = filterProductsForBrandModel(deptProducts, model);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "New Parts", path: "/new-parts" },
          { name: brand.name, path: `/new-parts/${brand.slug}` },
          {
            name: model.modelNumber,
            path: `/new-parts/${brand.slug}/${model.slug}`,
          },
        ])}
      />
      {modelProducts.length > 0 && (
        <JsonLd
          data={buildCollectionPageSchema({
            name: `${brand.name} ${model.modelNumber} New OEM Parts`,
            description: `Exact-fit genuine new OEM parts for the ${brand.name} ${model.modelNumber} at TurfCraft Power Equipment.`,
            path: `/new-parts/${brand.slug}/${model.slug}`,
            items: modelProducts.map((p) => ({
              name: p.name,
              path: `/products/${p.slug}`,
              imageUrl: p.imageUrl,
            })),
          })}
        />
      )}
      <DepartmentBrandCatalogClient
        department="new-parts"
        brand={brand}
        model={model}
        products={modelProducts}
        brandDepartmentCounts={modelDeptCounts}
      />
    </>
  );
}
