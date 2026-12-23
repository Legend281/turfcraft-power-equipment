import { fetchStorefrontBrands } from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { BrandsDirectoryClient } from "@/components/storefront/brands-directory-client";

export const metadata = buildPageMetadata({
  title: "Authorized Mower & Engine Brands Directory",
  description:
    "Browse new mowers, used mowers, new OEM parts, and tested used parts across all supported lawn mower and small-engine manufacturers.",
  path: "/brands",
});

export default async function BrandDirectoryPage() {
  const brands = await fetchStorefrontBrands();
  return <BrandsDirectoryClient brands={brands} />;
}
