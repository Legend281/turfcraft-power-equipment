import { NextRequest, NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { parseMoonPayConfig } from "@/lib/commerce/checkout-calc";
import { resolvePaymentProvider } from "@/lib/payments/registry";
import { processVerifiedPaymentWebhook } from "@/lib/payments/webhook-processor";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  try {
    const { provider: providerId } = await context.params;
    const rawBody = await request.text();

    if (!rawBody) {
      return NextResponse.json(
        { error: "Empty webhook payload." },
        { status: 400 }
      );
    }

    const adminDb = createAdminSupabaseClient();
    let moonpayConfig = parseMoonPayConfig(null);
    if (adminDb) {
      const { data: settings } = await adminDb
        .from("store_settings")
        .select("moonpay_config")
        .eq("id", 1)
        .maybeSingle();
      if (settings?.moonpay_config) {
        moonpayConfig = parseMoonPayConfig(settings.moonpay_config);
      }
    }

    const provider = resolvePaymentProvider(providerId, moonpayConfig);
    const verifiedEvent = await provider.verifyWebhook(rawBody, request.headers);
    const result = await processVerifiedPaymentWebhook(verifiedEvent);

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Webhook verification failed.";
    const isAuthFailure = message.toLowerCase().includes("signature");
    return NextResponse.json(
      { error: message },
      { status: isAuthFailure ? 401 : 400 }
    );
  }
}
