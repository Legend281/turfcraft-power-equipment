import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";
import { inferCategoryAndShipping } from "@/lib/admin/product-url-extractor";
import {
  detectCompatibleModelSlugs,
  matchSmartBrandSlug,
  syncProductCompatibilityRows,
} from "@/lib/admin/import-intelligence";
import { pingIndexNow } from "@/lib/seo/indexnow";
import { slugify } from "@/lib/utils";

const CSV_HEADERS = [
  "sku",
  "name",
  "slug",
  "mpn",
  "brand_slug",
  "category_slug",
  "condition",
  "status",
  "price_dollars",
  "sale_price_dollars",
  "shipping_class",
  "quantity_on_hand",
  "reorder_point",
  "short_description",
  "image_url",
  "compatible_models",
] as const;

const MOWER_CAT_SLUGS = new Set([
  "zero-turn-riding",
  "zero-turn-mowers",
  "riding-mowers",
  "walk-behind-mowers",
  "used-equipment",
  "lawn-mowers",
]);

function resolveDepartment(categorySlug: string | null, condition: string) {
  const s = (categorySlug ?? "").toLowerCase();
  if (s === "replacement-engines") return "engines";
  const isMower =
    MOWER_CAT_SLUGS.has(s) || (s.includes("mower") && !s.includes("part"));
  if (isMower) return condition === "new" ? "new-mowers" : "used-mowers";
  return condition === "new" ? "new-parts" : "used-parts";
}

function cleanString(v: unknown): string | undefined {
  if (v == null) return undefined;
  const s = String(v).trim();
  return s.length > 0 ? s : undefined;
}

function parseMoneyNumber(v: unknown): unknown {
  if (v == null) return undefined;
  const s = String(v).trim();
  if (!s) return undefined;
  const stripped = s.replace(/[$,\s]/g, "");
  return Number(stripped);
}

function parseIntOrUndefined(v: unknown): unknown {
  if (v == null) return undefined;
  const s = String(v).trim();
  if (!s) return undefined;
  return Number(s.replace(/[,\s]/g, ""));
}

const csvRowSchema = z.object({
  sku: z.preprocess(
    (v) => (v == null ? "" : String(v).trim()),
    z.string().min(2, "SKU is required (min 2 chars)")
  ),
  name: z.preprocess(
    (v) => (v == null ? "" : String(v).trim()),
    z.string().min(3, "Product name is required (min 3 chars)")
  ),
  slug: z.preprocess(cleanString, z.string().optional()),
  mpn: z.preprocess(cleanString, z.string().optional()),
  brand_slug: z.preprocess(cleanString, z.string().optional()),
  category_slug: z.preprocess(cleanString, z.string().optional()),
  condition: z.preprocess(
    (v) => cleanString(v)?.toLowerCase(),
    z.enum(["new", "used", "refurbished"]).default("new")
  ),
  status: z.preprocess(
    (v) => cleanString(v)?.toLowerCase(),
    z.enum(["draft", "published", "archived"]).default("published")
  ),
  price_dollars: z.preprocess(
    parseMoneyNumber,
    z
      .number({ invalid_type_error: "Enter a valid numeric price" })
      .min(0, "Price must be 0 or higher")
  ),
  sale_price_dollars: z.preprocess(
    parseMoneyNumber,
    z
      .number({ invalid_type_error: "Enter a valid numeric sale price" })
      .min(0, "Sale price must be 0 or higher")
      .optional()
  ),
  shipping_class: z.preprocess(
    (v) => cleanString(v)?.toLowerCase(),
    z.enum(["parcel", "freight_ltl", "local_pickup_only"]).default("parcel")
  ),
  quantity_on_hand: z.preprocess(
    parseIntOrUndefined,
    z.number().int().min(0).default(0)
  ),
  reorder_point: z.preprocess(
    parseIntOrUndefined,
    z.number().int().min(0).default(5)
  ),
  warehouse_bin: z.preprocess(cleanString, z.string().optional()),
  short_description: z.preprocess(cleanString, z.string().optional()),
  image_url: z.preprocess(cleanString, z.string().optional()),
  compatible_models: z.preprocess(cleanString, z.string().optional()),
});

