import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";
import {
  extractProductFromUrl,
  mirrorRemoteImageToSupabase,
  scanCollectionPageForProductUrls,
  type ExtractedProductDraft,
} from "@/lib/admin/product-url-extractor";
import { parseRawPastedProductText } from "@/lib/admin/raw-product-parser";
import {
  detectCompatibleModelSlugs,
  extractEngineSpecifications,
  generateTurfcraftSku,
  syncProductCompatibilityRows,
} from "@/lib/admin/import-intelligence";
import { classifyProductsBatchWithGemini } from "@/lib/admin/gemini-import-ai";
import { sanitizeProductSpecifications } from "@/lib/admin/spec-sanitizer";
import { inferPartTaxonomyFromTitle } from "@/lib/data/mower-parts-taxonomy";
import { slugify } from "@/lib/utils";
import { pingIndexNow } from "@/lib/seo/indexnow";

export const maxDuration = 60;

const previewRequestSchema = z.object({
  action: z.literal("preview"),
  urls: z.array(z.string().trim().min(5).max(2000)).min(1).max(200),
  defaults: z
    .object({
      department: z
        .enum([
          "auto",
          "new-mowers",
          "used-mowers",
          "new-parts",
          "used-parts",
          "engines",
        ])
        .default("auto"),
      condition: z.enum(["new", "used", "refurbished"]).default("new"),
      status: z.enum(["draft", "published"]).default("draft"),
      priceAdjustPercent: z.number().min(-90).max(500).default(0),
      priceRounding: z
        .enum(["exact", "99", "95", "nearest5", "nearest10"])
        .optional()
        .default("exact"),
      defaultStock: z.number().int().min(0).max(9999).default(5),
    })
    .default({
      department: "auto",
      condition: "new",
      status: "draft",
      priceAdjustPercent: 0,
      priceRounding: "exact",
      defaultStock: 5,
    }),
});

const scanCollectionSchema = z.object({
  action: z.literal("scan-collection"),
  collectionUrl: z.string().trim().min(5).max(2000),
  limit: z.number().int().min(1).max(200).optional().default(200),
});

const parseTextRequestSchema = z.object({
  action: z.literal("parse-text"),
  rawText: z.string().trim().min(15, "Paste product text (at least 15 characters).").max(120_000),
  imageUrls: z.array(z.string().trim().max(2000)).max(6).optional().default([]),
  defaults: z
    .object({
      department: z
        .enum([
          "auto",
          "new-mowers",
          "used-mowers",
          "new-parts",
          "used-parts",
          "engines",
        ])
        .default("auto"),
      brandSlug: z.string().trim().max(120).optional().default("auto"),
      condition: z.enum(["new", "used", "refurbished"]).default("new"),
      status: z.enum(["draft", "published"]).default("draft"),
      priceAdjustPercent: z.number().min(-90).max(500).default(0),
      defaultStock: z.number().int().min(0).max(9999).default(5),
    })
    .default({
      department: "auto",
      brandSlug: "auto",
      condition: "new",
      status: "draft",
      priceAdjustPercent: 0,
      defaultStock: 5,
    }),
});

const clampString = (max: number) => (v: unknown) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

