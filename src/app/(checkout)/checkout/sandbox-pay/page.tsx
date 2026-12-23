"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  FlaskConical,
  Loader2,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { SectionContainer } from "@/components/ui";
import { formatMoney } from "@/lib/utils";
import { useStorefront } from "@/components/storefront/storefront-provider";

interface SandboxOrderState {
  order: {
    order_number: string;
    customer_name: string;
    customer_email: string;
    total_cents: number;
    payment_status: string;
    fulfillment_status: string;
  };
  payment: {
    provider: string;
    provider_session_id: string;
    status: string;
    amount_cents: number;
  };
  items: Array<{
    id: string;
    product_title: string;
    sku: string;
    quantity: number;
    line_total_cents: number;
  }>;
}

function SandboxPayContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { clearCart } = useStorefront();

  const sessionId = searchParams.get("session") ?? "";
  const orderNumber = searchParams.get("order") ?? "";

  const [state, setState] = React.useState<SandboxOrderState | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [triggering, setTriggering] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!sessionId || !orderNumber) {
      setError("Missing sandbox payment session parameters.");
      setLoading(false);
      return;
    }

    fetch(
      `/api/checkout/order-status?order=${encodeURIComponent(
        orderNumber
      )}&session=${encodeURIComponent(sessionId)}`
    )
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) {
          setError(d.error ?? "Unable to load payment session.");
          return;
        }
        setState(d as SandboxOrderState);
      })
      .catch(() => setError("Network error loading payment session."))
      .finally(() => setLoading(false));
  }, [sessionId, orderNumber]);

  async function triggerOutcome(outcome: "paid" | "failed" | "expired") {
    setTriggering(outcome);
    setError(null);
    try {
      const res = await fetch("/api/checkout/sandbox-trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, outcome }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Webhook simulation failed.");
        return;
      }

      if (outcome === "paid") {
        clearCart();
      }

      router.push(
        `/checkout/confirmation?order=${encodeURIComponent(
          orderNumber
        )}&session=${encodeURIComponent(sessionId)}`
      );
    } catch {
      setError("Network error triggering signed webhook.");
    } finally {
      setTriggering(null);
    }
  }

  if (loading) {
    return (
      <SectionContainer size="checkout">
        <div className="max-w-xl mx-auto bg-surface border border-outline-variant rounded-md p-10 text-center flex flex-col items-center gap-3">
          <Loader2 className="w-7 h-7 animate-spin text-primary" />
          <p className="font-body text-body-md text-on-surface-variant">
            Loading sandbox payment session...
          </p>
        </div>
      </SectionContainer>
    );
  }

  if (error || !state) {
    return (
      <SectionContainer size="checkout">
        <div className="max-w-xl mx-auto bg-surface border border-outline-variant rounded-md p-8 flex flex-col gap-4">
          <div className="flex items-center gap-2 text-error font-headline text-headline-sm">
            <ShieldAlert className="w-5 h-5" />
            Payment Session Error
          </div>
          <p className="font-body text-body-md text-on-surface-variant">
            {error ?? "Session unavailable."}
          </p>
          <Link
            href="/checkout"
            className="self-start px-4 py-2.5 bg-primary text-on-primary rounded font-label text-label-md"
          >
            Return to Checkout
          </Link>
        </div>
      </SectionContainer>
    );
  }

  return (
    <SectionContainer size="checkout">
      <div className="max-w-2xl mx-auto bg-surface border border-outline-variant rounded-md overflow-hidden shadow-sm">
        {/* Explicit Sandbox Development Banner */}
        <div className="bg-amber-100 border-b border-amber-300 px-6 py-3.5 flex items-center gap-3 text-amber-950">
          <FlaskConical className="w-5 h-5 shrink-0" />
          <div className="text-body-sm">
            <strong className="font-label uppercase tracking-wider block">
              Development / Sandbox Payment Mode — No Real Funds Charged
            </strong>
            <span>
              Choose an outcome below to fire a real HMAC-SHA256 signed webhook
              to your server and verify order confirmation + inventory deduction.
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-outline-variant pb-4">
            <div>
              <span className="font-mono text-mono-sm text-primary">
                Order {state.order.order_number} · Provider:{" "}
                {state.payment.provider}
              </span>
              <h1 className="font-headline text-headline-md text-on-surface mt-0.5">
                Hosted Checkout Simulator
              </h1>
              <p className="font-body text-body-sm text-on-surface-variant">
                {state.order.customer_name} ({state.order.customer_email})
              </p>
            </div>
            <div className="text-right">
              <span className="font-label text-label-sm uppercase text-on-surface-variant block">
                Amount Due
              </span>
              <span className="font-headline text-headline-md text-on-surface tabular-nums">
                {formatMoney(state.order.total_cents)}
              </span>
            </div>
          </div>

          <ul className="divide-y divide-outline-variant rounded border border-outline-variant">
            {state.items.map((item) => (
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

          <div className="flex flex-col gap-3 pt-2">
            <button
              type="button"
              disabled={triggering !== null}
              onClick={() => triggerOutcome("paid")}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-secondary disabled:opacity-60"
            >
              {triggering === "paid" ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              Simulate Verified Payment (Signed Paid Webhook)
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={triggering !== null}
                onClick={() => triggerOutcome("failed")}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-error/40 text-error bg-error-container/40 rounded font-label text-label-md hover:bg-error-container disabled:opacity-60"
              >
                {triggering === "failed" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <XCircle className="w-4 h-4" />
                )}
                Simulate Payment Failed
              </button>

              <button
                type="button"
                disabled={triggering !== null}
                onClick={() => triggerOutcome("expired")}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-outline-variant text-on-surface rounded font-label text-label-md hover:bg-surface-container disabled:opacity-60"
              >
                {triggering === "expired" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Clock className="w-4 h-4" />
                )}
                Simulate Session Expired
              </button>
            </div>
          </div>

          <p className="font-mono text-[11px] text-on-surface-variant text-center">
            Session ID: {state.payment.provider_session_id} · Current DB Status:{" "}
            {state.order.payment_status.toUpperCase()}
          </p>
        </div>
      </div>
    </SectionContainer>
  );
}

export default function SandboxPayPage() {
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
      <SandboxPayContent />
    </React.Suspense>
  );
}
