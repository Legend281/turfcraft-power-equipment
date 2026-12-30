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
} from "@/lib/admin/product-url-extractor";
import {
  parseJunkyardDonorFromText,
  suggestNextYardStockNumber,
} from "@/lib/admin/import-intelligence";
import { pingIndexNow } from "@/lib/seo/indexnow";
import { slugify } from "@/lib/utils";

export const maxDuration = 60;

const previewUrlSchema = z.object({
  action: z.literal("preview-url"),
  url: z.string().trim().min(5).max(2000),
});

const parseTextSchema = z.object({
  action: z.literal("parse-text"),
  rawText: z
    .string()
    .trim()
    .min(10, "Paste donor mower details (at least 10 characters).")
    .max(60_000),
  imageUrls: z.array(z.string().trim().max(2000)).max(4).optional().default([]),
});

const commitDonorSchema = z.object({
  action: z.literal("commit"),
  mirrorImage: z.boolean().default(true),
  unit: z.object({
    yardStockNumber: z.string().trim().min(2).max(60),
    year: z.coerce.number().int().min(1960).max(2100),
    brandSlug: z.string().trim().max(120).optional().default(""),
    brandName: z.string().trim().min(2).max(120),
    model: z.string().trim().min(1).max(140),
    equipmentType: z.string().trim().min(2).max(80).default("Zero-Turn Mower"),
    deckSize: z.string().trim().min(1).max(60),
    engineInfo: z.string().trim().min(2).max(160),
    donorReason: z.string().trim().min(3).max(500),
    yardRow: z.string().trim().max(80).optional().default("Main Yard"),
    goodParts: z.array(z.string().trim().min(1).max(80)).max(25).default([]),
    wholeChassisPriceDollars: z
      .number()
      .min(0)
      .max(250_000)
      .nullable()
      .optional(),
    imageUrl: z.string().trim().max(2000).optional().default(""),
    status: z.enum(["active", "sold", "archived"]).default("active"),
  }),
});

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

    // 1. Fetch & parse a partner/auction URL into a Junkyard Donor Draft
    if (body.action === "preview-url") {
      const parsed = previewUrlSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Valid URL is required." },
          { status: 400 }
        );
      }

      const [brandsRes, catsRes, suggestedStock] = await Promise.all([
        db.from("brands").select("id, name, slug").eq("is_active", true),
        db.from("categories").select("id, name, slug").eq("is_active", true),
        suggestNextYardStockNumber(db),
      ]);

      const extracted = await extractProductFromUrl(parsed.data.url, {
        brands: brandsRes.data ?? [],
        categories: catsRes.data ?? [],
        departmentTarget: "used-mowers",
        defaultCondition: "used",
        defaultStatus: "published",
        priceAdjustPercent: 0,
        defaultStock: 1,
      });

      if (!extracted.ok) {
        return NextResponse.json(
          {
            error:
              extracted.error ??
              "Could not read that listing URL — copy and paste the listing text into Smart Paste below instead.",
            blocked: Boolean(extracted.blocked),
          },
          { status: 422 }
        );
      }

      const donor = parseJunkyardDonorFromText({
        title: extracted.name,
        rawText: `${extracted.name}\n${extracted.description}`,
        specifications: extracted.specifications,
        priceDollars: extracted.priceDollars > 0 ? extracted.priceDollars : null,
        imageUrls: extracted.imageUrls,
        brands: brandsRes.data ?? [],
        suggestedStockNumber: suggestedStock,
        sourceUrl: extracted.sourceUrl,
      });

      return NextResponse.json({ donor });
    }

    // 2. Smart Paste raw text (Marketplace, Craigslist, WhatsApp, auction sheet) into a Junkyard Donor Draft
    if (body.action === "parse-text") {
      const parsed = parseTextSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error:
              parsed.error.issues[0]?.message ??
              "Paste donor machine details to analyze.",
          },
          { status: 400 }
        );
      }

      const [brandsRes, suggestedStock] = await Promise.all([
        db.from("brands").select("id, name, slug").eq("is_active", true),
        suggestNextYardStockNumber(db),
      ]);

      const donor = parseJunkyardDonorFromText({
        rawText: parsed.data.rawText,
        imageUrls: parsed.data.imageUrls,
        brands: brandsRes.data ?? [],
        suggestedStockNumber: suggestedStock,
      });

      return NextResponse.json({ donor });
    }

    // 3. Commit reviewed donor unit to public.junkyard_units (+ mirror image to Supabase Storage)
    if (body.action === "commit") {
      const parsed = commitDonorSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          {
            error:
              parsed.error.issues[0]?.message ??
              "Please review all required donor fields before saving.",
          },
          { status: 400 }
        );
      }

      const u = parsed.data.unit;
      const brandSlug = u.brandSlug ? slugify(u.brandSlug) : slugify(u.brandName);
      const { data: brandRow } = await db
        .from("brands")
        .select("id, name, slug")
        .eq("slug", brandSlug)
        .maybeSingle();

      let finalImageUrl =
        u.imageUrl.trim() || "/images/banners/junkyard-hero-yard.jpg";
      const isRemote =
        /^https?:\/\//i.test(finalImageUrl) &&
        !finalImageUrl.includes(".supabase.co/storage/");

      if (parsed.data.mirrorImage && isRemote) {
        const mirrored = await mirrorRemoteImageToSupabase({
          imageUrl: finalImageUrl,
          productSlug: `junkyard-${slugify(u.yardStockNumber)}`,
          index: 0,
          altText: `${u.year} ${u.brandName} ${u.model} salvage donor`,
          db,
          actorId: session.userId,
        });
        if (mirrored) finalImageUrl = mirrored;
      }

      const { data: inserted, error } = await db
        .from("junkyard_units")
        .insert({
          yard_stock_number: u.yardStockNumber.toUpperCase(),
          year: u.year,
          brand_id: brandRow?.id ?? null,
          brand_name_snapshot: brandRow?.name ?? u.brandName,
          brand_slug_snapshot: brandRow?.slug ?? brandSlug,
          model: u.model,
          equipment_type: u.equipmentType,
          deck_size: u.deckSize,
          engine_info: u.engineInfo,
          donor_reason: u.donorReason,
          yard_row: u.yardRow.trim() || "Main Yard",
          good_parts: u.goodParts,
          whole_chassis_price_cents:
            u.wholeChassisPriceDollars != null && u.wholeChassisPriceDollars > 0
              ? Math.round(u.wholeChassisPriceDollars * 100)
              : null,
          image_url: finalImageUrl,
          status: u.status,
        })
        .select("*")
        .single();

      if (error || !inserted) {
        return NextResponse.json(
          {
            error:
              error?.code === "23505"
                ? `Yard Stock # "${u.yardStockNumber.toUpperCase()}" already exists. Pick a fresh stock number.`
                : error?.message ?? "Failed to save donor machine.",
          },
          { status: error?.code === "23505" ? 409 : 400 }
        );
      }

      await recordAuditLog({
        actorId: session.userId,
        action: "junkyard_unit.import",
        entityType: "junkyard_unit",
        entityId: inserted.id,
        metadata: {
          yardStockNumber: inserted.yard_stock_number,
          brand: inserted.brand_name_snapshot,
          model: inserted.model,
        },
      });

      if (inserted.status === "active") {
        void pingIndexNow(["/junkyard"]);
      }

      return NextResponse.json({ unit: inserted }, { status: 201 });
    }

    return NextResponse.json(
      { error: "Unsupported Junkyard import action." },
      { status: 400 }
    );
  } catch (error) {
    return handleAdminApiError(error);
  }
}
