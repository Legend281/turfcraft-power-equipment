"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Package,
  Search,
  Truck,
} from "lucide-react";

interface TrackedOrderResult {
  orderNumber: string;
  placedDate: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  carrier: string;
  trackingNumber: string;
  trackingUrl: string | null;
  items: string[];
}

export function OrderTrackingClient() {
  const [orderNumber, setOrderNumber] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [isDemo, setIsDemo] = React.useState(false);
  const [result, setResult] = React.useState<TrackedOrderResult | null>(null);
  const [notFoundMsg, setNotFoundMsg] = React.useState<string | null>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = orderNumber.trim().toUpperCase();
    if (!cleaned || !email.trim()) {
      setNotFoundMsg("Enter both your order number and billing email address.");
      setResult(null);
      return;
    }

    setLoading(true);
    setNotFoundMsg(null);
    setResult(null);

    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: cleaned, email: email.trim() }),
      });
      const data = (await res.json()) as {
        found: boolean;
        isDemo?: boolean;
        order?: TrackedOrderResult;
        message?: string;
      };

      setIsDemo(Boolean(data.isDemo));
      if (data.found && data.order) {
        setResult(data.order);
      } else {
        setNotFoundMsg(
          data.message ?? "No matching order found for that email address."
        );
      }
    } catch {
      setNotFoundMsg("Unable to reach order tracking service. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <form
        onSubmit={handleLookup}
        className="bg-surface border border-outline-variant rounded-md p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-md"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-on-surface uppercase">
              Order Number *
            </span>
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. TC-2026-8841"
              className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-mono text-mono-sm text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-on-surface uppercase">
              Billing Email Address *
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs">
          <button
            type="button"
            onClick={() => {
              setOrderNumber("TC-2026-8841");
              setEmail("sample@turfcraftpowerequipment.store");
            }}
            className="font-label text-label-sm text-primary hover:underline"
          >
            Fill sample order (TC-2026-8841)
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-gutter-xs px-gutter-xl py-2.5 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-secondary active:scale-[0.97] disabled:opacity-60 transition-[transform,background-color]"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="w-4 h-4" aria-hidden="true" />
            )}
            <span>Track Order</span>
          </button>
        </div>
      </form>

      {notFoundMsg && (
        <div className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex items-start gap-gutter-md">
          <AlertCircle
            className="w-5 h-5 text-primary shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="flex flex-col gap-2">
            <p className="font-body text-body-md text-on-surface">
              {notFoundMsg}
            </p>
            <Link
              href="/contact"
              className="font-label text-label-sm text-primary hover:underline"
            >
              Need help locating a shipment? Contact our counter →
            </Link>
          </div>
        </div>
      )}

      {result && (
        <div className="bg-surface border border-primary/40 rounded-md p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-md">
            <div>
              <span className="font-label text-label-sm text-primary uppercase">
                {isDemo
                  ? "Preview Sample Tracking"
                  : "Verified Order Status"}
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface mt-0.5">
                Order {result.orderNumber}
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Placed {result.placedDate} · Payment:{" "}
                <strong className="capitalize text-on-surface">
                  {result.paymentStatus}
                </strong>
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-gutter-md py-1.5 bg-primary-container text-on-primary-container rounded font-label text-label-md capitalize">
              <Truck className="w-4 h-4" aria-hidden="true" />
              <span>{result.fulfillmentStatus.replace("_", " ")}</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            {[
              {
                label: `1. Payment (${result.paymentStatus})`,
                icon: CheckCircle2,
              },
              {
                label: "2. Fulfillment & Shop Prep",
                icon: Package,
              },
              {
                label: `3. Carrier (${result.carrier})`,
                icon: Truck,
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.label}
                  className="p-gutter-md bg-surface-container-low border border-outline-variant rounded flex items-center gap-gutter-sm"
                >
                  <Icon
                    className="w-5 h-5 text-primary shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-title text-title-sm text-on-surface capitalize">
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-1.5 pt-gutter-sm border-t border-outline-variant">
            <span className="font-label text-label-sm text-on-surface-variant uppercase">
              Carrier Tracking Reference
            </span>
            <p className="font-mono text-mono-md text-on-surface">
              {result.carrier}: {result.trackingNumber}
            </p>
            {result.trackingUrl && (
              <a
                href={result.trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-label text-label-sm text-primary hover:underline self-start"
              >
                Open Carrier Tracking Page →
              </a>
            )}
            <ul className="pt-2 flex flex-col gap-1 font-body text-body-sm text-on-surface-variant">
              {result.items.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
