import "server-only";
import type { MoonPayConfig } from "@/types/database";
import type { PaymentProvider } from "./types";
import { MoonPayCommerceProvider } from "./moonpay-commerce-provider";
import { SandboxPaymentProvider } from "./sandbox-provider";

export type SupportedProviderId =
  | "moonpay_commerce"
  | "hosted_card"
  | "ach"
  | "sandbox_test";

/**
 * Modular provider registry.
 * Adding Stripe, Square, or a dedicated ACH rail only requires implementing
 * PaymentProvider and registering it here — Checkout & Webhooks stay unchanged.
 */
export function resolvePaymentProvider(
  providerId: string,
  moonpayConfig: MoonPayConfig
): PaymentProvider {
  switch (providerId) {
    case "moonpay_commerce":
      return new MoonPayCommerceProvider(moonpayConfig);
    case "hosted_card":
      return new SandboxPaymentProvider(
        "hosted_card",
        "Credit / Debit Card (Test Sandbox — Ready for Live Processor)"
      );
    case "ach":
      return new SandboxPaymentProvider(
        "ach",
        "Commercial ACH Bank Transfer (Test Sandbox)"
      );
    case "sandbox_test":
    default:
      return new SandboxPaymentProvider(
        "sandbox_test",
        "Development Sandbox Checkout"
      );
  }
}

export interface CheckoutPaymentRailSummary {
  id: SupportedProviderId;
  label: string;
  badge: string;
  description: string;
  eligible: boolean;
  reason?: string;
  isSandbox: boolean;
}

export async function listCheckoutPaymentRails(
  moonpayConfig: MoonPayConfig,
  context: { amountCents: number; billingState?: string }
): Promise<CheckoutPaymentRailSummary[]> {
  const moonpay = new MoonPayCommerceProvider(moonpayConfig);
  const mpCheck = await moonpay.isEligible(context);

  const cardProvider = resolvePaymentProvider("hosted_card", moonpayConfig);
  const achProvider = resolvePaymentProvider("ach", moonpayConfig);

  return [
    {
      id: "moonpay_commerce",
      label: "MoonPay Commerce Checkout",
      badge: moonpay.isSandbox
        ? "Sandbox Test Mode · Pending Merchant Activation"
        : "Hosted Fiat / Crypto Checkout",
      description: moonpay.isSandbox
        ? "Merchant settlement & region eligibility configuration is in Development/Sandbox mode until live MoonPay Commerce credentials are activated."
        : "Complete payment securely via MoonPay Commerce's hosted checkout. Settlement and payment methods depend on merchant approval and billing state.",
      eligible: mpCheck.eligible,
      reason: mpCheck.reason,
      isSandbox: moonpay.isSandbox,
    },
    {
      id: "hosted_card",
      label: "Credit or Debit Card (Hosted Checkout)",
      badge: cardProvider.isSandbox
        ? "Test Mode · Modular Card Slot"
        : "Visa · Mastercard · Amex",
      description:
        "PCI-safe hosted card handoff. No card numbers touch TurfCraft Power Equipment servers. Ready to connect your approved card processor.",
      eligible: true,
      isSandbox: cardProvider.isSandbox,
    },
    {
      id: "ach",
      label: "ACH Bank Transfer (Commercial Fleet)",
      badge: achProvider.isSandbox
        ? "Test Mode · Fleet ACH"
        : "Low-Fee Commercial Transfer",
      description:
        "Ideal for commercial zero-turn mowers, crate engines, and fleet accounts. Equipment dispatches after verified settlement.",
      eligible: true,
      isSandbox: achProvider.isSandbox,
    },
  ];
}
