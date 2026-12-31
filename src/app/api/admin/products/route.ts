import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";
import { productWriteSchema } from "@/lib/validations/catalog";
import { sanitizeProductSpecifications } from "@/lib/admin/spec-sanitizer";
import { inferPartTaxonomyFromTitle } from "@/lib/data/mower-parts-taxonomy";
import { slugify } from "@/lib/utils";
import { pingIndexNow } from "@/lib/seo/indexnow";

const createProductPayloadSchema = productWriteSchema.and(
  z.object({
    images: z
      .array(
        z.object({
          url: z.string().trim().min(1),
          altText: z.string().trim().max(240).optional().nullable(),
          isPrimary: z.boolean().optional(),
        })
      )
      .optional()
      .default([]),
  })
);

export async function GET(request: NextRequest) {
  try {
    const { db } = await requireAdminApi("products.read");
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() ?? "";
    const status = searchParams.get("status")?.trim() ?? "";
    const condition = searchParams.get("condition")?.trim() ?? "";
    const brandId = searchParams.get("brandId")?.trim() ?? "";
    const categoryId = searchParams.get("categoryId")?.trim() ?? "";
    const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
    const pageSize = Math.min(
      100,
      Math.max(10, Number(searchParams.get("pageSize") ?? "25") || 25)
    );
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = db
      .from("products")
      .select(
        "id, sku, mpn, name, slug, brand_id, category_id, condition, status, price_cents, sale_price_cents, shipping_class, is_featured, is_bestseller, updated_at, created_at",
        { count: "exact" }
      )
      .order("updated_at", { ascending: false })
      .range(from, to);

    if (q) {
      query = query.or(
        `name.ilike.%${q}%,sku.ilike.%${q}%,mpn.ilike.%${q}%,slug.ilike.%${q}%`
      );
    }
    if (status === "draft" || status === "published" || status === "archived") {
      query = query.eq("status", status);
    }
    if (
      condition === "new" ||
      condition === "used" ||
      condition === "refurbished"
    ) {
      query = query.eq("condition", condition);
    }
    if (brandId) {
      query = query.eq("brand_id", brandId);
    }
    if (categoryId) {
      query = query.eq("category_id", categoryId);
    }

    const { data: products, error, count } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const productIds = (products ?? []).map((p) => p.id);
    const [imagesRes, invRes, brandsRes, catsRes] = await Promise.all([
      productIds.length > 0
        ? db
            .from("product_images")
            .select("product_id, url, is_primary, sort_order")
            .in("product_id", productIds)
            .order("is_primary", { ascending: false })
            .order("sort_order", { ascending: true })
        : Promise.resolve({ data: [] }),
      productIds.length > 0
        ? db
            .from("inventory")
            .select("product_id, quantity_on_hand, reorder_point, warehouse_bin")
            .in("product_id", productIds)
        : Promise.resolve({ data: [] }),
      db.from("brands").select("id, name, slug"),
      db.from("categories").select("id, name, slug"),
    ]);

    const imageByProduct = new Map<string, string>();
    for (const img of imagesRes.data ?? []) {
      if (!imageByProduct.has(img.product_id)) {
        imageByProduct.set(img.product_id, img.url);
      }
    }
    const invByProduct = new Map(
      (invRes.data ?? []).map((row) => [row.product_id, row])
    );
    const brandMap = new Map((brandsRes.data ?? []).map((b) => [b.id, b]));
    const catMap = new Map((catsRes.data ?? []).map((c) => [c.id, c]));

    const items = (products ?? []).map((p) => {
      const inv = invByProduct.get(p.id);
      return {
        ...p,
        imageUrl: imageByProduct.get(p.id) ?? null,
        brandName: p.brand_id ? brandMap.get(p.brand_id)?.name ?? null : null,
        categoryName: p.category_id
          ? catMap.get(p.category_id)?.name ?? null
          : null,
        quantityOnHand: inv?.quantity_on_hand ?? 0,
        reorderPoint: inv?.reorder_point ?? 5,
        warehouseBin: inv?.warehouse_bin ?? null,
      };
    });

    return NextResponse.json({
      items,
      total: count ?? items.length,
      page,
      pageSize,
    });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("products.write");
    const raw = await request.json();

    if (raw && typeof raw === "object" && !raw.slug && typeof raw.name === "string") {
      raw.slug = slugify(raw.name);
    }

    const parsed = createProductPayloadSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid product data.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const cleanSpecs = sanitizeProductSpecifications(input.specifications);

    let categorySlug: string | null = null;
    if (input.categoryId) {
      const { data: catRow } = await db
        .from("categories")
        .select("slug")
        .eq("id", input.categoryId)
        .maybeSingle();
      categorySlug = catRow?.slug ?? null;
    }
    const isMowerCat =
      categorySlug != null &&
      [
        "zero-turn-riding",
        "zero-turn-mowers",
        "riding-mowers",
        "walk-behind-mowers",
        "used-equipment",
        "lawn-mowers",
      ].includes(categorySlug);
    const inferredTax = inferPartTaxonomyFromTitle({
      name: input.name,
      categorySlug,
      isMower: isMowerCat,
    });
    const resolvedPartSystem =
      input.partSystem !== undefined
        ? input.partSystem || null
        : inferredTax.partSystem;
    const resolvedPartType =
      input.partType !== undefined
        ? input.partType || null
        : inferredTax.partType;

    const baseInsert = {
      sku: input.sku.toUpperCase(),
      mpn: input.mpn || null,
      cross_reference_mpns: input.crossReferenceMpns,
      name: input.name,
      slug: input.slug,
      brand_id: input.brandId || null,
      category_id: input.categoryId || null,
      condition: input.condition,
      status: input.status,
      short_description: input.shortDescription || null,
      description: input.description || null,
      specifications: cleanSpecs,
      price_cents: input.priceCents,
      sale_price_cents: input.salePriceCents ?? null,
      cost_cents: input.costCents ?? null,
      shipping_class: input.shippingClass,
      weight_lbs: input.weightLbs ?? null,
      is_featured: input.isFeatured,
      is_bestseller: input.isBestseller,
      moonpay_eligible: input.moonpayEligible,
      used_year: input.usedYear ?? null,
      used_hours: input.usedHours ?? null,
      used_inspection_notes: input.usedInspectionNotes || null,
      seo_title: input.seoTitle || null,
      seo_description: input.seoDescription || null,
      published_at:
        input.status === "published" ? new Date().toISOString() : null,
    };

    let { data: created, error: insertError } = await db
      .from("products")
      .insert({
        ...baseInsert,
        part_system: resolvedPartSystem,
        part_type: resolvedPartType,
      })
      .select("id, sku, slug, name, status")
      .single();

    if (
      insertError &&
      /part_system|part_type/i.test(insertError.message ?? "")
    ) {
      const retry = await db
        .from("products")
        .insert(baseInsert)
        .select("id, sku, slug, name, status")
        .single();
      created = retry.data;
      insertError = retry.error;
    }

    if (insertError || !created) {
      const isConflict = insertError?.code === "23505";
      return NextResponse.json(
        {
          error: isConflict
            ? "A product with that SKU or URL slug already exists."
            : insertError?.message ?? "Failed to create product.",
        },
        { status: isConflict ? 409 : 400 }
      );
    }

    // Create inventory row
    await db.from("inventory").upsert({
      product_id: created.id,
      quantity_on_hand: input.quantityOnHand,
      reorder_point: input.reorderPoint,
      warehouse_bin: input.warehouseBin || null,
      track_inventory: true,
    });

    if (input.quantityOnHand > 0) {
      await db.from("inventory_movements").insert({
        product_id: created.id,
        delta: input.quantityOnHand,
        quantity_after: input.quantityOnHand,
        movement_type: "initial",
        reason: "Initial stock on product creation",
        actor_id: session.userId,
      });
    }

    // Insert images
    if (input.images.length > 0) {
      const hasPrimary = input.images.some((img) => img.isPrimary);
      await db.from("product_images").insert(
        input.images.map((img, idx) => ({
          product_id: created.id,
          url: img.url,
          alt_text: img.altText || input.name,
          sort_order: idx,
          is_primary: hasPrimary ? Boolean(img.isPrimary) : idx === 0,
        }))
      );
    }

    // Insert compatible models
    if (input.compatibleModelIds.length > 0) {
      await db.from("product_compatibility").insert(
        input.compatibleModelIds.map((modelId) => ({
          product_id: created.id,
          equipment_model_id: modelId,
          is_verified: true,
        }))
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "product.create",
      entityType: "product",
      entityId: created.id,
      metadata: { sku: created.sku, slug: created.slug, status: created.status },
    });

    if (created.status === "published") {
      void pingIndexNow([`/products/${created.slug}`]);
    }

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