const commitItemSchema = z.object({
  sourceUrl: z.preprocess(clampString(2000), z.string().optional()),
  name: z.preprocess(
    clampString(220),
    z.string().min(3, "Product name must be at least 3 characters")
  ),
  sku: z.preprocess(
    clampString(64),
    z.string().min(2, "SKU must be at least 2 characters")
  ),
  mpn: z.preprocess(clampString(64), z.string()).optional().default(""),
  brandSlug: z.preprocess(clampString(120), z.string()).optional().default(""),
  categorySlug: z.preprocess(clampString(120), z.string()).optional().default(""),
  partSystem: z.preprocess(clampString(80), z.string()).nullable().optional(),
  partType: z.preprocess(clampString(120), z.string()).nullable().optional(),
  condition: z.enum(["new", "used", "refurbished"]).default("new"),
  status: z.enum(["draft", "published"]).default("draft"),
  priceDollars: z.number().min(0).max(1_000_000),
  salePriceDollars: z.number().min(0).max(1_000_000).nullable().optional(),
  shippingClass: z
    .enum(["parcel", "freight_ltl", "local_pickup_only"])
    .default("parcel"),
  quantityOnHand: z.number().int().min(0).max(99999).default(5),
  shortDescription: z.preprocess(clampString(500), z.string()).optional().default(""),
  description: z.preprocess(clampString(8000), z.string()).optional().default(""),
  specifications: z.record(z.string(), z.string()).optional().default({}),
  imageUrls: z
    .preprocess(
      (v) =>
        Array.isArray(v)
          ? v
              .map((u) => (typeof u === "string" ? u.trim().slice(0, 2000) : ""))
              .filter(Boolean)
              .slice(0, 6)
          : [],
      z.array(z.string().min(1).max(2000)).max(6)
    )
    .optional()
    .default([]),
  compatibleModelSlugs: z
    .preprocess(
      (v) =>
        Array.isArray(v)
          ? v
              .map((s) => (typeof s === "string" ? s.trim().slice(0, 160) : ""))
              .filter(Boolean)
              .slice(0, 50)
          : [],
      z.array(z.string().min(1).max(160)).max(50)
    )
    .optional()
    .default([]),
  crossReferenceMpns: z
    .preprocess(
      (v) =>
        Array.isArray(v)
          ? v
              .map((s) => (typeof s === "string" ? s.trim().slice(0, 64) : ""))
              .filter(Boolean)
              .slice(0, 20)
          : [],
      z.array(z.string().min(1).max(64)).max(20)
    )
    .optional()
    .default([]),
  usedYear: z.number().int().min(1960).max(2100).nullable().optional(),
  usedHours: z.number().int().min(0).max(50000).nullable().optional(),
});

const commitRequestSchema = z.object({
  action: z.literal("commit"),
  mirrorImages: z.boolean().default(true),
  items: z.array(commitItemSchema).min(1).max(200),
});

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIdx = 0;

  async function next() {
    while (nextIdx < items.length) {
      const i = nextIdx++;
      results[i] = await worker(items[i]!, i);
    }
  }

  const runners = Array.from({ length: Math.min(limit, items.length) }, () =>
    next()
  );
  await Promise.all(runners);
  return results;
}

async function fetchAllExistingProducts(
  db: Awaited<ReturnType<typeof requireAdminApi>>["db"]
): Promise<Array<{ id: string; sku: string; name: string; slug: string }>> {
  const rows: Array<{ id: string; sku: string; name: string; slug: string }> = [];
  const batchSize = 1000;
  let from = 0;

  while (true) {
    const { data, error } = await db
      .from("products")
      .select("id, sku, name, slug")
      .order("id", { ascending: true })
      .range(from, from + batchSize - 1);

    if (error || !data || data.length === 0) break;
    for (const row of data) {
      rows.push({
        id: row.id,
        sku: (row.sku ?? "").trim(),
        name: row.name ?? "",
        slug: row.slug ?? "",
      });
    }
    if (data.length < batchSize) break;
    from += batchSize;
  }

  return rows;
}

const MOWER_CAT_SET = new Set([
  "zero-turn-riding",
  "zero-turn-mowers",
  "riding-mowers",
  "walk-behind-mowers",
  "used-equipment",
  "lawn-mowers",
]);

