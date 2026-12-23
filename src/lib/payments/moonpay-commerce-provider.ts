import "server-only";
import crypto from "crypto";
import type { MoonPayConfig, PaymentTransactionStatus } from "@/types/database";
import type {
  CreatePaymentSessionInput,
  CreatePaymentSessionResult,
  PaymentProvider,
  VerifiedWebhookEvent,
} from "./types";
import { SandboxPaymentProvider } from "./sandbox-provider";

function verifyHmacSignature(
  rawBody: string,
  secret: string,
  receivedHeader: string
): boolean {
  if (!secret || !receivedHeader) return false;
  // Support both raw hex signature and "t=...,s=..." / "sha256=..." formats
  const normalized = receivedHeader
    .split(",")
    .map((p) => p.trim())
    .reduce<Record<string, string>>((acc, part) => {
      const [k, v] = part.split("=");
      if (k && v) acc[k.trim()] = v.trim();
      return acc;
    }, {});

  const candidate =
    normalized.s ||
    normalized.v1 ||
    normalized.sha256 ||
    receivedHeader.replace(/^sha256=/i, "").trim();

  const signedPayload = normalized.t ? `${normalized.t}.${rawBody}` : rawBody;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(signedPayload, "utf8")
    .digest("hex");

  const a = Buffer.from(candidate, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * MoonPay Commerce Payment Provider Adapter.
 * - Never assumes live settlement or payment methods without merchant approval & credentials.
 * - Enforces state/region & order-limit eligibility from store_settings.moonpay_config.
 * - Operates in clearly labeled Sandbox mode until live MOONPAY_COMMERCE_* credentials and
 *   PAYMENT_PROVIDER_MODE=live are activated.
 */
export class MoonPayCommerceProvider implements PaymentProvider {
  public readonly id = "moonpay_commerce";
  public readonly displayName = "MoonPay Commerce";
  public readonly isSandbox: boolean;
  private readonly config: MoonPayConfig;
  private readonly sandboxDelegate: SandboxPaymentProvider;

  constructor(config: MoonPayConfig) {
    this.config = config;
    const envMode = (process.env.PAYMENT_PROVIDER_MODE ?? "sandbox").toLowerCase();
    const mpEnv = (process.env.MOONPAY_COMMERCE_ENV ?? "sandbox").toLowerCase();
    const hasLiveCreds = Boolean(
      process.env.MOONPAY_COMMERCE_API_KEY &&
        !process.env.MOONPAY_COMMERCE_API_KEY.includes("your-") &&
        process.env.MOONPAY_COMMERCE_API_SECRET &&
        !process.env.MOONPAY_COMMERCE_API_SECRET.includes("your-")
    );

    this.isSandbox = !(
      envMode === "live" &&
      mpEnv === "live" &&
      config.mode === "live" &&
      hasLiveCreds
    );
    this.sandboxDelegate = new SandboxPaymentProvider(
      "moonpay_commerce",
      "MoonPay Commerce (Sandbox Test Mode)"
    );
  }

  async isEligible(input: {
    amountCents: number;
    billingState?: string;
    billingCountry?: string;
  }): Promise<{ eligible: boolean; reason?: string }> {
    if (!this.isSandbox && !this.config.enabled) {
      return {
        eligible: false,
        reason: "MoonPay Commerce is currently paused in Store Settings.",
      };
    }

    if (input.amountCents < this.config.min_order_cents) {
      return {
        eligible: false,
        reason: `Minimum order for MoonPay Commerce is $${(
          this.config.min_order_cents / 100
        ).toFixed(2)}.`,
      };
    }

    if (input.amountCents > this.config.max_order_cents) {
      return {
        eligible: false,
        reason: `Maximum single transaction for MoonPay Commerce is $${(
          this.config.max_order_cents / 100
        ).toFixed(2)}.`,
      };
    }

    const state = input.billingState?.trim().toUpperCase();
    if (state && this.config.restricted_regions.includes(state)) {
      return {
        eligible: false,
        reason: `MoonPay Commerce is currently restricted in ${state}. Please choose another payment method.`,
      };
    }

    return { eligible: true };
  }

  async createPaymentSession(
    input: CreatePaymentSessionInput
  ): Promise<CreatePaymentSessionResult> {
    if (this.isSandbox) {
      return this.sandboxDelegate.createPaymentSession(input);
    }

    const apiKey = process.env.MOONPAY_COMMERCE_API_KEY!;
    const apiBase =
      process.env.MOONPAY_COMMERCE_API_BASE ||
      "https://api.commerce.moonpay.com/v1";

    const response = await fetch(`${apiBase}/checkout/sessions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": input.idempotencyKey,
      },
      body: JSON.stringify({
        externalOrderId: input.orderId,
        orderReference: input.orderNumber,
        amount: (input.amountCents / 100).toFixed(2),
        currency: input.currency,
        customerEmail: input.customerEmail,
        redirectUrl: input.returnUrl,
        cancelUrl: input.cancelUrl,
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      id?: string;
      checkoutUrl?: string;
      url?: string;
      message?: string;
    };

    if (!response.ok || !data.id || !(data.checkoutUrl || data.url)) {
      throw new Error(
        data.message ||
          `MoonPay Commerce session creation failed (HTTP ${response.status}).`
      );
    }

    return {
      provider: this.id,
      providerSessionId: data.id,
      checkoutUrl: data.checkoutUrl || data.url!,
      status: "pending",
      isSandbox: false,
    };
  }

  async verifyWebhook(
    rawBody: string,
    headers: Headers
  ): Promise<VerifiedWebhookEvent> {
    // Allow signed sandbox test webhooks when running in sandbox mode
    if (this.isSandbox && headers.get("x-tc-sandbox-signature")) {
      return this.sandboxDelegate.verifyWebhook(rawBody, headers);
    }

    const webhookSecret = process.env.MOONPAY_COMMERCE_WEBHOOK_SECRET ?? "";
    const sigHeader =
      headers.get("moonpay-signature-v2") ||
      headers.get("x-moonpay-signature") ||
      "";

    if (!verifyHmacSignature(rawBody, webhookSecret, sigHeader)) {
      throw new Error("Invalid MoonPay Commerce webhook signature.");
    }

    const payload = JSON.parse(rawBody) as {
      id?: string;
      type?: string;
      data?: {
        id?: string;
        sessionId?: string;
        externalOrderId?: string;
        status?: string;
        amountCents?: number;
        feeCents?: number;
        settlementMode?: string;
      };
    };

    const rawStatus = (payload.data?.status || payload.type || "").toLowerCase();
    let status: PaymentTransactionStatus = "pending";
    if (rawStatus.includes("paid") || rawStatus.includes("completed") || rawStatus.includes("succeeded")) {
      status = "paid";
    } else if (rawStatus.includes("refund")) {
      status = "refunded";
    } else if (rawStatus.includes("expire")) {
      status = "expired";
    } else if (rawStatus.includes("fail") || rawStatus.includes("cancel")) {
      status = "failed";
    }

    return {
      provider: this.id,
      eventId: payload.id || `mp_${crypto.randomBytes(8).toString("hex")}`,
      idempotencyKey:
        payload.id || `mp:${payload.data?.sessionId ?? payload.data?.id ?? "evt"}`,
      providerSessionId: payload.data?.sessionId,
      providerTransactionId: payload.data?.id,
      orderId: payload.data?.externalOrderId,
      status,
      amountCents: payload.data?.amountCents,
      feeCents: payload.data?.feeCents ?? 0,
      settlementMode: payload.data?.settlementMode || this.config.settlement_mode,
      rawPayload: payload as Record<string, unknown>,
    };
  }
}
