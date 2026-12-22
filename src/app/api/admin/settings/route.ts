import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";

const settingsPatchSchema = z.object({
  storeName: z.string().trim().min(2).max(160),
  tagline: z.string().trim().max(240),
  logoUrl: z.string().trim().max(400).optional().nullable(),
  supportEmail: z.string().trim().email(),
  supportPhone: z.string().trim().min(5).max(40),
  addressLine: z.string().trim().min(4).max(300),
  operatingHours: z.string().trim().min(4).max(240),
  currency: z.string().trim().length(3).default("USD"),
  defaultTaxRateBps: z.number().int().min(0).max(3000),
  announcementTag: z.string().trim().max(80),
  announcementMessage: z.string().trim().max(320),
  announcementActive: z.boolean(),
  freeGroundThresholdCents: z.number().int().min(0),
  flatLtlRateCents: z.number().int().min(0),
  sameDayCutoffLabel: z.string().trim().max(60),
  willCallEnabled: z.boolean(),
  autoTaxExemptFleet: z.boolean(),
});

export async function PATCH(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("settings.write");
    const parsed = settingsPatchSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid store settings." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const { data, error } = await db
      .from("store_settings")
      .update({
        store_name: d.storeName,
        tagline: d.tagline,
        logo_url: d.logoUrl || null,
        support_email: d.supportEmail,
        support_phone: d.supportPhone,
        address_line: d.addressLine,
        operating_hours: d.operatingHours,
        currency: d.currency.toUpperCase(),
        default_tax_rate_bps: d.defaultTaxRateBps,
        announcement_tag: d.announcementTag,
        announcement_message: d.announcementMessage,
        announcement_active: d.announcementActive,
        free_ground_threshold_cents: d.freeGroundThresholdCents,
        flat_ltl_rate_cents: d.flatLtlRateCents,
        same_day_cutoff_label: d.sameDayCutoffLabel,
        will_call_enabled: d.willCallEnabled,
        auto_tax_exempt_fleet: d.autoTaxExemptFleet,
      })
      .eq("id", 1)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to update store settings." },
        { status: 400 }
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "store_settings.update",
      entityType: "store_settings",
      entityId: "1",
      metadata: {
        storeName: data.store_name,
        supportEmail: data.support_email,
      },
    });

    return NextResponse.json({ settings: data });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
