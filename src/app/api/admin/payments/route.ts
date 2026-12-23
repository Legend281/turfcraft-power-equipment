import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";
import type { Json } from "@/types/database";

const moonpayPatchSchema = z.object({
  enabled: z.boolean(),
  mode: z.enum(["sandbox", "live"]),
  minOrderCents: z.number().int().min(0),
  maxOrderCents: z.number().int().min(100),
  enabledRegions: z.array(z.string().trim().min(2).max(4)),
  restrictedRegions: z.array(z.string().trim().min(2).max(4)),
  settlementMode: z.string().trim().min(2).max(120),
});

export async function PATCH(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("payments.write");
    const parsed = moonpayPatchSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid MoonPay config." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.maxOrderCents < d.minOrderCents) {
      return NextResponse.json(
        { error: "Maximum transaction limit must be greater than minimum." },
        { status: 400 }
      );
    }

    const moonpayConfig = {
      enabled: d.enabled,
      mode: d.mode,
      min_order_cents: d.minOrderCents,
      max_order_cents: d.maxOrderCents,
      enabled_regions: d.enabledRegions.map((s) => s.toUpperCase()),
      restricted_regions: d.restrictedRegions.map((s) => s.toUpperCase()),
      settlement_mode: d.settlementMode,
    };

    const { error } = await db
      .from("store_settings")
      .update({ moonpay_config: moonpayConfig as unknown as Json })
      .eq("id", 1);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "payments.moonpay_config_update",
      entityType: "store_settings",
      entityId: "1",
      metadata: moonpayConfig,
    });

    return NextResponse.json({ moonpayConfig });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
