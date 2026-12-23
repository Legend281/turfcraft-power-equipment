import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";

const couponWriteSchema = z.object({
  id: z.string().uuid().optional(),
  code: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .transform((v) => v.toUpperCase()),
  description: z.string().trim().max(300).optional().nullable(),
  discountType: z.enum(["percentage", "fixed_cents"]),
  discountValue: z.number().int().min(1),
  minOrderCents: z.number().int().min(0).default(0),
  maxDiscountCents: z.number().int().min(0).optional().nullable(),
  usageLimit: z.number().int().min(1).optional().nullable(),
  perCustomerLimit: z.number().int().min(1).default(1),
  expiresAt: z.string().trim().optional().nullable(),
  isActive: z.boolean().default(true),
});

const quickToggleSchema = z.object({
  id: z.string().uuid(),
  isActive: z.boolean(),
});

export async function POST(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("coupons.write");
    const parsed = couponWriteSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid coupon data." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.discountType === "percentage" && d.discountValue > 100) {
      return NextResponse.json(
        { error: "Percentage discount cannot exceed 100%." },
        { status: 400 }
      );
    }

    const { data, error } = await db
      .from("coupons")
      .insert({
        code: d.code,
        description: d.description || null,
        discount_type: d.discountType,
        discount_value: d.discountValue,
        min_order_cents: d.minOrderCents,
        max_discount_cents: d.maxDiscountCents ?? null,
        usage_limit: d.usageLimit ?? null,
        per_customer_limit: d.perCustomerLimit,
        expires_at: d.expiresAt ? new Date(d.expiresAt).toISOString() : null,
        is_active: d.isActive,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        {
          error:
            error?.code === "23505"
              ? `Coupon code "${d.code}" already exists.`
              : error?.message ?? "Failed to create coupon.",
        },
        { status: error?.code === "23505" ? 409 : 400 }
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "coupon.create",
      entityType: "coupon",
      entityId: data.id,
      metadata: { code: data.code },
    });

    return NextResponse.json({ coupon: data }, { status: 201 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("coupons.write");
    const rawBody = (await request.json()) as Record<string, unknown>;

    // Lightweight 1-click Active / Paused toggle
    if (!("code" in rawBody)) {
      const quick = quickToggleSchema.safeParse(rawBody);
      if (!quick.success) {
        return NextResponse.json(
          { error: "Valid coupon id and active flag are required." },
          { status: 400 }
        );
      }

      const { data, error } = await db
        .from("coupons")
        .update({ is_active: quick.data.isActive })
        .eq("id", quick.data.id)
        .select("*")
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message ?? "Failed to update coupon status." },
          { status: 400 }
        );
      }

      await recordAuditLog({
        actorId: session.userId,
        action: "coupon.toggle",
        entityType: "coupon",
        entityId: data.id,
        metadata: { code: data.code, isActive: data.is_active },
      });

      return NextResponse.json({ coupon: data });
    }

    const parsed = couponWriteSchema.safeParse(rawBody);
    if (!parsed.success || !parsed.data.id) {
      return NextResponse.json(
        {
          error: parsed.success
            ? "Valid coupon id is required."
            : parsed.error.issues[0]?.message ?? "Invalid coupon data.",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const couponId = d.id;
    if (d.discountType === "percentage" && d.discountValue > 100) {
      return NextResponse.json(
        { error: "Percentage discount cannot exceed 100%." },
        { status: 400 }
      );
    }

    const { data, error } = await db
      .from("coupons")
      .update({
        code: d.code,
        description: d.description || null,
        discount_type: d.discountType,
        discount_value: d.discountValue,
        min_order_cents: d.minOrderCents,
        max_discount_cents: d.maxDiscountCents ?? null,
        usage_limit: d.usageLimit ?? null,
        per_customer_limit: d.perCustomerLimit,
        expires_at: d.expiresAt ? new Date(d.expiresAt).toISOString() : null,
        is_active: d.isActive,
      })
      .eq("id", couponId!)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to update coupon." },
        { status: 400 }
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "coupon.update",
      entityType: "coupon",
      entityId: data.id,
      metadata: { code: data.code, isActive: data.is_active },
    });

    return NextResponse.json({ coupon: data });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("coupons.write");
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Coupon id is required." }, { status: 400 });
    }

    const { error } = await db.from("coupons").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "coupon.delete",
      entityType: "coupon",
      entityId: id,
    });

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
