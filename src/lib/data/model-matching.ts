import type { StorefrontBrandModel } from "@/lib/data/brand-models-catalog";
import type { StorefrontProduct } from "@/lib/data/dev-storefront";

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeCompact(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Determines whether a storefront product belongs to or fits a specific equipment model.
 * 1. Primary source of truth: explicit admin relational assignment (`product_compatibility`).
 * 2. Safe token fallback: matches the model number as a distinct token in product name/MPN/SKU
 *    within the same brand so previously listed units surface cleanly under their model.
 */
export function productMatchesBrandModel(
  product: StorefrontProduct,
  model: StorefrontBrandModel
): boolean {
  // 1. Explicit relational assignment from Admin (works across brands too, e.g., Kohler engine on Cub Cadet)
  if (product.compatibleModelSlugs.includes(model.slug)) {
    return true;
  }

  // 2. Fallback token match only within the same brand
  if (product.brandSlug !== model.brandSlug) {
    return false;
  }

  const rawModel = model.modelNumber.trim();
  const compactModel = normalizeCompact(rawModel);
  if (compactModel.length < 3) {
    return false;
  }

  // Exact match on MPN, SKU, or cross-reference MPNs
  if (
    normalizeCompact(product.mpn) === compactModel ||
    normalizeCompact(product.sku) === compactModel ||
    product.crossReferenceMpns.some((x) => normalizeCompact(x) === compactModel)
  ) {
    return true;
  }

  // Whole-token match in product name (e.g., "Z930M" matches "John Deere Z930M 60-Inch", not "Z930M-1000" wrongly)
  const flexiblePattern = escapeRegExp(rawModel).replace(/[\s-]+/g, "[\\s-]+");
  const tokenRegex = new RegExp(`(^|[^a-z0-9])${flexiblePattern}([^a-z0-9]|$)`, "i");
  return tokenRegex.test(product.name);
}

export function filterProductsForBrandModel(
  products: StorefrontProduct[],
  model: StorefrontBrandModel
): StorefrontProduct[] {
  return products.filter((p) => productMatchesBrandModel(p, model));
}
