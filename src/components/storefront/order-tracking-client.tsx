"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Package,
  Search,
  Truck,
  AlertCircle,
} from "lucide-react";

interface DemoOrderStatus {
  orderNumber: string;
  placedDate: string;
  fulfillmentStatus: "Processing" | "Shipped" | "Delivered";
  carrier: string;
  trackingNumber: string;
  eta: string;
  items: string[];
}

const DEMO_SAMPLE_ORDER: DemoOrderStatus = {
  orderNumber: "TC-2026-8841",
  placedDate: "April 12, 2026",
  fulfillmentStatus: "Shipped",
  carrier: "UPS Ground",
  trackingNumber: "1Z999AA10123456784",
  eta: "Estimated Delivery: 2 Business Days",
  items: [
    "1× 54-Inch Complete Mower Deck Rebuild Kit (MPN: 918-04822B-KIT)",
    "1× 7000 Series Complete Engine Tune-Up & Oil Kit (MPN: 32-789-02-S)",
  ],
};

export function OrderTrackingClient() {
  const [orderNumber, setOrderNumber] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [result, setResult] = React.useState<DemoOrderStatus | null>(null);
  const [notFoundMsg, setNotFoundMsg] = React.useState<string | null>(null);

  function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = orderNumber.trim().toUpperCase();
    if (!cleaned || !email.trim()) {
      setNotFoundMsg("Enter both your order number and billing email address.");
      setResult(null);
      return;
    }

    if (cleaned === DEMO_SAMPLE_ORDER.orderNumber) {
      setNotFoundMsg(null);
      setResult(DEMO_SAMPLE_ORDER);
      return;
    }

    setResult(null);
    setNotFoundMsg(
      `No live order found for "${cleaned}" in local development preview. Try sample order TC-2026-8841 to preview tracking status, or check back once live Supabase orders are connected in Phase 4.`
    );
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
              setEmail("curt@greenfieldturf.com");
            }}
            className="font-label text-label-sm text-primary hover:underline"
          >
            Fill sample order (TC-2026-8841)
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-gutter-xs px-gutter-xl py-2.5 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-secondary"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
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
                Development Sample Tracking Preview
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface mt-0.5">
                Order {result.orderNumber}
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Placed {result.placedDate} · {result.eta}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-gutter-md py-1.5 bg-primary-container text-on-primary-container rounded font-label text-label-md">
              <Truck className="w-4 h-4" aria-hidden="true" />
              <span>{result.fulfillmentStatus}</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            {[
              { label: "1. Payment Verified", done: true, icon: CheckCircle2 },
              { label: "2. Picked & Packed", done: true, icon: Package },
              {
                label: `3. Dispatched (${result.carrier})`,
                done: true,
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
                  <span className="font-title text-title-sm text-on-surface">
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
