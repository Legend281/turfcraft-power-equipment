import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getAuthenticatedSession } from "@/lib/auth/rbac";
import { parseMoonPayConfig } from "@/lib/commerce/checkout-calc";
import { resolvePaymentProvider } from "@/lib/payments/registry";
import { signSandboxWebhookPayload } from "@/lib/payments/sandbox-provider";
import { processVerifiedPaymentWebhook } from "@/lib/payments/webhook-processor";

const sandboxTriggerSchema = z.object({
  sessionId: z.string().trim().min(4),
  outcome: z.enum(["paid", "failed", "expired"]),
});

/**
 * Development / Sandbox Webhook Simulator.
 * Fails CLOSED in production unless:
 *  - PAYMENT_PROVIDER_MODE is not "live", AND
 *  - Either ALLOW_PRODUCTION_SANDBOX_PAYMENTS=true OR the caller is an authenticated Admin.
 * Signs a real HMAC-SHA256 payload and routes through provider.verifyWebhook()
 * and processVerifiedPaymentWebhook() so every security & inventory invariant is exercised.
 */
export async function POST(request: NextRequest) {
  try {
    const mode = (process.env.PAYMENT_PROVIDER_MODE ?? "sandbox").toLowerCase();
    if (process.env.NODE_ENV === "production") {
      if (mode === "live") {
        return NextResponse.json(
          {
            error:
              "Sandbox payment triggers are disabled in live production mode.",
          },
          { status: 403 }
        );
      }

      const explicitlyAllowed =
        process.env.ALLOW_PRODUCTION_SANDBOX_PAYMENTS === "true";
      if (!explicitlyAllowed) {
        const session = await getAuthenticatedSession();
        if (!session?.isAdmin) {
          return NextResponse.json(
            {
              error:
                "Sandbox payment simulation is restricted to authenticated admins in production.",
            },
            { status: 403 }
          );
        }
      }
    }

    const parsed = sandboxTriggerSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Provide sessionId and outcome (paid | failed | expired)." },
        { status: 400 }
      );
    }

    const db =
      createAdminSupabaseClient() ?? (await createServerSupabaseClient());
    if (!db) {
      return NextResponse.json(
        { error: "Database unavailable." },
        { status: 503 }
      );
    }

    const { data: payment } = await db
      .from("payments")
      .select("id, order_id, provider, provider_session_id, amount_cents")
      .eq("provider_session_id", parsed.data.sessionId)
      .maybeSingle();

    if (!payment) {
      return NextResponse.json(
        { error: "Payment session not found." },
        { status: 404 }
      );
    }

    const { data: settings } = await db
      .from("store_settings")
      .select("moonpay_config")
      .eq("id", 1)
      .maybeSingle();

    const provider = resolvePaymentProvider(
      payment.provider,
      parseMoonPayConfig(settings?.moonpay_config)
    );

    if (!provider.isSandbox) {
      return NextResponse.json(
        { error: "Cannot trigger sandbox event for a live payment provider." },
        { status: 403 }
      );
    }

    const rawBody = JSON.stringify({
      eventId: `sbx_evt_${crypto.randomBytes(6).toString("hex")}`,
      idempotencyKey: `${payment.provider}:${payment.provider_session_id}:${parsed.data.outcome}`,
      providerSessionId: payment.provider_session_id,
      providerTransactionId: `sbx_tx_${crypto.randomBytes(8).toString("hex")}`,
      orderId: payment.order_id,
      status: parsed.data.outcome,
      amountCents: payment.amount_cents,
      settlementMode: "sandbox_development_mode",
    });

    const sig = signSandboxWebhookPayload(rawBody);
    const headers = new Headers({
      "content-type": "application/json",
      "x-tc-sandbox-signature": sig,
    });

    const verifiedEvent = await provider.verifyWebhook(rawBody, headers);
    const result = await processVerifiedPaymentWebhook(verifiedEvent);

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Sandbox webhook failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
