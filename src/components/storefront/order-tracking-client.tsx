"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  FileText,
  Loader2,
  Lock,
  MapPin,
  Package,
  Search,
  Truck,
  XCircle,
} from "lucide-react";

interface TrackedOrderItem {
  title: string;
  sku: string;
  mpn: string | null;
  quantity: number;
  lineTotalCents: number;
  imageUrl: string | null;
  shippingClass: string;
}

interface TrackedOrderResult {
  orderNumber: string;
  placedDate: string;
  paidDate: string | null;
  cancelledDate: string | null;
  paymentStatus: string;
  fulfillmentStatus: string;
  totalCents: number;
  currency: string;
  shippingMethodName: string | null;
  isPickup: boolean;
  destination: string | null;
  carrier: string | null;
  serviceLevel: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  bolNumber: string | null;
  isLtlFreight: boolean;
  shippedDate: string | null;
  deliveredDate: string | null;
  shipmentNotes: string | null;
  items: TrackedOrderItem[];
}

function formatMoney(cents: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(cents / 100);
}

function formatFulfillmentBadge(status: string): string {
  const map: Record<string, string> = {
    pending: "Order Received",
    processing: "Processing",
    pdi_pending: "Shop PDI Inspection",
    ready_to_pack: "Ready to Dispatch",
    shipped: "In Transit",
    delivered: "Delivered",
    cancelled: "Cancelled",
  };
  return map[status] ?? status.replace(/_/g, " ");
}

function getProgressIndex(status: string, paymentStatus: string): number {
  if (status === "cancelled") return -1;
  if (status === "delivered") return 3;
  if (status === "shipped") return 2;
  if (
    status === "processing" ||
    status === "pdi_pending" ||
    status === "ready_to_pack"
  ) {
    return 1;
  }
  return paymentStatus === "paid" ? 1 : 0;
}