async function applyGeminiSmartClassification(params: {
  drafts: ExtractedProductDraft[];
  brands: Array<{ id: string; name: string; slug: string }>;
  categories: Array<{ id: string; name: string; slug: string }>;
  departmentTarget:
    | "auto"
    | "new-mowers"
    | "used-mowers"
    | "new-parts"
    | "used-parts"
    | "engines";
  brandOverride?: string;
  existingBySku: Map<string, { id: string; sku: string; name: string; slug: string }>;
}) {
  const { drafts, brands, categories, departmentTarget, brandOverride, existingBySku } =
    params;

  const okItems = drafts
    .map((d, idx) => ({ d, idx }))
    .filter(({ d }) => d.ok && d.name.trim().length >= 3);

  if (okItems.length === 0) {
    return { enabled: true, appliedCount: 0, totalReady: 0, error: null };
  }

  const aiResult = await classifyProductsBatchWithGemini({
    items: okItems.map(({ d, idx }) => ({
      index: idx,
      name: d.name,
      sourceUrl: d.sourceUrl,
      priceDollars: d.priceDollars,
      brandDetected: d.brandNameDetected,
      shortDescription: d.shortDescription || d.description.slice(0, 220),
      description: d.description,
      specifications: d.specifications,
      sku: d.sku,
      mpn: d.mpn,
    })),
    brands,
    categories,
  });

  if (aiResult.map.size === 0) {
    return {
      enabled: aiResult.enabled,
      appliedCount: 0,
      totalReady: okItems.length,
      error: aiResult.error,
    };
  }

  for (const { d, idx } of okItems) {
    const ai = aiResult.map.get(idx);
    if (!ai) continue;

    d.aiClassified = true;

    // Respect explicit admin department override when not "auto",
    // otherwise let Gemini set the exact department, category, condition, and shipping!
    const effectiveDept =
      departmentTarget === "auto" ? ai.department : departmentTarget;

    if (departmentTarget === "auto") {
      d.condition = ai.condition;
      d.shippingClass = ai.shippingClass;
      if (ai.categorySlug) d.categorySlug = ai.categorySlug;
    } else if (
      (departmentTarget === "new-mowers" || departmentTarget === "used-mowers") &&
      ai.categorySlug &&
      MOWER_CAT_SET.has(ai.categorySlug)
    ) {
      // Refine exact mower subcategory (e.g. walk-behind-mowers vs zero-turn-mowers vs lawn-mowers)
      d.categorySlug =
        departmentTarget === "used-mowers" &&
        categories.some((c) => c.slug === "used-equipment")
          ? "used-equipment"
          : ai.categorySlug;
    }

    if ((!brandOverride || brandOverride === "auto") && ai.brandSlug) {
      d.brandSlug = ai.brandSlug;
    }

    // Apply Gemini's exact part taxonomy (NULL for mowers, "none" for generators/snow blowers/attachments)
    if (effectiveDept === "new-mowers" || effectiveDept === "used-mowers") {
      d.partSystem = null;
      d.partType = null;
    } else if (effectiveDept === "engines") {
      d.partSystem = "engine-parts";
      d.partType = "engine-parts__engine-assembly";
    } else if (ai.partSystem !== null) {
      d.partSystem = ai.partSystem;
      d.partType = ai.partType;
    }

    if (ai.usedYear != null && !d.usedYear) {
      d.usedYear = ai.usedYear;
    }
    if (ai.usedHours != null && d.usedHours == null) {
      d.usedHours = ai.usedHours;
    }

    if (effectiveDept === "engines") {
      d.specifications = sanitizeProductSpecifications(
        extractEngineSpecifications(
          `${d.name}\n${d.description}`,
          d.specifications
        )
      );
    }

    // Re-match equipment models using Gemini's extracted model hints
    const reDetectedModels = detectCompatibleModelSlugs({
      brandSlug: d.brandSlug,
      name: `${d.name} ${ai.modelHints.join(" ")}`,
      mpn: d.mpn,
      sku: d.sku,
      description: d.description,
      specifications: d.specifications,
    });
    if (reDetectedModels.length > 0) {
      d.compatibleModelSlugs = Array.from(
        new Set([...(d.compatibleModelSlugs ?? []), ...reDetectedModels])
      ).slice(0, 30);
    }

    // Regenerate TurfCraft SKU cleanly to match the verified department + brand!
    const regen = generateTurfcraftSku({
      department: effectiveDept,
      brandSlug: d.brandSlug,
      mpn: d.mpn,
      title: d.name,
      seed: d.sourceUrl,
    });
    d.sku = regen.sku;
    if (!d.mpn || d.mpn.startsWith("TC-")) {
      d.mpn = regen.mpn;
    }

    const dup = existingBySku.get(d.sku.toUpperCase());
    d.existingProduct = dup
      ? { id: dup.id, name: dup.name, slug: dup.slug }
      : null;
  }

  return {
    enabled: aiResult.enabled,
    appliedCount: aiResult.appliedCount,
    totalReady: okItems.length,
    error: aiResult.error,
  };
}

