import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";

const zoneSchema = z.object({
  kind: z.literal("zone"),
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120),
  countries: z.array(z.string().trim().min(2).max(2)).default(["US"]),
  states: z.array(z.string().trim().min(2).max(4)).default([]),
  isDefault: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

const methodSchema = z.object({
  kind: z.literal("method"),
  id: z.string().uuid().optional(),
  zoneId: z.string().uuid(),
  code: z.string().trim().min(2).max(60),
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(400).optional().nullable(),
  shippingClass: z.enum(["parcel", "freight_ltl", "local_pickup_only"]),
  baseRateCents: z.number().int().min(0),
  freeOverCents: z.number().int().min(0).optional().nullable(),
  estimatedDaysMin: z.number().int().min(0).optional().nullable(),
  estimatedDaysMax: z.number().int().min(0).optional().nullable(),
  isPickup: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

const shippingWriteSchema = z.discriminatedUnion("kind", [
  zoneSchema,
  methodSchema,
]);

export async function POST(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("shipping.write");
    const parsed = shippingWriteSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid shipping data." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (input.kind === "zone") {
      const { data, error } = await db
        .from("shipping_zones")
        .insert({
          name: input.name,
          countries: input.countries.map((c) => c.toUpperCase()),
          states: input.states.map((s) => s.toUpperCase()),
          is_default: input.isDefault,
          is_active: input.isActive,
        })
        .select("*")
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message ?? "Failed to create shipping zone." },
          { status: 400 }
        );
      }

      await recordAuditLog({
        actorId: session.userId,
        action: "shipping_zone.create",
        entityType: "shipping_zone",
        entityId: data.id,
        metadata: { name: data.name },
      });

      return NextResponse.json({ item: data }, { status: 201 });
    }

    const { data, error } = await db
      .from("shipping_methods")
      .insert({
        zone_id: input.zoneId,
        code: input.code.toLowerCase().replace(/[^a-z0-9_-]+/g, "_"),
        name: input.name,
        description: input.description || null,
        shipping_class: input.shippingClass,
        base_rate_cents: input.baseRateCents,
        free_over_cents: input.freeOverCents ?? null,
        estimated_days_min: input.estimatedDaysMin ?? null,
        estimated_days_max: input.estimatedDaysMax ?? null,
        is_pickup: input.isPickup,
        is_active: input.isActive,
        sort_order: input.sortOrder,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to create shipping method." },
        { status: 400 }
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "shipping_method.create",
      entityType: "shipping_method",
      entityId: data.id,
      metadata: { code: data.code, name: data.name },
    });

    return NextResponse.json({ item: data }, { status: 201 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("shipping.write");
    const rawBody = (await request.json()) as Record<string, unknown>;

    // Lightweight 1-click Active / Disabled toggle for shipping methods
    if (
      rawBody.kind === "method" &&
      typeof rawBody.id === "string" &&
      typeof rawBody.isActive === "boolean" &&
      !("name" in rawBody)
    ) {
      const { data, error } = await db
        .from("shipping_methods")
        .update({ is_active: rawBody.isActive })
        .eq("id", rawBody.id)
        .select("*")
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message ?? "Failed to toggle method status." },
          { status: 400 }
        );
      }

      await recordAuditLog({
        actorId: session.userId,
        action: "shipping_method.toggle",
        entityType: "shipping_method",
        entityId: data.id,
        metadata: { isActive: data.is_active },
      });

      return NextResponse.json({ item: data });
    }

    const parsed = shippingWriteSchema.safeParse(rawBody);

    if (!parsed.success || !parsed.data.id) {
      return NextResponse.json(
        { error: "Valid id and fields are required." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (input.kind === "zone") {
      const { data, error } = await db
        .from("shipping_zones")
        .update({
          name: input.name,
          countries: input.countries.map((c) => c.toUpperCase()),
          states: input.states.map((s) => s.toUpperCase()),
          is_default: input.isDefault,
          is_active: input.isActive,
        })
        .eq("id", input.id!)
        .select("*")
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message ?? "Failed to update zone." },
          { status: 400 }
        );
      }

      await recordAuditLog({
        actorId: session.userId,
        action: "shipping_zone.update",
        entityType: "shipping_zone",
        entityId: data.id,
      });

      return NextResponse.json({ item: data });
    }

    const { data, error } = await db
      .from("shipping_methods")
      .update({
        code: input.code.toLowerCase().replace(/[^a-z0-9_-]+/g, "_"),
        name: input.name,
        description: input.description || null,
        shipping_class: input.shippingClass,
        base_rate_cents: input.baseRateCents,
        free_over_cents: input.freeOverCents ?? null,
        estimated_days_min: input.estimatedDaysMin ?? null,
        estimated_days_max: input.estimatedDaysMax ?? null,
        is_pickup: input.isPickup,
        is_active: input.isActive,
        sort_order: input.sortOrder,
      })
      .eq("id", input.id!)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to update method." },
        { status: 400 }
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "shipping_method.update",
      entityType: "shipping_method",
      entityId: data.id,
    });

    return NextResponse.json({ item: data });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("shipping.write");
    const { searchParams } = new URL(request.url);
    const kind = searchParams.get("kind");
    const id = searchParams.get("id");

    if ((kind !== "zone" && kind !== "method") || !id) {
      return NextResponse.json(
        { error: "Specify kind ('zone' or 'method') and id." },
        { status: 400 }
      );
    }

    const table = kind === "zone" ? "shipping_zones" : "shipping_methods";
    const { error } = await db.from(table).delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await recordAuditLog({
      actorId: session.userId,
      action: `shipping_${kind}.delete`,
      entityType: table,
      entityId: id,
    });

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
