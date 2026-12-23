import "server-only";
import crypto from "crypto";
import type { PaymentTransactionStatus } from "@/types/database";
import type {
  CreatePaymentSessionInput,
  CreatePaymentSessionResult,
  PaymentProvider,
  VerifiedWebhookEvent,
} from "./types";

export function getSandboxWebhookSecret(): string {
  return (
    process.env.SANDBOX_PAYMENT_WEBHOOK_SECRET ||
    process.env.MOONPAY_COMMERCE_WEBHOOK_SECRET ||
    "tc-dev-sandbox-hmac-secret-do-not-use-in-prod"
  );
}

export function signSandboxWebhookPayload(rawBody: string): string {
  return crypto
    .createHmac("sha256", getSandboxWebhookSecret())
    .update(rawBody, "utf8")
    .digest("hex");
}

function safeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export class SandboxPaymentProvider implements PaymentProvider {
  public readonly id: string;
  public readonly displayName: string;
  public readonly isSandbox = true;

  constructor(
    id: string = "sandbox_test",
    displayName: string = "Development Sandbox Checkout"
  ) {
    this.id = id;
    this.displayName = displayName;
  }

  async isEligible(): Promise<{ eligible: boolean; reason?: string }> {
    const mode = (process.env.PAYMENT_PROVIDER_MODE ?? "sandbox").toLowerCase();
    if (mode === "live" && process.env.NODE_ENV === "production") {
      return {
        eligible: false,
        reason: "Sandbox test payments are disabled in live production mode.",
      };
    }
    return { eligible: true };
  }

  async createPaymentSession(
    input: CreatePaymentSessionInput
  ): Promise<CreatePaymentSessionResult> {
    const sessionId = `sbx_${crypto.randomBytes(12).toString("hex")}`;
    const checkoutUrl = `/checkout/sandbox-pay?session=${encodeURIComponent(
      sessionId
    )}&order=${encodeURIComponent(input.orderNumber)}&provider=${encodeURIComponent(
      this.id
    )}`;

    return {
      provider: this.id,
      providerSessionId: sessionId,
      checkoutUrl,
      status: "pending",
      isSandbox: true,
    };
  }

  async verifyWebhook(
    rawBody: string,
    headers: Headers
  ): Promise<VerifiedWebhookEvent> {
    const signature = headers.get("x-tc-sandbox-signature")?.trim() ?? "";
    const expected = signSandboxWebhookPayload(rawBody);

    if (!signature || !safeHexEqual(signature, expected)) {
      throw new Error("Invalid sandbox webhook signature.");
    }

    const payload = JSON.parse(rawBody) as {
      eventId?: string;
      idempotencyKey?: string;
      providerSessionId?: string;
      providerTransactionId?: string;
      orderId?: string;
      status?: PaymentTransactionStatus;
      amountCents?: number;
      settlementMode?: string;
    };

    const allowed: PaymentTransactionStatus[] = [
      "paid",
      "pending",
      "failed",
      "expired",
      "refunded",
    ];
    if (!payload.status || !allowed.includes(payload.status)) {
      throw new Error("Unsupported webhook payment status.");
    }

    return {
      provider: this.id,
      eventId: payload.eventId || `evt_${crypto.randomBytes(8).toString("hex")}`,
      idempotencyKey:
        payload.idempotencyKey ||
        `${this.id}:${payload.providerSessionId ?? payload.orderId ?? "unknown"}`,
      providerSessionId: payload.providerSessionId,
      providerTransactionId:
        payload.providerTransactionId ||
        `sbx_tx_${crypto.randomBytes(8).toString("hex")}`,
      orderId: payload.orderId,
      status: payload.status,
      amountCents: payload.amountCents,
      feeCents: 0,
      settlementMode: payload.settlementMode || "sandbox_development_mode",
      rawPayload: payload as Record<string, unknown>,
    };
  }
}
