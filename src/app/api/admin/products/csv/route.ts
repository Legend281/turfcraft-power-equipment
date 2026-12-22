import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";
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
  "warehouse_bin",
  "short_description",
  "image_url",
] as const;

const csvRowSchema = z.object({
  sku: z.string().trim().min(2, "SKU is required"),
  name: z.string().trim().min(3, "Product name is required"),
  slug: z.string().trim().optional(),
  mpn: z.string().trim().optional(),
  brand_slug: z.string().trim().optional(),
  category_slug: z.string().trim().optional(),
  condition: z.enum(["new", "used", "refurbished"]).default("new"),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  price_dollars: z.coerce.number().min(0, "Price must be >= 0"),
  sale_price_dollars: z
    .union([z.literal(""), z.coerce.number().min(0)])
    .optional(),
  shipping_class: z
    .enum(["parcel", "freight_ltl", "local_pickup_only"])
    .default("parcel"),
  quantity_on_hand: z.coerce.number().int().min(0).default(0),
  reorder_point: z.coerce.number().int().min(0).default(5),
  warehouse_bin: z.string().trim().optional(),
  short_description: z.string().trim().optional(),
  image_url: z.string().trim().optional(),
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

    if (mode === "template") {
      const sampleRow = [
        "TC-OEM-SAMPLE-01",
        'Cub Cadet 54" High-Lift Mower Blade Set (3-Pack)',
        "cub-cadet-54-high-lift-blade-set",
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
        "BIN-B12",
        "Factory balanced 3-blade high-lift mulching and bagging set for 54-inch decks.",
        "/images/products/deck-rebuild-kit.jpg",
      ];
      const csv = `${CSV_HEADERS.join(",")}\n${sampleRow.map(escapeCsvCell).join(",")}\n`;
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition":
            'attachment; filename="turfcraft-products-template.csv"',
        },
      });
    }

    const [productsRes, brandsRes, catsRes, invRes, imgsRes] = await Promise.all([
      db.from("products").select("*").order("created_at", { ascending: false }),
      db.from("brands").select("id, slug"),
      db.from("categories").select("id, slug"),
      db
        .from("inventory")
        .select("product_id, quantity_on_hand, reorder_point, warehouse_bin"),
      db
        .from("product_images")
        .select("product_id, url, is_primary, sort_order")
        .order("is_primary", { ascending: false })
        .order("sort_order", { ascending: true }),
    ]);

    const brandSlugById = new Map((brandsRes.data ?? []).map((b) => [b.id, b.slug]));
    const catSlugById = new Map((catsRes.data ?? []).map((c) => [c.id, c.slug]));
    const invById = new Map((invRes.data ?? []).map((i) => [i.product_id, i]));
    const imgById = new Map<string, string>();
    for (const img of imgsRes.data ?? []) {
      if (!imgById.has(img.product_id)) imgById.set(img.product_id, img.url);
    }

    const lines = [CSV_HEADERS.join(",")];
    for (const p of productsRes.data ?? []) {
      const inv = invById.get(p.id);
      const row = [
        p.sku,
        p.name,
        p.slug,
        p.mpn ?? "",
        p.brand_id ? brandSlugById.get(p.brand_id) ?? "" : "",
        p.category_id ? catSlugById.get(p.category_id) ?? "" : "",
        p.condition,
        p.status,
        (p.price_cents / 100).toFixed(2),
        p.sale_price_cents != null ? (p.sale_price_cents / 100).toFixed(2) : "",
        p.shipping_class,
        inv?.quantity_on_hand ?? 0,
        inv?.reorder_point ?? 5,
        inv?.warehouse_bin ?? "",
        p.short_description ?? "",
        imgById.get(p.id) ?? "",
      ];
      lines.push(row.map(escapeCsvCell).join(","));
    }

    return new NextResponse(`${lines.join("\n")}\n`, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="turfcraft-catalog-${new Date()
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

    const [brandsRes, catsRes, existingRes] = await Promise.all([
      db.from("brands").select("id, slug, name"),
      db.from("categories").select("id, slug, name"),
      db.from("products").select("id, sku, slug"),
    ]);

    const brandBySlug = new Map(
      (brandsRes.data ?? []).map((b) => [b.slug.toLowerCase(), b.id])
    );
    const catBySlug = new Map(
      (catsRes.data ?? []).map((c) => [c.slug.toLowerCase(), c.id])
    );
    const existingBySku = new Map(
      (existingRes.data ?? []).map((p) => [p.sku.toUpperCase(), p])
    );

    const seenSkus = new Set<string>();
    const results: Array<{
      rowNumber: number;
      sku: string;
      name: string;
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
      categoryId: string | null;
      existingId: string | null;
    }> = [];

    parsedReq.data.rows.forEach((rawRow, index) => {
      const rowNumber = index + 2; // CSV header is row 1
      const errors: string[] = [];
      const rowCheck = csvRowSchema.safeParse(rawRow);
      if (!rowCheck.success) {
        for (const issue of rowCheck.error.issues) {
          errors.push(`${issue.path.join(".") || "row"}: ${issue.message}`);
        }
        results.push({
          rowNumber,
          sku: String(rawRow.sku ?? ""),
          name: String(rawRow.name ?? ""),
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

      const saleVal =
        d.sale_price_dollars === "" || d.sale_price_dollars === undefined
          ? null
          : Number(d.sale_price_dollars);
      if (saleVal !== null && saleVal > d.price_dollars) {
        errors.push("sale_price_dollars cannot exceed price_dollars.");
      }

      let brandId: string | null = null;
      if (d.brand_slug) {
        brandId = brandBySlug.get(d.brand_slug.toLowerCase()) ?? null;
        if (!brandId) {
          errors.push(`Unknown brand_slug "${d.brand_slug}".`);
        }
      }

      let categoryId: string | null = null;
      if (d.category_slug) {
        categoryId = catBySlug.get(d.category_slug.toLowerCase()) ?? null;
        if (!categoryId) {
          errors.push(`Unknown category_slug "${d.category_slug}".`);
        }
      }

      const existing = existingBySku.get(upperSku);
      const resolvedSlug = d.slug ? slugify(d.slug) : slugify(d.name);

      if (errors.length > 0) {
        results.push({
          rowNumber,
          sku: upperSku,
          name: d.name,
          action: "error",
          valid: false,
          errors,
        });
        return;
      }

      results.push({
        rowNumber,
        sku: upperSku,
        name: d.name,
        action: existing ? "update" : "create",
        valid: true,
        errors: [],
      });

      validRecords.push({
        rowNumber,
        sku: upperSku,
        slug: existing ? existing.slug : resolvedSlug,
        data: d,
        brandId,
        categoryId,
        existingId: existing?.id ?? null,
      });
    });

    if (parsedReq.data.dryRun) {
      return NextResponse.json({
        dryRun: true,
        totalRows: results.length,
        validCount: validRecords.length,
        errorCount: results.length - validRecords.length,
        results,
      });
    }

    let createdCount = 0;
    let updatedCount = 0;
    const importErrors: Array<{ rowNumber: number; sku: string; error: string }> =
      [];

    for (const rec of validRecords) {
      const priceCents = Math.round(rec.data.price_dollars * 100);
      const salePriceCents =
        rec.data.sale_price_dollars === "" ||
        rec.data.sale_price_dollars === undefined
          ? null
          : Math.round(Number(rec.data.sale_price_dollars) * 100);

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

      await db.from("inventory").upsert({
        product_id: productId,
        quantity_on_hand: rec.data.quantity_on_hand,
        reorder_point: rec.data.reorder_point,
        warehouse_bin: rec.data.warehouse_bin || null,
        track_inventory: true,
      });

      await db.from("inventory_movements").insert({
        product_id: productId,
        delta: 0,
        quantity_after: rec.data.quantity_on_hand,
        movement_type: "csv_import",
        reason: "Bulk CSV catalog import",
        actor_id: session.userId,
      });

      if (rec.data.image_url) {
        const { data: existingImgs } = await db
          .from("product_images")
          .select("id")
          .eq("product_id", productId)
          .limit(1);
        if (!existingImgs || existingImgs.length === 0) {
          await db.from("product_images").insert({
            product_id: productId,
            url: rec.data.image_url,
            alt_text: rec.data.name,
            sort_order: 0,
            is_primary: true,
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

    return NextResponse.json({
      dryRun: false,
      createdCount,
      updatedCount,
      importErrors,
      results,
    });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
