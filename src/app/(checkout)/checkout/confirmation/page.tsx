"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Loader2,
  Package,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { SectionContainer } from "@/components/ui";
import { formatMoney } from "@/lib/utils";
import { trackPurchase } from "@/lib/analytics/ga4";
import { useStorefront } from "@/components/storefront/storefront-provider";

interface ConfirmationData {
  order: {
    order_number: string;
    customer_name: string;
    customer_email: string;
    subtotal_cents: number;
    discount_cents: number;
    shipping_cents: number;
    tax_cents: number;
    total_cents: number;
    payment_status: string;
    fulfillment_status: string;
    paid_at: string | null;
    shipping_address_snapshot: {
      firstName?: string;
      lastName?: string;
      line1?: string;
      city?: string;
      state?: string;
      postalCode?: string;
    };
    shipping_method_snapshot: {
      name?: string;
    };
  };
  payment: {
    provider: string;
    provider_transaction_id: string | null;
    status: string;
    settlement_mode: string | null;
  };
  items: Array<{
    id: string;
    product_title: string;
    sku: string;
    quantity: number;
    line_total_cents: number;
  }>;
}

function ConfirmationContent() {
  const searchParams = useSearchParams();
  const { clearCart } = useStorefront();
  const orderNumber = searchParams.get("order") ?? "";
  const sessionId = searchParams.get("session") ?? "";

  const [data, setData] = React.useState<ConfirmationData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const fetchStatus = React.useCallback(async () => {
    if (!orderNumber || !sessionId) {
      setError("Missing order confirmation reference.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/checkout/order-status?order=${encodeURIComponent(
          orderNumber
        )}&session=${encodeURIComponent(sessionId)}`
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Unable to verify order status.");
        return;
      }
      const typed = json as ConfirmationData;
      setData(typed);
      if (typed.order.payment_status === "paid") {
        clearCart();
        trackPurchase({
          transactionId: typed.order.order_number,
          value: typed.order.total_cents / 100,
          tax: typed.order.tax_cents / 100,
          shipping: typed.order.shipping_cents / 100,
          items: typed.items.map((item) => ({
            item_id: item.sku || item.id,
            item_name: item.product_title,
            price:
              item.quantity > 0
                ? item.line_total_cents / item.quantity / 100
                : item.line_total_cents / 100,
            quantity: item.quantity,
          })),
        });
      }
    } catch {
      setError("Network error verifying order confirmation.");
    } finally {
      setLoading(false);
    }
  }, [orderNumber, sessionId, clearCart]);

  React.useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  if (loading) {
    return (
      <SectionContainer size="checkout">
        <div className="max-w-xl mx-auto bg-surface border border-outline-variant rounded-md p-10 text-center flex flex-col items-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-primary" />
          <p className="font-body text-body-md text-on-surface-variant">
            Verifying payment status with server...
          </p>
        </div>
      </SectionContainer>
    );
  }

  if (error || !data) {
    return (
      <SectionContainer size="checkout">
        <div className="max-w-xl mx-auto bg-surface border border-outline-variant rounded-md p-8 flex flex-col gap-4">
          <h1 className="font-headline text-headline-md text-on-surface">
            Order Lookup Unavailable
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {error ?? "We could not locate this order confirmation."}
          </p>
          <div className="flex gap-3">
            <Link
              href="/order-tracking"
              className="px-4 py-2.5 bg-primary text-on-primary rounded font-label text-label-md"
            >
              Track Order
            </Link>
            <Link
              href="/shop"
              className="px-4 py-2.5 border border-outline-variant rounded font-label text-label-md"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </SectionContainer>
    );
  }

  const isPaid = data.order.payment_status === "paid";
  const isFailed =
    data.order.payment_status === "failed" ||
    data.order.payment_status === "expired";

  return (
    <SectionContainer size="checkout">
      <div className="max-w-2xl mx-auto bg-surface border border-outline-variant rounded-md p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex items-start gap-4 border-b border-outline-variant pb-5">
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
              isPaid
                ? "bg-primary-container text-primary"
                : isFailed
                  ? "bg-error-container text-error"
                  : "bg-amber-100 text-warning"
            }`}
          >
            {isPaid ? (
              <CheckCircle2 className="w-6 h-6" />
            ) : isFailed ? (
              <XCircle className="w-6 h-6" />
            ) : (
              <Clock className="w-6 h-6" />
            )}
          </div>
          <div>
            <span className="font-mono text-mono-sm text-primary">
              Order {data.order.order_number}
            </span>
            <h1 className="font-headline text-headline-md text-on-surface mt-0.5">
              {isPaid
                ? "Payment Verified — Order Confirmed!"
                : isFailed
                  ? `Payment ${data.order.payment_status.toUpperCase()}`
                  : "Order Created — Awaiting Payment Verification"}
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant mt-1">
              {isPaid
                ? `Thank you, ${data.order.customer_name}. Stock has been allocated and your order is now queued for warehouse fulfillment.`
                : isFailed
                  ? "No payment was captured and your order has not been charged. You can retry checkout anytime."
                  : "We are waiting for your payment provider's server confirmation webhook before marking this order Paid."}
            </p>
          </div>
        </div>

        {/* Shipping & Payment Snapshot */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-surface-container-low border border-outline-variant rounded p-4 font-body text-body-sm">
          <div>
            <span className="font-label text-[11px] uppercase text-on-surface-variant block">
              Shipping To
            </span>
            <p className="text-on-surface mt-1 font-medium">
              {data.order.customer_name}
            </p>
            <p className="text-on-surface-variant">
              {data.order.shipping_address_snapshot.line1},{" "}
              {data.order.shipping_address_snapshot.city},{" "}
              {data.order.shipping_address_snapshot.state}{" "}
              {data.order.shipping_address_snapshot.postalCode}
            </p>
            {data.order.shipping_method_snapshot.name && (
              <p className="text-primary mt-1 font-label text-[12px]">
                {data.order.shipping_method_snapshot.name}
              </p>
            )}
          </div>
          <div>
            <span className="font-label text-[11px] uppercase text-on-surface-variant block">
              Payment Details
            </span>
            <p className="text-on-surface mt-1 font-mono text-mono-sm">
              Status: {data.order.payment_status.toUpperCase()}
            </p>
            <p className="text-on-surface-variant">
              Provider: {data.payment.provider}
            </p>
            {data.payment.provider_transaction_id && (
              <p className="font-mono text-[11px] text-on-surface-variant mt-0.5">
                Ref: {data.payment.provider_transaction_id}
              </p>
            )}
          </div>
        </div>

        {/* Itemized Receipt */}
        <div className="border border-outline-variant rounded overflow-hidden">
          <ul className="divide-y divide-outline-variant">
            {data.items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-4 px-4 py-3 text-body-sm"
              >
                <div>
                  <p className="font-title text-title-sm text-on-surface">
                    {item.product_title}
                  </p>
                  <p className="font-mono text-[11px] text-on-surface-variant">
                    SKU: {item.sku} · Qty {item.quantity}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-on-surface">
                  {formatMoney(item.line_total_cents)}
                </span>
              </li>
            ))}
          </ul>
          <div className="bg-surface-container-low border-t border-outline-variant px-4 py-3 flex flex-col gap-1 text-body-sm">
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Subtotal</span>
              <span className="font-mono tabular-nums">
                {formatMoney(data.order.subtotal_cents)}
              </span>
            </div>
            {data.order.discount_cents > 0 && (
              <div className="flex justify-between text-success">
                <span>Discount</span>
                <span className="font-mono tabular-nums">
                  −{formatMoney(data.order.discount_cents)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Shipping</span>
              <span className="font-mono tabular-nums">
                {formatMoney(data.order.shipping_cents)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Tax</span>
              <span className="font-mono tabular-nums">
                {formatMoney(data.order.tax_cents)}
              </span>
            </div>
            <div className="flex justify-between pt-2 mt-1 border-t border-outline-variant font-title text-title-md text-on-surface">
              <span>Total</span>
              <span className="font-mono tabular-nums">
                {formatMoney(data.order.total_cents)}
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3">
          {!isPaid && !isFailed && (
            <button
              type="button"
              onClick={() => void fetchStatus()}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh Payment Status
            </button>
          )}
          {isFailed ? (
            <Link
              href="/checkout"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
            >
              Return to Checkout &amp; Retry
            </Link>
          ) : (
            <Link
              href="/order-tracking"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
            >
              <Package className="w-4 h-4" />
              Track Order Status
            </Link>
          )}
          <Link
            href="/shop"
            className="px-5 py-2.5 border border-outline-variant rounded font-label text-label-md text-on-surface hover:bg-surface-container"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </SectionContainer>
  );
}

export default function OrderConfirmationPage() {
  return (
    <React.Suspense
      fallback={
        <SectionContainer size="checkout">
          <div className="max-w-xl mx-auto bg-surface border border-outline-variant rounded-md p-10 text-center">
            <Loader2 className="w-7 h-7 animate-spin text-primary mx-auto" />
          </div>
        </SectionContainer>
      }
    >
      <ConfirmationContent />
    </React.Suspense>
  );
}
