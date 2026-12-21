import type { PaymentTransactionStatus } from "@/types/database";

/**
 * Provider-agnostic payment contract so MoonPay Commerce, Stripe, or ACH
 * providers can be added/swapped without rebuilding Checkout or Orders.
 */
export interface CreatePaymentSessionInput {
  orderId: string;
  orderNumber: string;
  amountCents: number;
  currency: string;
  customerEmail: string;
  billingState?: string;
  billingCountry?: string;
  idempotencyKey: string;
  returnUrl: string;
  cancelUrl: string;
}

export interface CreatePaymentSessionResult {
  provider: string;
  providerSessionId: string;
  checkoutUrl: string;
  status: PaymentTransactionStatus;
  isSandbox: boolean;
}

export interface VerifiedWebhookEvent {
  provider: string;
  eventId: string;
  idempotencyKey: string;
  providerSessionId?: string;
  providerTransactionId?: string;
  orderId?: string;
  status: PaymentTransactionStatus;
  amountCents?: number;
  feeCents?: number;
  settlementMode?: string;
  rawPayload: Record<string, unknown>;
}

export interface PaymentProvider {
  readonly id: string;
  readonly displayName: string;
  readonly isSandbox: boolean;

  isEligible(input: {
    amountCents: number;
    billingState?: string;
    billingCountry?: string;
  }): Promise<{ eligible: boolean; reason?: string }>;

  createPaymentSession(
    input: CreatePaymentSessionInput
  ): Promise<CreatePaymentSessionResult>;

  verifyWebhook(
    rawBody: string,
    headers: Headers
  ): Promise<VerifiedWebhookEvent>;
}