export function OrderTrackingClient() {
  const [orderNumber, setOrderNumber] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState<TrackedOrderResult | null>(null);
  const [notFoundMsg, setNotFoundMsg] = React.useState<string | null>(null);
  const [copiedField, setCopiedField] = React.useState<string | null>(null);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const presetOrder = params.get("order") ?? params.get("orderNumber");
    const presetEmail = params.get("email");
    if (presetOrder) setOrderNumber(presetOrder.toUpperCase());
    if (presetEmail) setEmail(presetEmail);
  }, []);

  async function handleCopy(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      setTimeout(() => {
        setCopiedField((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      // Clipboard unavailable
    }
  }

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
        order?: TrackedOrderResult;
        message?: string;
      };

      if (data.found && data.order) {
        setResult(data.order);
      } else {
        setNotFoundMsg(
          data.message ?? "No matching order found for that email address."
        );
      }
    } catch {
      setNotFoundMsg(
        "Unable to reach order tracking service. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const progressIdx = result
    ? getProgressIndex(result.fulfillmentStatus, result.paymentStatus)
    : -1;

  const isCancelled = result?.fulfillmentStatus === "cancelled";

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Lookup Console Card */}
      <form
        onSubmit={handleLookup}
        className="overflow-hidden rounded-xl border border-outline-variant bg-surface shadow-[0_14px_40px_rgba(14,32,22,0.08)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant bg-surface-container-low/70 px-gutter-lg py-gutter-md">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-accent">
              <Search className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-title text-title-md text-on-surface">
                Locate Your Shipment
              </h2>
              <p className="font-body text-xs text-on-surface-variant">
                Verified by exact order number &amp; billing email
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-3 py-1 font-mono text-[11px] text-on-surface-variant">
            <Lock className="h-3 w-3 text-primary" aria-hidden="true" />
            <span>Private Lookup</span>
          </span>
        </div>

        <div className="flex flex-col gap-gutter-md p-gutter-lg lg:p-gutter-xl">
          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm uppercase tracking-wider text-on-surface">
                Order Number *
              </span>
              <input
                type="text"
                required
                autoComplete="off"
                spellCheck={false}
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                placeholder="TC-10001"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3.5 py-3 font-mono text-[15px] text-on-surface placeholder:text-on-surface-variant/55 transition-colors focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm uppercase tracking-wider text-on-surface">
                Billing Email Address *
              </span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3.5 py-3 font-body text-[15px] text-on-surface placeholder:text-on-surface-variant/55 transition-colors focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </label>
          </div>

          <div className="flex flex-col-reverse items-stretch justify-between gap-gutter-sm border-t border-outline-variant/70 pt-gutter-md sm:flex-row sm:items-center">
            <p className="font-body text-xs text-on-surface-variant">
              Found in your TurfCraft order confirmation email (starts with{" "}
              <code className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-[11px] text-on-surface">
                TC-
              </code>
              ).
            </p>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 font-label text-label-lg font-semibold text-on-primary shadow-[0_6px_18px_rgba(27,67,50,0.22)] transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.98] disabled:opacity-60"
            >
              {loading ? (
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Search className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{loading ? "Checking Dispatch..." : "Track Shipment"}</span>
              {!loading && (
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Not Found / Error State */}
      {notFoundMsg && (
        <div
          role="alert"
          className="rounded-xl border border-outline-variant bg-surface p-gutter-lg shadow-sm"
        >
          <div className="flex items-start gap-gutter-md">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-800">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-3">
              <div>
                <h3 className="font-title text-title-md text-on-surface">
                  Order Not Matched
                </h3>
                <p className="mt-1 font-body text-body-md text-on-surface-variant">
                  {notFoundMsg}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-label text-label-sm font-semibold text-on-primary transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.98]"
                >
                  <span>Contact Parts Counter</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant px-4 py-2 font-label text-label-sm font-semibold text-on-surface transition-colors hover:border-primary/40 hover:text-primary"
                >
                  <span>Sign In to View All Orders</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Live Tracked Order Result */}
      {result && (
        <div className="overflow-hidden rounded-xl border border-primary/25 bg-surface shadow-[0_18px_48px_rgba(14,32,22,0.1)]">
          {/* Dark Industrial Status Banner */}
          <div className="flex flex-wrap items-center justify-between gap-gutter-md bg-[#0E1D15] px-gutter-lg py-gutter-lg text-white">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                  Verified Order Status
                </span>
                {result.isLtlFreight && (
                  <span className="rounded bg-accent/20 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                    LTL Freight
                  </span>
                )}
                {result.isPickup && (
                  <span className="rounded bg-white/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white">
                    Local Pickup
                  </span>
                )}
              </div>
              <h2 className="font-mono text-[22px] font-bold tracking-tight text-white sm:text-[26px]">
                {result.orderNumber}
              </h2>
              <p className="font-body text-xs text-white/70">
                Placed {result.placedDate}
                {result.destination ? ` · Shipping to ${result.destination}` : ""}
                {result.totalCents > 0
                  ? ` · ${formatMoney(result.totalCents, result.currency)}`
                  : ""}
              </p>
            </div>

            <span
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 font-label text-label-md font-semibold ${
                isCancelled
                  ? "border-red-400/35 bg-red-950/60 text-red-200"
                  : result.fulfillmentStatus === "delivered"
                    ? "border-accent/40 bg-accent text-on-accent"
                    : "border-accent/35 bg-primary/80 text-accent"
              }`}
            >
              {isCancelled ? (
                <XCircle className="h-4 w-4" aria-hidden="true" />
              ) : result.fulfillmentStatus === "delivered" ? (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Truck className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{formatFulfillmentBadge(result.fulfillmentStatus)}</span>
            </span>
          </div>

          <div className="flex flex-col gap-gutter-lg p-gutter-lg lg:p-gutter-xl">
            {/* Step Progress Rail */}
            {isCancelled ? (
              <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50/70 p-gutter-md text-red-950">
                <XCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="font-title text-title-sm">
                    Order Cancelled
                    {result.cancelledDate ? ` on ${result.cancelledDate}` : ""}
                  </span>
                  <p className="font-body text-body-sm text-red-900/80">
                    If you have questions regarding a refund or replacement
                    order, contact our counter with reference{" "}
                    <strong className="font-mono">{result.orderNumber}</strong>.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                {[
                  {
                    title: "Order Confirmed",
                    meta:
                      result.paidDate ??
                      (result.paymentStatus === "paid"
                        ? "Payment Verified"
                        : `Payment: ${result.paymentStatus}`),
                    icon: ClipboardCheck,
                  },
                  {
                    title: result.isLtlFreight
                      ? "Shop PDI & Crating"
                      : "Picking & Packing",
                    meta:
                      result.fulfillmentStatus === "pdi_pending"
                        ? "In Service Bay"
                        : progressIdx >= 2
                          ? "Completed"
                          : "In Queue",
                    icon: Package,
                  },
                  {
                    title: result.isPickup
                      ? "Staged for Pickup"
                      : "Carrier Dispatched",
                    meta:
                      result.shippedDate ??
                      (result.carrier ? result.carrier : "Pending Dispatch"),
                    icon: result.isPickup ? MapPin : Truck,
                  },
                  {
                    title: result.isPickup ? "Picked Up" : "Delivered",
                    meta:
                      result.deliveredDate ??
                      (progressIdx === 3 ? "Completed" : "Upcoming"),
                    icon: CheckCircle2,
                  },
                ].map((step, idx) => {
                  const Icon = step.icon;
                  const done = idx < progressIdx || progressIdx === 3;
                  const active = idx === progressIdx && progressIdx < 3;
                  return (
                    <div
                      key={step.title}
                      className={`flex flex-col gap-2 rounded-lg border p-3.5 transition-colors ${
                        active
                          ? "border-primary bg-primary/[0.06] ring-1 ring-primary/20"
                          : done
                            ? "border-primary/25 bg-surface-container-low"
                            : "border-outline-variant bg-surface opacity-70"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-md ${
                            done
                              ? "bg-primary text-on-primary"
                              : active
                                ? "bg-accent text-on-accent"
                                : "bg-surface-container text-on-surface-variant"
                          }`}
                        >
                          {done ? (
                            <Check className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          )}
                        </span>
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
                          0{idx + 1}
                        </span>
                      </div>
                      <div>
                        <p className="font-title text-[13px] font-semibold leading-snug text-on-surface">
                          {step.title}
                        </p>
                        <p className="mt-0.5 font-body text-[12px] capitalize text-on-surface-variant">
                          {step.meta}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Carrier & Tracking Reference Box */}
            <div className="grid grid-cols-1 gap-gutter-md rounded-lg border border-outline-variant bg-surface-container-low/75 p-gutter-md sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <span className="font-label text-[11px] uppercase tracking-wider text-on-surface-variant">
                  Carrier &amp; Service
                </span>
                <p className="font-title text-title-md text-on-surface">
                  {result.carrier ??
                    (result.isPickup
                      ? "Greenwich Yard Will-Call"
                      : "Pending Carrier Assignment")}
                </p>
                {(result.serviceLevel || result.shippingMethodName) && (
                  <p className="font-body text-xs text-on-surface-variant">
                    {result.serviceLevel ?? result.shippingMethodName}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="font-label text-[11px] uppercase tracking-wider text-on-surface-variant">
                  Tracking Reference
                </span>
                {result.trackingNumber ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="rounded bg-surface px-2.5 py-1 font-mono text-sm font-semibold text-on-surface border border-outline-variant">
                      {result.trackingNumber}
                    </code>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(result.trackingNumber!, "tracking")
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-outline-variant bg-surface px-2.5 py-1 font-label text-xs text-on-surface transition-colors hover:border-primary/40 hover:text-primary active:scale-[0.97]"
                    >
                      {copiedField === "tracking" ? (
                        <>
                          <Check
                            className="h-3.5 w-3.5 text-primary"
                            aria-hidden="true"
                          />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Assigned automatically upon dispatch
                  </p>
                )}

                {result.bolNumber && (
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 font-label uppercase text-on-surface-variant">
                      <FileText className="h-3.5 w-3.5 text-primary" />
                      BOL #:
                    </span>
                    <code className="font-mono font-semibold text-on-surface">
                      {result.bolNumber}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopy(result.bolNumber!, "bol")}
                      className="text-primary hover:underline"
                    >
                      {copiedField === "bol" ? "Copied" : "Copy"}
                    </button>
                  </div>
                )}

                {result.trackingUrl && (
                  <a
                    href={result.trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex w-fit items-center gap-1.5 font-label text-label-sm font-semibold text-primary hover:underline"
                  >
                    <span>Open Carrier Tracking Page</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>

              {result.shipmentNotes && (
                <div className="border-t border-outline-variant/80 pt-3 sm:col-span-2">
                  <span className="font-label text-[11px] uppercase tracking-wider text-on-surface-variant">
                    Dispatch Note
                  </span>
                  <p className="mt-0.5 font-body text-body-sm text-on-surface">
                    {result.shipmentNotes}
                  </p>
                </div>
              )}
            </div>

            {/* Line Items Summary */}
            {result.items.length > 0 && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-outline-variant pb-2">
                  <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                    Items in This Order ({result.items.length})
                  </span>
                  <span className="font-mono text-xs text-on-surface-variant">
                    Payment:{" "}
                    <strong className="capitalize text-on-surface">
                      {result.paymentStatus}
                    </strong>
                  </span>
                </div>

                <ul className="divide-y divide-outline-variant/70">
                  {result.items.map((item, idx) => (
                    <li
                      key={`${item.sku}-${idx}`}
                      className="flex items-center justify-between gap-gutter-md py-3 first:pt-1 last:pb-0"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {item.imageUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="h-12 w-12 shrink-0 rounded-md border border-outline-variant object-cover bg-surface-container-low"
                          />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-outline-variant bg-surface-container-low text-on-surface-variant">
                            <Package className="h-5 w-5" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-title text-title-sm text-on-surface">
                            {item.title}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-on-surface-variant">
                            <span>Qty {item.quantity}</span>
                            {item.mpn && <span>· MPN {item.mpn}</span>}
                            <span className="capitalize">
                              · {item.shippingClass.replace(/_/g, " ")}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-on-surface">
                        {formatMoney(item.lineTotalCents, result.currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