function escapeCsvCell(value: unknown): string {
  const s = value == null ? "" : String(value);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(request: NextRequest) {
  try {
    const { db } = await requireAdminApi("products.read");
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") ?? "export";
    const deptFilter = searchParams.get("dept") ?? "all";

    if (mode === "template") {
      const sampleRows = [
        [
          "TC-NM-JD-5401",
          'John Deere Z335E 42" Zero-Turn Lawn Mower',
          "john-deere-z335e-42-zero-turn-sample",
          "Z335E",
          "john-deere",
          "zero-turn-mowers",
          "new",
          "published",
          "3499.00",
          "",
          "freight_ltl",
          "3",
          "1",
          "20 HP V-twin residential zero-turn with 42-inch Accel Deep deck.",
          "/images/products/zero-turn-commercial.jpg",
          "john-deere-z335e",
        ],
        [
          "TC-NP-CUB-5056",
          'Cub Cadet 54" High-Lift Mower Blade Set (3-Pack)',
          "cub-cadet-54-high-lift-blade-set-sample",
          "742-05056A",
          "cub-cadet",
          "blades-spindles",
          "new",
          "published",
          "64.95",
          "59.95",
          "parcel",
          "24",
          "6",
          "Factory balanced 3-blade high-lift mulching and bagging set for 54-inch decks.",
          "/images/products/deck-rebuild-kit.jpg",
          "cub-cadet-xt2-lx54|cub-cadet-z2-54",
        ],
      ];
      const csv = `${CSV_HEADERS.join(",")}\n${sampleRows
        .map((r) => r.map(escapeCsvCell).join(","))
        .join("\n")}\n`;
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition":
            'attachment; filename="turfcraft-products-template.csv"',
        },
      });
    }

    const [productsRes, brandsRes, catsRes, invRes, imgsRes, compatRes, eqP1, eqP2] =
      await Promise.all([
        db.from("products").select("*").order("created_at", { ascending: false }),
        db.from("brands").select("id, slug"),
        db.from("categories").select("id, slug"),
        db
          .from("inventory")
          .select("product_id, quantity_on_hand, reorder_point"),
        db
          .from("product_images")
          .select("product_id, url, is_primary, sort_order")
          .order("is_primary", { ascending: false })
          .order("sort_order", { ascending: true }),
        db
          .from("product_compatibility")
          .select("product_id, equipment_model_id"),
        db.from("equipment_models").select("id, slug").range(0, 999),
        db.from("equipment_models").select("id, slug").range(1000, 1999),
      ]);

    const brandSlugById = new Map(
      (brandsRes.data ?? []).map((b) => [b.id, b.slug])
    );
    const catSlugById = new Map(
      (catsRes.data ?? []).map((c) => [c.id, c.slug])
    );
    const invById = new Map((invRes.data ?? []).map((i) => [i.product_id, i]));
    const imgById = new Map<string, string>();
    for (const img of imgsRes.data ?? []) {
      if (!imgById.has(img.product_id)) imgById.set(img.product_id, img.url);
    }
    const modelSlugById = new Map(
      [...(eqP1.data ?? []), ...(eqP2.data ?? [])].map((m) => [m.id, m.slug])
    );
    const compatSlugsByProduct = new Map<string, string[]>();
    for (const c of compatRes.data ?? []) {
      const mSlug = modelSlugById.get(c.equipment_model_id);
      if (!mSlug) continue;
      const arr = compatSlugsByProduct.get(c.product_id) ?? [];
      arr.push(mSlug);
      compatSlugsByProduct.set(c.product_id, arr);
    }

    const lines = [CSV_HEADERS.join(",")];
    for (const p of productsRes.data ?? []) {
      const catSlug = p.category_id ? catSlugById.get(p.category_id) ?? "" : "";
      if (deptFilter !== "all") {
        const dept = resolveDepartment(catSlug, p.condition);
        if (dept !== deptFilter) continue;
      }

      const inv = invById.get(p.id);
      const row = [
        p.sku,
        p.name,
        p.slug,
        p.mpn ?? "",
        p.brand_id ? brandSlugById.get(p.brand_id) ?? "" : "",
        catSlug,
        p.condition,
        p.status,
        (p.price_cents / 100).toFixed(2),
        p.sale_price_cents != null
          ? (p.sale_price_cents / 100).toFixed(2)
          : "",
        p.shipping_class,
        inv?.quantity_on_hand ?? 0,
        inv?.reorder_point ?? 5,
        p.short_description ?? "",
        imgById.get(p.id) ?? "",
        (compatSlugsByProduct.get(p.id) ?? []).join("|"),
      ];
      lines.push(row.map(escapeCsvCell).join(","));
    }

    const suffix = deptFilter === "all" ? "catalog" : deptFilter;
    return new NextResponse(`${lines.join("\n")}\n`, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="turfcraft-${suffix}-${new Date()
          .toISOString()
          .slice(0, 10)}.csv"`,
      },
    });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

