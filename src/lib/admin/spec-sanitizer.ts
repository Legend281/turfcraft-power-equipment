/**
 * Sanitizes scraped or manually entered product specifications before saving to Supabase.
 * Removes zero-value Shopify shipping-dimension junk (e.g. "Width Weight Height Length: 0 Inch",
 * "0 Gram 0 Inch 0 Inch") and empty placeholders so product cards and spec tables stay spotless.
 */
export function isJunkSpecification(key: string, value: string): boolean {
  const k = key.trim().toLowerCase();
  const v = value.trim().toLowerCase();
  if (!k || !v) return true;
  if (
    k.includes("width weight height") ||
    k.includes("height length") ||
    k === "shipping weight" && /^0(\.0+)?\s*(g|gram|grams|lb|lbs|oz|kg)?$/.test(v)
  ) {
    return true;
  }
  if (
    /^(0(\.0+)?\s*(inch|inches|in|gram|grams|g|lb|lbs|oz|cm|mm|kg)?\s*)+$/i.test(
      v
    )
  ) {
    return true;
  }
  if (v === "n/a" || v === "null" || v === "undefined" || v === "-") {
    return true;
  }
  return false;
}

export function sanitizeProductSpecifications(
  specs: Record<string, string> | undefined | null
): Record<string, string> {
  if (!specs || typeof specs !== "object") return {};
  const clean: Record<string, string> = {};
  for (const [rawKey, rawVal] of Object.entries(specs)) {
    const key = rawKey.trim();
    const val = String(rawVal ?? "").trim();
    if (isJunkSpecification(key, val)) continue;
    clean[key] = val;
  }
  return clean;
}
