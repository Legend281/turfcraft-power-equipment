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
import { pingIndexNow } from "@/lib/seo/indexnow";
import type { Database } from "@/types/database";

const quickPatchSchema = z.object({
  status: z.enum(["draft", "published", "archived"]).optional(),
  isFeatured: z.boolean().optional(),
  isBestseller: z.boolean().optional(),
  priceCents: z.number().int().min(0).optional(),
  salePriceCents: z.number().int().min(0).nullable().optional(),
});

const fullUpdateSchema = productWriteSchema.and(
  z.object({
    images: z
      .array(
        z.object({
          url: z.string().trim().min(1),
          altText: z.string().trim().max(240).optional().nullable(),
          isPrimary: z.boolean().optional(),
        })
      )
      .optional(),
  })
);

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { db } = await requireAdminApi("products.read");
    const { id } = await context.params;

    const [{ data: product, error }, imagesRes, invRes, compatRes] =
      await Promise.all([
        db.from("products").select("*").eq("id", id).maybeSingle(),
        db
          .from("product_images")
          .select("*")
          .eq("product_id", id)
          .order("sort_order", { ascending: true }),
        db.from("inventory").select("*").eq("product_id", id).maybeSingle(),
        db
          .from("product_compatibility")
          .select("equipment_model_id")
          .eq("product_id", id),
      ]);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    return NextResponse.json({
      product,
      images: imagesRes.data ?? [],
      inventory: invRes.data ?? null,
      compatibleModelIds: (compatRes.data ?? []).map(
        (c) => c.equipment_model_id
      ),
    });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { session, db } = await requireAdminApi("products.write");
    const { id } = await context.params;
    const raw = await request.json();

    // Support quick toggle updates (e.g. status publish/unpublish from products table)
    if (raw && typeof raw === "object" && !("name" in raw) && !("sku" in raw)) {
      const quick = quickPatchSchema.safeParse(raw);
      if (!quick.success) {
        return NextResponse.json(
          { error: quick.error.issues[0]?.message ?? "Invalid patch payload." },
          { status: 400 }
        );
      }
      const updatePayload: Database["public"]["Tables"]["products"]["Update"] =
        {};
      if (quick.data.status !== undefined) {
        updatePayload.status = quick.data.status;
        if (quick.data.status === "published") {
          updatePayload.published_at = new Date().toISOString();
        }
      }
      if (quick.data.isFeatured !== undefined) {
        updatePayload.is_featured = quick.data.isFeatured;
      }
      if (quick.data.isBestseller !== undefined) {
        updatePayload.is_bestseller = quick.data.isBestseller;
      }
      if (quick.data.priceCents !== undefined) {
        updatePayload.price_cents = quick.data.priceCents;
      }
      if (quick.data.salePriceCents !== undefined) {
        updatePayload.sale_price_cents = quick.data.salePriceCents;
      }

      const { data: updated, error } = await db
        .from("products")
        .update(updatePayload)
        .eq("id", id)
        .select("id, sku, slug, status")
        .single();

      if (error || !updated) {
        return NextResponse.json(
          { error: error?.message ?? "Failed to update product." },
          { status: 400 }
        );
      }

      await recordAuditLog({
        actorId: session.userId,
        action: "product.quick_update",
        entityType: "product",
        entityId: id,
        metadata: updatePayload,
      });

      if (updated.status === "published") {
        void pingIndexNow([`/products/${updated.slug}`]);
      }

      return NextResponse.json({ product: updated });
    }

    // Full product editor update
    const parsed = fullUpdateSchema.safeParse(raw);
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

    const baseUpdate = {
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
        input.status === "published" ? new Date().toISOString() : undefined,
    };

    let { data: updated, error: updateError } = await db
      .from("products")
      .update({
        ...baseUpdate,
        part_system: resolvedPartSystem,
        part_type: resolvedPartType,
      })
      .eq("id", id)
      .select("id, sku, slug, name, status")
      .single();

    if (
      updateError &&
      /part_system|part_type/i.test(updateError.message ?? "")
    ) {
      const retry = await db
        .from("products")
        .update(baseUpdate)
        .eq("id", id)
        .select("id, sku, slug, name, status")
        .single();
      updated = retry.data;
      updateError = retry.error;
    }

    if (updateError || !updated) {
      const isConflict = updateError?.code === "23505";
      return NextResponse.json(
        {
          error: isConflict
            ? "Another product already uses that SKU or URL slug."
            : updateError?.message ?? "Failed to update product.",
        },
        { status: isConflict ? 409 : 400 }
      );
    }

    // Update inventory record
    await db.from("inventory").upsert({
      product_id: id,
      quantity_on_hand: input.quantityOnHand,
      reorder_point: input.reorderPoint,
      warehouse_bin: input.warehouseBin || null,
      track_inventory: true,
    });

    // Replace gallery images if supplied
    if (input.images) {
      await db.from("product_images").delete().eq("product_id", id);
      if (input.images.length > 0) {
        const hasPrimary = input.images.some((img) => img.isPrimary);
        await db.from("product_images").insert(
          input.images.map((img, idx) => ({
            product_id: id,
            url: img.url,
            alt_text: img.altText || input.name,
            sort_order: idx,
            is_primary: hasPrimary ? Boolean(img.isPrimary) : idx === 0,
          }))
        );
      }
    }

    // Sync compatible equipment models
    await db.from("product_compatibility").delete().eq("product_id", id);
    if (input.compatibleModelIds.length > 0) {
      await db.from("product_compatibility").insert(
        input.compatibleModelIds.map((modelId) => ({
          product_id: id,
          equipment_model_id: modelId,
          is_verified: true,
        }))
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "product.update",
      entityType: "product",
      entityId: id,
      metadata: { sku: updated.sku, slug: updated.slug, status: updated.status },
    });

    if (updated.status === "published") {
      void pingIndexNow([`/products/${updated.slug}`]);
    }

    return NextResponse.json({ product: updated });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { session, db } = await requireAdminApi("products.write");
    const { id } = await context.params;

    const { data: existing } = await db
      .from("products")
      .select("id, sku, name")
      .eq("id", id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const { error } = await db.from("products").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "product.delete",
      entityType: "product",
      entityId: id,
      metadata: { sku: existing.sku, name: existing.name },
    });

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
