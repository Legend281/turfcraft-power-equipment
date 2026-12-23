import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import { parseMoonPayConfig } from "@/lib/commerce/checkout-calc";
import {
  PaymentsManagerClient,
  type PaymentLedgerRow,
} from "@/components/admin/payments-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  await requireAdminPage("payments.read");
  const { db } = await getAdminDb();
  if (!db) return null;

  const [settingsRes, paymentsRes, ordersRes] = await Promise.all([
    db
      .from("store_settings")
      .select("moonpay_config")
      .eq("id", 1)
      .maybeSingle(),
    db
      .from("payments")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    db.from("orders").select("id, order_number, customer_email"),
  ]);

  const orderMap = new Map((ordersRes.data ?? []).map((o) => [o.id, o]));

  const rows: PaymentLedgerRow[] = (paymentsRes.data ?? []).map((p) => {
    const ord = orderMap.get(p.order_id);
    return {
      id: p.id,
      orderNumber: ord?.order_number ?? p.order_id.slice(0, 8),
      customerEmail: ord?.customer_email ?? "—",
      provider: p.provider,
      providerSessionId: p.provider_session_id,
      providerTransactionId: p.provider_transaction_id,
      amountCents: p.amount_cents,
      status: p.status,
      settlementMode: p.settlement_mode,
      webhookReceivedAt: p.webhook_received_at,
      createdAt: p.created_at,
    };
  });

  const envStatus = {
    providerMode: (process.env.PAYMENT_PROVIDER_MODE ?? "sandbox").toLowerCase(),
    hasMoonPayApiKey: Boolean(
      process.env.MOONPAY_COMMERCE_API_KEY &&
        !process.env.MOONPAY_COMMERCE_API_KEY.includes("your-") &&
        process.env.MOONPAY_COMMERCE_API_SECRET &&
        !process.env.MOONPAY_COMMERCE_API_SECRET.includes("your-")
    ),
    hasMoonPayWebhookSecret: Boolean(
      process.env.MOONPAY_COMMERCE_WEBHOOK_SECRET &&
        !process.env.MOONPAY_COMMERCE_WEBHOOK_SECRET.includes("your-")
    ),
    hasResendKey: Boolean(
      process.env.RESEND_API_KEY &&
        !process.env.RESEND_API_KEY.includes("your-")
    ),
  };

  return (
    <PaymentsManagerClient
      initialConfig={parseMoonPayConfig(settingsRes.data?.moonpay_config)}
      envStatus={envStatus}
      payments={rows}
    />
  );
}
