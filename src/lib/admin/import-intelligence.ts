import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export {
  matchSmartBrandSlug,
  detectCompatibleModelSlugs,
  inferBrandFromModelsInText,
  extractCrossReferenceMpns,
  extractUsedYearAndHours,
  detectUsedConditionSignal,
  parseJunkyardDonorFromText,
  applySmartPriceAdjustment,
  extractEngineSpecifications,
  extractImagesFromClipboardHtml,
  extractCleanOemMpn,
  generateTurfcraftSku,
  type CatalogBrandLite,
  type JunkyardDonorDraft,
  type PriceRoundingMode,
  type SharedImportDepartmentTarget,
} from "@/lib/admin/import-intelligence-shared";

/**
 * Links a product to matching live rows in public.equipment_models via
 * public.product_compatibility (safe upsert, never throws on missing model).
 */
export async function syncProductCompatibilityRows(
  db: SupabaseClient<Database>,
  productId: string,
  modelSlugs: readonly string[]
): Promise<number> {
  const uniqueSlugs = Array.from(
    new Set(modelSlugs.map((s) => s.trim().toLowerCase()).filter(Boolean))
  ).slice(0, 50);

  if (uniqueSlugs.length === 0) return 0;

  const { data: modelRows, error } = await db
    .from("equipment_models")
    .select("id, slug")
    .in("slug", uniqueSlugs);

  if (error || !modelRows || modelRows.length === 0) return 0;

  const rowsToUpsert = modelRows.map((m) => ({
    product_id: productId,
    equipment_model_id: m.id,
  }));

  const { error: upsertErr } = await db
    .from("product_compatibility")
    .upsert(rowsToUpsert, {
      onConflict: "product_id,equipment_model_id",
      ignoreDuplicates: true,
    });

  return upsertErr ? 0 : rowsToUpsert.length;
}

/**
 * Computes the next available Yard Stock # (e.g. JY-2026-01) from live Supabase.
 */
export async function suggestNextYardStockNumber(
  db: SupabaseClient<Database>
): Promise<string> {
  const yr = new Date().getFullYear();
  const { data } = await db
    .from("junkyard_units")
    .select("yard_stock_number");

  let maxNum = 0;
  for (const row of data ?? []) {
    const m = row.yard_stock_number.match(/(\d+)$/);
    if (m?.[1]) {
      const n = Number(m[1]);
      if (Number.isFinite(n)) maxNum = Math.max(maxNum, n);
    }
  }
  return `JY-${yr}-${String(maxNum + 1).padStart(2, "0")}`;
}
