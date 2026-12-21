import { Suspense } from "react";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { ShopCatalogClient } from "@/components/storefront/shop-catalog-client";

export const metadata = buildPageMetadata({
  title: "Shop All Equipment & Parts",
  description:
    "Browse commercial zero-turn mowers, riding tractors, replacement V-twin engines, and genuine OEM lawn mower parts.",
  path: "/shop",
});

export default function ShopAllPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin py-section-sm font-body text-body-md text-on-surface-variant">
          Loading catalog...
        </div>
      }
    >
      <ShopCatalogClient />
    </Suspense>
  );
}
