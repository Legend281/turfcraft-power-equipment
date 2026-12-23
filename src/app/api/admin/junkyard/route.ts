import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";
import { slugify } from "@/lib/utils";
import type { Database } from "@/types/database";

const junkyardUnitSchema = z.object({
  id: z.string().uuid().optional(),
  yardStockNumber: z.string().trim().min(2).max(60),
  year: z.coerce.number().int().min(1960).max(2100),
  brandName: z.string().trim().min(2).max(120),
  brandSlug: z.string().trim().optional(),
  model: z.string().trim().min(1).max(120),
  equipmentType: z.string().trim().min(2).max(80).default("Zero-Turn Mower"),
  deckSize: z.string().trim().min(1).max(60),
  engineInfo: z.string().trim().min(2).max(160),
  donorReason: z.string().trim().min(3).max(500),
  yardRow: z.string().trim().max(80).optional().default("Main Yard"),
  goodParts: z.array(z.string().trim().min(1)).default([]),
  wholeChassisPriceCents: z.number().int().min(0).nullable().optional(),
  imageUrl: z
    .string()
    .trim()
    .default("/images/banners/junkyard-hero-yard.jpg"),
  status: z.enum(["active", "sold", "archived"]).default("active"),
});

const quickStatusPatchSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["active", "sold", "archived"]),
});

export async function POST(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("products.write");
    const parsed = junkyardUnitSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid donor unit data." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const brandSlug = d.brandSlug ? slugify(d.brandSlug) : slugify(d.brandName);
    const { data: brandRow } = await db
      .from("brands")
      .select("id")
      .eq("slug", brandSlug)
      .maybeSingle();

    const { data, error } = await db
      .from("junkyard_units")
      .insert({
        yard_stock_number: d.yardStockNumber.toUpperCase(),
        year: d.year,
        brand_id: brandRow?.id ?? null,
        brand_name_snapshot: d.brandName,
        brand_slug_snapshot: brandSlug,
        model: d.model,
        equipment_type: d.equipmentType,
        deck_size: d.deckSize,
        engine_info: d.engineInfo,
        donor_reason: d.donorReason,
        yard_row: d.yardRow?.trim() || "Main Yard",
        good_parts: d.goodParts,
        whole_chassis_price_cents: d.wholeChassisPriceCents ?? null,
        image_url: d.imageUrl || "/images/banners/junkyard-hero-yard.jpg",
        status: d.status,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        {
          error:
            error?.code === "23505"
              ? "A donor unit with that Yard Stock # already exists."
              : error?.message ?? "Failed to create donor unit.",
        },
        { status: error?.code === "23505" ? 409 : 400 }
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "junkyard_unit.create",
      entityType: "junkyard_unit",
      entityId: data.id,
      metadata: { yardStockNumber: data.yard_stock_number },
    });

    return NextResponse.json({ unit: data }, { status: 201 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("products.write");
    const rawBody = (await request.json()) as Record<string, unknown>;

    // Support lightweight 1-click status toggles ({ id, status })
    if (Object.keys(rawBody).length === 2 && "id" in rawBody && "status" in rawBody) {
      const quick = quickStatusPatchSchema.safeParse(rawBody);
      if (!quick.success) {
        return NextResponse.json(
          { error: "Valid unit id and status are required." },
          { status: 400 }
        );
      }
      const { data, error } = await db
        .from("junkyard_units")
        .update({ status: quick.data.status })
        .eq("id", quick.data.id)
        .select("*")
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message ?? "Failed to update donor status." },
          { status: 400 }
        );
      }

      await recordAuditLog({
        actorId: session.userId,
        action: "junkyard_unit.status",
        entityType: "junkyard_unit",
        entityId: data.id,
        metadata: {
          yardStockNumber: data.yard_stock_number,
          status: data.status,
        },
      });

      return NextResponse.json({ unit: data });
    }

    const parsed = junkyardUnitSchema.safeParse(rawBody);
    if (!parsed.success || !parsed.data.id) {
      return NextResponse.json(
        {
          error:
            parsed.success
              ? "Valid unit id is required."
              : parsed.error.issues[0]?.message ?? "Invalid donor unit data.",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const unitId = d.id;
    const brandSlug = d.brandSlug ? slugify(d.brandSlug) : slugify(d.brandName);
    const { data: brandRow } = await db
      .from("brands")
      .select("id")
      .eq("slug", brandSlug)
      .maybeSingle();

    const updatePayload: Database["public"]["Tables"]["junkyard_units"]["Update"] = {
      yard_stock_number: d.yardStockNumber.toUpperCase(),
      year: d.year,
      brand_id: brandRow?.id ?? null,
      brand_name_snapshot: d.brandName,
      brand_slug_snapshot: brandSlug,
      model: d.model,
      equipment_type: d.equipmentType,
      deck_size: d.deckSize,
      engine_info: d.engineInfo,
      donor_reason: d.donorReason,
      yard_row: d.yardRow?.trim() || "Main Yard",
      good_parts: d.goodParts,
      whole_chassis_price_cents: d.wholeChassisPriceCents ?? null,
      image_url: d.imageUrl || "/images/banners/junkyard-hero-yard.jpg",
      status: d.status,
    };

    const { data, error } = await db
      .from("junkyard_units")
      .update(updatePayload)
      .eq("id", unitId!)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to update donor unit." },
        { status: 400 }
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "junkyard_unit.update",
      entityType: "junkyard_unit",
      entityId: data.id,
      metadata: {
        yardStockNumber: data.yard_stock_number,
        status: data.status,
      },
    });

    return NextResponse.json({ unit: data });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("products.write");
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Unit id is required." }, { status: 400 });
    }

    const { error } = await db.from("junkyard_units").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "junkyard_unit.delete",
      entityType: "junkyard_unit",
      entityId: id,
    });

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
