import type { StorefrontBrandModel } from "@/lib/data/brand-models-catalog";
import type { StorefrontProduct } from "@/lib/data/dev-storefront";

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeCompact(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, "");
}

const DECK_WIDTH_SUFFIX =
  "(?:21|22|26|28|30|32|34|36|38|40|42|44|46|48|50|52|54|56|58|60|61|62|64|66|72)";

/**
 * Determines whether a storefront product belongs to or fits a specific equipment model.
 * 1. Primary source of truth: explicit admin relational assignment (`product_compatibility`).
 * 2. Safe token fallback: matches the model number as a distinct token in product name/MPN/SKU
 *    within the same brand (including common deck-width suffixes like `226V61` -> `226V` or
 *    `ISX800-61` -> `ISX 800`) so live inventory surfaces cleanly under its exact model.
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

  // Flexible spacing/hyphen match + optional attached deck width (e.g., "226V61", "526V-52", "ISX800")
  const flexiblePattern = escapeRegExp(rawModel).replace(/[\s-]+/g, "[\\s-]*");
  const tokenRegex = new RegExp(
    `(^|[^a-z0-9])${flexiblePattern}(?:[\\s-]*${DECK_WIDTH_SUFFIX})?([^a-z0-9]|$)`,
    "i"
  );
  if (tokenRegex.test(product.name)) {
    return true;
  }

  // Also check SKU/MPN containing the model + optional deck width (e.g., "226V61-534092")
  if (product.mpn && tokenRegex.test(product.mpn)) {
    return true;
  }

  return false;
}

export function filterProductsForBrandModel(
  products: StorefrontProduct[],
  model: StorefrontBrandModel
): StorefrontProduct[] {
  return products.filter((p) => productMatchesBrandModel(p, model));
}