const importRequestSchema = z.object({
  dryRun: z.boolean().default(true),
  rows: z.array(z.record(z.string(), z.unknown())).min(1).max(1000),
});

export async function POST(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("products.write");
    const body = await request.json();
    const parsedReq = importRequestSchema.safeParse(body);

    if (!parsedReq.success) {
      return NextResponse.json(
        { error: "Provide between 1 and 1,000 CSV rows." },
        { status: 400 }
      );
    }

    const [brandsRes, catsRes, existingRes, existingInvRes] = await Promise.all([
      db.from("brands").select("id, slug, name"),
      db.from("categories").select("id, slug, name"),
      db.from("products").select("id, sku, slug"),
      db.from("inventory").select("product_id, quantity_on_hand"),
    ]);

    const allBrandsList = brandsRes.data ?? [];
    const allCategoriesList = catsRes.data ?? [];

    // Allow matching brands & categories by slug OR display name OR slugified name
    const brandLookup = new Map<string, { id: string; name: string; slug: string }>();
    for (const b of allBrandsList) {
      const entry = { id: b.id, name: b.name, slug: b.slug };
      brandLookup.set(b.slug.toLowerCase(), entry);
      brandLookup.set(b.name.toLowerCase(), entry);
      brandLookup.set(slugify(b.name), entry);
    }

    const catLookup = new Map<string, { id: string; name: string; slug: string }>();
    for (const c of allCategoriesList) {
      const entry = { id: c.id, name: c.name, slug: c.slug };
      catLookup.set(c.slug.toLowerCase(), entry);
      catLookup.set(c.name.toLowerCase(), entry);
      catLookup.set(slugify(c.name), entry);
    }

    const existingBySku = new Map(
      (existingRes.data ?? []).map((p) => [p.sku.toUpperCase(), p])
    );
    const existingQtyByProductId = new Map(
      (existingInvRes.data ?? []).map((i) => [i.product_id, i.quantity_on_hand])
    );
    const usedSlugs = new Set(
      (existingRes.data ?? []).map((p) => p.slug.toLowerCase())
    );

    const seenSkus = new Set<string>();
    const results: Array<{
      rowNumber: number;
      sku: string;
      name: string;
      brandName: string | null;
      categoryName: string | null;
      priceDollars: number | null;
      quantityOnHand: number | null;
      matchedModelsCount?: number;
      action: "create" | "update" | "error";
      valid: boolean;
      errors: string[];
    }> = [];

    const validRecords: Array<{
      rowNumber: number;
      sku: string;
      slug: string;
      data: z.infer<typeof csvRowSchema>;
      brandId: string | null;
      brandSlug: string | null;
      categoryId: string | null;
      existingId: string | null;
    }> = [];

    parsedReq.data.rows.forEach((rawRow, index) => {
      const rowNumber = index + 2; // CSV header is row 1
      // Normalize common TurfCraft, Shopify, and WooCommerce CSV header aliases
      const rawImageCell =
        rawRow.image_url ?? rawRow.image_src ?? rawRow.images ?? rawRow.image;
      const firstImage =
        typeof rawImageCell === "string"
          ? rawImageCell.split(",")[0]?.trim()
          : rawImageCell;
      const rawDesc =
        rawRow.short_description ??
        rawRow["body_(html)"] ??
        rawRow.body_html ??
        rawRow.description;
      const cleanDesc =
        typeof rawDesc === "string"
          ? rawDesc.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 400)
          : rawDesc;

      const normalizedRow: Record<string, unknown> = {
        ...rawRow,
        sku: rawRow.sku ?? rawRow.variant_sku,
        name: rawRow.name ?? rawRow.title,
        slug: rawRow.slug ?? rawRow.handle,
        brand_slug: rawRow.brand_slug ?? rawRow.brand ?? rawRow.vendor,
        category_slug: rawRow.category_slug ?? rawRow.category ?? rawRow.type,
        price_dollars:
          rawRow.price_dollars ??
          rawRow.price ??
          rawRow.regular_price ??
          rawRow.variant_price,
        sale_price_dollars:
          rawRow.sale_price_dollars ??
          rawRow.sale_price ??
          rawRow.variant_compare_at_price,
        quantity_on_hand:
          rawRow.quantity_on_hand ??
          rawRow.quantity ??
          rawRow.stock ??
          rawRow.variant_inventory_qty,
        short_description: cleanDesc,
        image_url: firstImage,
      };

      const errors: string[] = [];
      const rowCheck = csvRowSchema.safeParse(normalizedRow);
      if (!rowCheck.success) {
        for (const issue of rowCheck.error.issues) {
          errors.push(`${issue.path.join(".") || "row"}: ${issue.message}`);
        }
        results.push({
          rowNumber,
          sku: String(normalizedRow.sku ?? "").trim(),
          name: String(normalizedRow.name ?? "").trim(),
          brandName: null,
          categoryName: null,
          priceDollars: null,
          quantityOnHand: null,
          action: "error",
          valid: false,
          errors,
        });
        return;
      }

      const d = rowCheck.data;
      const upperSku = d.sku.toUpperCase();
      if (seenSkus.has(upperSku)) {
        errors.push(`Duplicate SKU "${upperSku}" inside uploaded CSV.`);
      }
      seenSkus.add(upperSku);

      if (
        d.sale_price_dollars !== undefined &&
        d.sale_price_dollars > d.price_dollars
      ) {
        errors.push("Sale price cannot be higher than regular price.");
      }

      let brandMatch: { id: string; name: string; slug?: string } | undefined;
      if (d.brand_slug) {
        const key = d.brand_slug.toLowerCase();
        brandMatch = brandLookup.get(key) ?? brandLookup.get(slugify(d.brand_slug));
        if (!brandMatch) {
          const smartSlug = matchSmartBrandSlug({
            detectedBrand: d.brand_slug,
            title: d.name,
            description: d.short_description,
            brands: allBrandsList,
          });
          if (smartSlug) {
            brandMatch = brandLookup.get(smartSlug.toLowerCase());
          }
        }
        if (!brandMatch) {
          errors.push(`Unknown brand "${d.brand_slug}".`);
        }
      } else {
        const autoSlug = matchSmartBrandSlug({
          detectedBrand: null,
          title: d.name,
          description: d.short_description,
          brands: allBrandsList,
        });
        if (autoSlug) {
          brandMatch = brandLookup.get(autoSlug.toLowerCase());
        }
      }

      let catMatch: { id: string; name: string; slug: string } | undefined;
      if (d.category_slug) {
        const key = d.category_slug.toLowerCase();
        catMatch = catLookup.get(key) ?? catLookup.get(slugify(d.category_slug));
        if (!catMatch) {
          errors.push(`Unknown category "${d.category_slug}".`);
        }
      } else {
        const inferred = inferCategoryAndShipping(
          d.name,
          d.short_description ?? "",
          d.condition,
          allCategoriesList
        );
        if (inferred.categorySlug) {
          catMatch = catLookup.get(inferred.categorySlug.toLowerCase());
        }
      }

      const existing = existingBySku.get(upperSku);
      let resolvedSlug = existing
        ? existing.slug
        : d.slug
          ? slugify(d.slug)
          : slugify(d.name);

      // Avoid unique slug collisions for brand-new products
      if (!existing) {
        if (!resolvedSlug) resolvedSlug = slugify(upperSku);
        if (usedSlugs.has(resolvedSlug.toLowerCase())) {
          resolvedSlug = `${resolvedSlug}-${slugify(upperSku)}`;
        }
        usedSlugs.add(resolvedSlug.toLowerCase());
      }

      if (errors.length > 0) {
        results.push({
          rowNumber,
          sku: upperSku,
          name: d.name,
          brandName: brandMatch?.name ?? null,
          categoryName: catMatch?.name ?? null,
          priceDollars: d.price_dollars,
          quantityOnHand: d.quantity_on_hand,
          action: "error",
          valid: false,
          errors,
        });
        return;
      }

      const explicitModels = d.compatible_models
        ? d.compatible_models
            .split(/[|,;]+/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
      const detectedModels =
        explicitModels.length > 0
          ? explicitModels
          : brandMatch?.slug
            ? detectCompatibleModelSlugs({
                brandSlug: brandMatch.slug,
                name: d.name,
                mpn: d.mpn ?? upperSku,
                sku: upperSku,
                description: d.short_description ?? "",
              })
            : [];

      results.push({
        rowNumber,
        sku: upperSku,
        name: d.name,
        brandName: brandMatch?.name ?? null,
        categoryName: catMatch?.name ?? null,
        priceDollars: d.price_dollars,
        quantityOnHand: d.quantity_on_hand,
        matchedModelsCount: detectedModels.length,
        action: existing ? "update" : "create",
        valid: true,
        errors: [],
      });

      validRecords.push({
        rowNumber,
        sku: upperSku,
        slug: resolvedSlug,
        data: d,
        brandId: brandMatch?.id ?? null,
        brandSlug: brandMatch?.slug ?? null,
        categoryId: catMatch?.id ?? null,
        existingId: existing?.id ?? null,
      });
    });

    if (parsedReq.data.dryRun) {
      const createCount = results.filter((r) => r.action === "create").length;
      const updateCount = results.filter((r) => r.action === "update").length;
      return NextResponse.json({
        dryRun: true,
        totalRows: results.length,
        validCount: validRecords.length,
        createCount,
        updateCount,
        errorCount: results.length - validRecords.length,
        results,
      });
    }

    let createdCount = 0;
    let updatedCount = 0;
    let linkedModelsCount = 0;
    const publishedPaths: string[] = [];
    const importErrors: Array<{ rowNumber: number; sku: string; error: string }> =
      [];

    for (const rec of validRecords) {
      const priceCents = Math.round(rec.data.price_dollars * 100);
      const salePriceCents =
        rec.data.sale_price_dollars !== undefined
          ? Math.round(rec.data.sale_price_dollars * 100)
          : null;

      const payload = {
        sku: rec.sku,
        name: rec.data.name,
        slug: rec.slug,
        mpn: rec.data.mpn || null,
        brand_id: rec.brandId,
        category_id: rec.categoryId,
        condition: rec.data.condition,
        status: rec.data.status,
        price_cents: priceCents,
        sale_price_cents: salePriceCents,
        shipping_class: rec.data.shipping_class,
        short_description: rec.data.short_description || null,
        published_at:
          rec.data.status === "published" ? new Date().toISOString() : null,
      };

      let productId = rec.existingId;
      const isNew = !productId;

      if (productId) {
        const { error } = await db
          .from("products")
          .update(payload)
          .eq("id", productId);
        if (error) {
          importErrors.push({
            rowNumber: rec.rowNumber,
            sku: rec.sku,
            error: error.message,
          });
          continue;
        }
        updatedCount += 1;
      } else {
        const { data: inserted, error } = await db
          .from("products")
          .insert(payload)
          .select("id")
          .single();
        if (error || !inserted) {
          importErrors.push({
            rowNumber: rec.rowNumber,
            sku: rec.sku,
            error: error?.message ?? "Insert failed",
          });
          continue;
        }
        productId = inserted.id;
        createdCount += 1;
      }

      const prevQty = existingQtyByProductId.get(productId) ?? 0;
      const nextQty = rec.data.quantity_on_hand;
      const qtyDelta = nextQty - prevQty;

      await db.from("inventory").upsert({
        product_id: productId,
        quantity_on_hand: nextQty,
        reorder_point: rec.data.reorder_point,
        ...(rec.data.warehouse_bin
          ? { warehouse_bin: rec.data.warehouse_bin }
          : {}),
        track_inventory: true,
      });

      if (isNew || qtyDelta !== 0) {
        await db.from("inventory_movements").insert({
          product_id: productId,
          delta: isNew ? nextQty : qtyDelta,
          quantity_after: nextQty,
          movement_type: "csv_import",
          reason: isNew
            ? "Initial stock from CSV import"
            : "Stock updated via CSV import",
          actor_id: session.userId,
        });
      }

      if (rec.data.status === "published") {
        publishedPaths.push(`/products/${rec.slug}`);
      }

      const explicitModels = (rec.data.compatible_models ?? "")
        .split(/[|,;]+/)
        .map((s) => slugify(s))
        .filter(Boolean);
      const resolvedBrandSlug =
        rec.brandSlug ??
        matchSmartBrandSlug({
          detectedBrand: rec.data.brand_slug ?? null,
          title: rec.data.name,
          description: rec.data.short_description,
          brands: allBrandsList,
        });
      const modelSlugs =
        explicitModels.length > 0
          ? explicitModels
          : detectCompatibleModelSlugs({
              brandSlug: resolvedBrandSlug,
              name: rec.data.name,
              mpn: rec.data.mpn || rec.sku,
              sku: rec.sku,
              description: rec.data.short_description,
            });
      if (modelSlugs.length > 0) {
        linkedModelsCount += await syncProductCompatibilityRows(
          db,
          productId,
          modelSlugs
        );
      }

      if (rec.data.image_url) {
        const { data: existingImgs } = await db
          .from("product_images")
          .select("id, url")
          .eq("product_id", productId);

        const alreadyExists = (existingImgs ?? []).some(
          (img) => img.url === rec.data.image_url
        );
        if (!alreadyExists) {
          const hasAny = (existingImgs ?? []).length > 0;
          await db.from("product_images").insert({
            product_id: productId,
            url: rec.data.image_url,
            alt_text: rec.data.name,
            sort_order: hasAny ? (existingImgs?.length ?? 1) : 0,
            is_primary: !hasAny,
          });
        }
      }
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "product.csv_import",
      entityType: "product",
      metadata: {
        createdCount,
        updatedCount,
        failedCount: importErrors.length,
      },
    });

    if (publishedPaths.length > 0) {
      void pingIndexNow(publishedPaths);
    }

    return NextResponse.json({
      dryRun: false,
      createdCount,
      updatedCount,
      linkedModelsCount,
      importErrors,
      results,
    });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
