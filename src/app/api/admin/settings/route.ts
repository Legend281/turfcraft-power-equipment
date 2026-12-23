import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";

const settingsPatchSchema = z.object({
  storeName: z.string().trim().min(2, "Business name is required.").max(160),
  supportEmail: z.string().trim().email("Enter a valid support email."),
  supportPhone: z.string().trim().min(5, "Enter a valid phone number.").max(40),
  addressLine: z.string().trim().min(4, "Enter a business address.").max(300),
  operatingHours: z.string().trim().min(4, "Enter operating hours.").max(240),
  defaultTaxRateBps: z.number().int().min(0).max(3000),
  freeGroundThresholdCents: z.number().int().min(0),
  flatLtlRateCents: z.number().int().min(0),
  willCallEnabled: z.boolean(),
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
        support_email: d.supportEmail,
        support_phone: d.supportPhone,
        address_line: d.addressLine,
        operating_hours: d.operatingHours,
        default_tax_rate_bps: d.defaultTaxRateBps,
        free_ground_threshold_cents: d.freeGroundThresholdCents,
        flat_ltl_rate_cents: d.flatLtlRateCents,
        will_call_enabled: d.willCallEnabled,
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