export async function POST(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("products.write");
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    // ACTION 0: Scan a category / collection page URL to discover up to 50 product links
    if (body.action === "scan-collection") {
      const parsed = scanCollectionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Provide a valid category URL." },
          { status: 400 }
        );
      }

      const scan = await scanCollectionPageForProductUrls(
        parsed.data.collectionUrl,
        parsed.data.limit
      );
      if (!scan.ok) {
        return NextResponse.json(
          { error: scan.error ?? "No product links found.", blocked: Boolean(scan.blocked) },
          { status: 422 }
        );
      }
      return NextResponse.json(scan);
    }

    // ACTION 1: Fetch & preview 1..200 partner product URLs (UI chunks in 20s for fast streaming)
    if (body.action === "preview") {
      const parsed = previewRequestSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error:
              parsed.error.issues[0]?.message ??
              "Provide between 1 and 200 valid product URLs.",
          },
          { status: 400 }
        );
      }

      const uniqueUrls = Array.from(
        new Set(parsed.data.urls.map((u) => u.trim()).filter(Boolean))
      ).slice(0, 200);

      const [brandsRes, catsRes, existingProducts] = await Promise.all([
        db.from("brands").select("id, name, slug").eq("is_active", true),
        db.from("categories").select("id, name, slug").eq("is_active", true),
        fetchAllExistingProducts(db),
      ]);

      const brands = brandsRes.data ?? [];
      const categories = catsRes.data ?? [];
      const existingBySku = new Map(
        existingProducts.map((p) => [p.sku.trim().toUpperCase(), p])
      );
      const {
        department,
        condition,
        status,
        priceAdjustPercent,
        priceRounding,
        defaultStock,
      } = parsed.data.defaults;

      const drafts: ExtractedProductDraft[] = await runWithConcurrency(
        uniqueUrls,
        5,
        async (url) => {
          const item = await extractProductFromUrl(url, {
            brands,
            categories,
            departmentTarget: department,
            defaultCondition: condition,
            defaultStatus: status,
            priceAdjustPercent,
            priceRounding,
            defaultStock,
          });
          if (item.ok && item.sku) {
            const dup = existingBySku.get(item.sku.toUpperCase());
            item.existingProduct = dup
              ? { id: dup.id, name: dup.name, slug: dup.slug }
              : null;
          }
          return item;
        }
      );

      // Run fast chunked Gemini AI classification pass across all ready items
      const aiStatus = await applyGeminiSmartClassification({
        drafts,
        brands,
        categories,
        departmentTarget: department,
        existingBySku,
      });

      const readyCount = drafts.filter((d) => d.ok).length;
      const blockedCount = drafts.filter((d) => !d.ok && d.blocked).length;
      const failedCount = drafts.filter((d) => !d.ok && !d.blocked).length;

      return NextResponse.json({
        total: drafts.length,
        readyCount,
        blockedCount,
        failedCount,
        aiStatus,
        items: drafts,
      });
    }

    // ACTION 1B: Smart Paste — parse & organize raw copy-pasted text from any site
    if (body.action === "parse-text") {
      const parsed = parseTextRequestSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error:
              parsed.error.issues[0]?.message ??
              "Paste product details to analyze.",
          },
          { status: 400 }
        );
      }

      const [brandsRes, catsRes, existingProducts] = await Promise.all([
        db.from("brands").select("id, name, slug").eq("is_active", true),
        db.from("categories").select("id, name, slug").eq("is_active", true),
        fetchAllExistingProducts(db),
      ]);

      const d = parsed.data.defaults;
      const draft = parseRawPastedProductText({
        rawText: parsed.data.rawText,
        imageUrls: parsed.data.imageUrls,
        brands: brandsRes.data ?? [],
        categories: catsRes.data ?? [],
        departmentTarget: d.department,
        defaultCondition: d.condition,
        defaultStatus: d.status,
        priceAdjustPercent: d.priceAdjustPercent,
        defaultStock: d.defaultStock,
      });

      if (d.brandSlug && d.brandSlug !== "auto") {
        draft.brandSlug = d.brandSlug;
        draft.compatibleModelSlugs = detectCompatibleModelSlugs({
          brandSlug: d.brandSlug,
          name: draft.name,
          mpn: draft.mpn,
          sku: draft.sku,
          description: draft.description,
          specifications: draft.specifications,
        });
      }

      const existingBySku = new Map(
        existingProducts.map((p) => [p.sku.trim().toUpperCase(), p])
      );

      const aiStatus = await applyGeminiSmartClassification({
        drafts: [draft],
        brands: brandsRes.data ?? [],
        categories: catsRes.data ?? [],
        departmentTarget: d.department,
        brandOverride: d.brandSlug,
        existingBySku,
      });

      const dup = existingBySku.get(draft.sku.toUpperCase());
      draft.existingProduct = dup
        ? { id: dup.id, name: dup.name, slug: dup.slug }
        : null;

      return NextResponse.json({ item: draft, aiStatus });
    }

    // ACTION 2: Commit selected previewed products + mirror photos to Supabase Storage
    if (body.action === "commit") {
      const parsed = commitRequestSchema.safeParse(body);
      if (!parsed.success) {
        const firstIssue = parsed.error.issues[0];
        const pathLabel =
          firstIssue && firstIssue.path.length > 0
            ? `${firstIssue.path.join(".")}: `
            : "";
        return NextResponse.json(
          {
            error: firstIssue
              ? `${pathLabel}${firstIssue.message}`
              : "Review your selected product fields before importing.",
          },
          { status: 400 }
        );
      }

      const [brandsRes, catsRes, existingProducts, invRes] = await Promise.all([
        db.from("brands").select("id, slug"),
        db.from("categories").select("id, slug"),
        fetchAllExistingProducts(db),
        db.from("inventory").select("product_id, quantity_on_hand"),
      ]);

      const brandIdBySlug = new Map(
        (brandsRes.data ?? []).map((b) => [b.slug.toLowerCase(), b.id])
      );
      const catIdBySlug = new Map(
        (catsRes.data ?? []).map((c) => [c.slug.toLowerCase(), c.id])
      );
      const existingBySku = new Map(
        existingProducts.map((p) => [p.sku.trim().toUpperCase(), p])
      );
      const existingQtyById = new Map(
        (invRes.data ?? []).map((i) => [i.product_id, i.quantity_on_hand])
      );
      const usedSlugs = new Set(
        existingProducts.map((p) => p.slug.toLowerCase())
      );
      // Track SKUs processed inside this exact commit batch to prevent intra-batch collisions
      const batchSeenSkuNames = new Map<string, string>();

      let createdCount = 0;
      let updatedCount = 0;
      let mirroredImageCount = 0;
      let linkedModelsCount = 0;
      const publishedPaths: string[] = [];
      const errors: Array<{ sku: string; name: string; error: string }> = [];

      for (const item of parsed.data.items) {
        let upperSku = item.sku.trim().toUpperCase();
        const prevBatchName = batchSeenSkuNames.get(upperSku);
        if (
          prevBatchName &&
          prevBatchName.toLowerCase() !== item.name.trim().toLowerCase()
        ) {
          // Two distinct items in the same batch generated the same SKU — auto-dedupe cleanly
          let suffix = 2;
          let candidate = `${upperSku.slice(0, 60)}-${suffix}`;
          while (
            batchSeenSkuNames.has(candidate) ||
            existingBySku.has(candidate)
          ) {
            suffix += 1;
            candidate = `${upperSku.slice(0, 59)}-${suffix}`;
          }
          upperSku = candidate;
        }
        batchSeenSkuNames.set(upperSku, item.name.trim());

        const existing = existingBySku.get(upperSku);
        let resolvedSlug = existing ? existing.slug : slugify(item.name);

        if (!existing) {
          if (!resolvedSlug) resolvedSlug = slugify(upperSku);
          if (usedSlugs.has(resolvedSlug.toLowerCase())) {
            resolvedSlug = `${resolvedSlug}-${slugify(upperSku)}`;
          }
          let suffix = 2;
          while (usedSlugs.has(resolvedSlug.toLowerCase())) {
            resolvedSlug = `${slugify(item.name)}-${suffix++}`;
          }
          usedSlugs.add(resolvedSlug.toLowerCase());
        }

        const priceCents = Math.round(item.priceDollars * 100);
        const salePriceCents =
          item.salePriceDollars != null &&
          item.salePriceDollars < item.priceDollars
            ? Math.round(item.salePriceDollars * 100)
            : null;

        const cleanSpecs = sanitizeProductSpecifications(item.specifications);
        const isMowerCat = MOWER_CAT_SET.has(
          (item.categorySlug ?? "").toLowerCase()
        );
        const inferredTax = inferPartTaxonomyFromTitle({
          name: item.name,
          categorySlug: item.categorySlug,
          isMower: isMowerCat,
        });
        const resolvedPartSystem = isMowerCat
          ? null
          : item.partSystem !== undefined && item.partSystem !== ""
            ? item.partSystem
            : inferredTax.partSystem;
        const resolvedPartType = isMowerCat
          ? null
          : item.partType !== undefined && item.partType !== ""
            ? item.partType
            : inferredTax.partType;

        const basePayload = {
          sku: upperSku,
          mpn: item.mpn.trim() || upperSku,
          name: item.name,
          slug: resolvedSlug,
          brand_id: item.brandSlug
            ? brandIdBySlug.get(item.brandSlug.toLowerCase()) ?? null
            : null,
          category_id: item.categorySlug
            ? catIdBySlug.get(item.categorySlug.toLowerCase()) ?? null
            : null,
          condition: item.condition,
          status: item.status,
          price_cents: priceCents,
          sale_price_cents: salePriceCents,
          shipping_class: item.shippingClass,
          short_description:
            item.shortDescription || item.description.slice(0, 260) || null,
          description: item.description || item.shortDescription || null,
          specifications: cleanSpecs,
          cross_reference_mpns: item.crossReferenceMpns ?? [],
          used_year: item.usedYear ?? null,
          used_hours: item.usedHours ?? null,
          published_at:
            item.status === "published" ? new Date().toISOString() : null,
        };

        const payload = {
          ...basePayload,
          part_system: resolvedPartSystem,
          part_type: resolvedPartType,
        };

        let productId = existing?.id ?? null;
        let isNew = !productId;

        if (productId) {
          let { error: updErr } = await db
            .from("products")
            .update(payload)
            .eq("id", productId);
          if (updErr && /part_system|part_type/i.test(updErr.message ?? "")) {
            const retry = await db
              .from("products")
              .update(basePayload)
              .eq("id", productId);
            updErr = retry.error;
          }
          if (updErr) {
            errors.push({ sku: upperSku, name: item.name, error: updErr.message });
            continue;
          }
          updatedCount += 1;
        } else {
          let { data: inserted, error: insErr } = await db
            .from("products")
            .insert(payload)
            .select("id")
            .single();
          if (insErr && /part_system|part_type/i.test(insErr.message ?? "")) {
            const retry = await db
              .from("products")
              .insert(basePayload)
              .select("id")
              .single();
            inserted = retry.data;
            insErr = retry.error;
          }

          // Self-healing conflict recovery: if SKU already exists (e.g., from an overlapping
          // import request or case difference), fetch that row and seamlessly UPDATE it!
          if (
            insErr &&
            (insErr.code === "23505" ||
              /duplicate key|products_sku_key/i.test(insErr.message ?? "")) &&
            /products_sku_key|sku/i.test(insErr.message ?? "")
          ) {
            const { data: conflictRow } = await db
              .from("products")
              .select("id, slug, name")
              .ilike("sku", upperSku)
              .maybeSingle();

            if (conflictRow) {
              resolvedSlug = conflictRow.slug || resolvedSlug;
              const updatePayload = { ...payload, slug: resolvedSlug };
              const updateBase = { ...basePayload, slug: resolvedSlug };
              let { error: healErr } = await db
                .from("products")
                .update(updatePayload)
                .eq("id", conflictRow.id);
              if (healErr && /part_system|part_type/i.test(healErr.message ?? "")) {
                const retryHeal = await db
                  .from("products")
                  .update(updateBase)
                  .eq("id", conflictRow.id);
                healErr = retryHeal.error;
              }
              if (!healErr) {
                productId = conflictRow.id;
                isNew = false;
                existingBySku.set(upperSku, {
                  id: conflictRow.id,
                  sku: upperSku,
                  name: item.name,
                  slug: resolvedSlug,
                });
                updatedCount += 1;
                insErr = null;
              } else {
                insErr = healErr;
              }
            }
          } else if (
            insErr &&
            (insErr.code === "23505" ||
              /products_slug_key/i.test(insErr.message ?? "")) &&
            /products_slug_key|slug/i.test(insErr.message ?? "")
          ) {
            // Self-healing slug collision: append short unique tag and retry insert once
            resolvedSlug = `${resolvedSlug}-${Date.now().toString(36).slice(-4)}`;
            usedSlugs.add(resolvedSlug.toLowerCase());
            const retrySlug = await db
              .from("products")
              .insert({ ...payload, slug: resolvedSlug })
              .select("id")
              .single();
            inserted = retrySlug.data;
            insErr = retrySlug.error;
          }

          if (!productId) {
            if (insErr || !inserted) {
              errors.push({
                sku: upperSku,
                name: item.name,
                error: insErr?.message ?? "Insert failed",
              });
              continue;
            }
            productId = inserted.id;
            existingBySku.set(upperSku, {
              id: productId,
              sku: upperSku,
              name: item.name,
              slug: resolvedSlug,
            });
            createdCount += 1;
          }
        }

        if (item.status === "published") {
          publishedPaths.push(`/products/${resolvedSlug}`);
        }

        // Automatically link compatible equipment models (explicit or auto-detected)
        const resolvedModelSlugs =
          item.compatibleModelSlugs && item.compatibleModelSlugs.length > 0
            ? item.compatibleModelSlugs
            : detectCompatibleModelSlugs({
                brandSlug: item.brandSlug,
                name: item.name,
                mpn: item.mpn || upperSku,
                sku: upperSku,
                description: item.description || item.shortDescription,
                specifications: item.specifications,
              });
        if (resolvedModelSlugs.length > 0) {
          linkedModelsCount += await syncProductCompatibilityRows(
            db,
            productId,
            resolvedModelSlugs
          );
        }

        const prevQty = existingQtyById.get(productId) ?? 0;
        const nextQty = item.quantityOnHand;
        const delta = nextQty - prevQty;

        await db.from("inventory").upsert({
          product_id: productId,
          quantity_on_hand: nextQty,
          reorder_point: item.shippingClass === "freight_ltl" ? 1 : 5,
          track_inventory: true,
        });

        if (isNew || delta !== 0) {
          await db.from("inventory_movements").insert({
            product_id: productId,
            delta: isNew ? nextQty : delta,
            quantity_after: nextQty,
            movement_type: "csv_import",
            reason: isNew
              ? "Initial stock from Partner URL import"
              : "Stock updated via Partner URL import",
            actor_id: session.userId,
          });
        }

        // Mirror up to 4 product images into Supabase Storage
        if (item.imageUrls.length > 0) {
          const { data: existingImgs } = await db
            .from("product_images")
            .select("id, url")
            .eq("product_id", productId);
          const existingSet = new Set((existingImgs ?? []).map((i) => i.url));
          const hadAnyImages = existingSet.size > 0;
          const sortIdx = existingSet.size;

          // Mirror up to 4 product images in parallel (3-4x faster than sequential!)
          const imagesToProcess = item.imageUrls.slice(0, 4);
          const mirrorResults = await Promise.all(
            imagesToProcess.map(async (remoteUrl, idx) => {
              const isAlreadyLocalOrSupabase =
                remoteUrl.startsWith("/") ||
                remoteUrl.includes(".supabase.co/storage/");
              if (parsed.data.mirrorImages && !isAlreadyLocalOrSupabase) {
                const mirrored = await mirrorRemoteImageToSupabase({
                  imageUrl: remoteUrl,
                  productSlug: resolvedSlug,
                  index: idx,
                  altText: item.name,
                  db,
                  actorId: session.userId,
                });
                if (mirrored) {
                  return { url: mirrored, mirrored: true };
                }
              }
              return { url: remoteUrl, mirrored: false };
            })
          );

          const finalUrls: string[] = [];
          for (const mr of mirrorResults) {
            if (mr.mirrored) mirroredImageCount += 1;
            finalUrls.push(mr.url);
          }

          const toInsert = finalUrls
            .filter((u) => !existingSet.has(u))
            .map((url, idx) => ({
              product_id: productId!,
              url,
              alt_text: item.name,
              sort_order: sortIdx + idx,
              is_primary: !hadAnyImages && idx === 0,
            }));

          if (toInsert.length > 0) {
            await db.from("product_images").insert(toInsert);
          }
        }
      }

      await recordAuditLog({
        actorId: session.userId,
        action: "product.url_import",
        entityType: "product",
        metadata: {
          createdCount,
          updatedCount,
          mirroredImageCount,
          failedCount: errors.length,
        },
      });

      if (publishedPaths.length > 0) {
        void pingIndexNow(publishedPaths);
      }

      return NextResponse.json({
        createdCount,
        updatedCount,
        mirroredImageCount,
        linkedModelsCount,
        errors,
      });
    }

    return NextResponse.json(
      { error: "Unsupported import action." },
      { status: 400 }
    );
  } catch (error) {
    return handleAdminApiError(error);
  }
}
