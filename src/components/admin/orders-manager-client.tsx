"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Truck,
  Loader2,
  X,
  CheckCircle2,
  ReceiptText,
  Clock,
  DollarSign,
  PackageCheck,
  Mail,
  Phone,
  MapPin,
  Copy,
  Check,
  ExternalLink,
} from "lucide-react";
import { PaginationBar, usePagination } from "@/components/ui";
import { formatMoney } from "@/lib/utils";
import type {
  OrderFulfillmentStatus,
  OrderPaymentStatus,
} from "@/types/database";

export interface AdminOrderView {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  paymentStatus: OrderPaymentStatus;
  fulfillmentStatus: OrderFulfillmentStatus;
  internalNotes: string | null;
  createdAt: string;
  shippingAddress: Record<string, unknown>;
  items: Array<{
    id: string;
    productTitle: string;
    sku: string;
    mpn: string | null;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
  }>;
  shipment: {
    carrier: string | null;
    serviceLevel: string | null;
    trackingNumber: string | null;
    trackingUrl: string | null;
    bolNumber: string | null;
    isLtlFreight: boolean;
    notes: string | null;
  } | null;
}

interface OrdersManagerClientProps {
  initialOrders: AdminOrderView[];
  initialQuery?: string;
}

const CARRIER_PRESETS = [
  "UPS Ground",
  "FedEx Home",
  "USPS Priority",
  "Estes LTL Freight",
  "R+L Carriers LTL",
  "Local Showroom Pickup",
];

const OPEN_FULFILLMENT = new Set<OrderFulfillmentStatus>([
  "pending",
  "processing",
  "pdi_pending",
  "ready_to_pack",
]);

function paymentBadgeClass(status: OrderPaymentStatus) {
  switch (status) {
    case "paid":
      return "bg-emerald-50 text-emerald-800 border border-emerald-200/70";
    case "pending":
      return "bg-amber-100 text-amber-900";
    case "failed":
      return "bg-error-container text-error";
    case "refunded":
    case "partially_refunded":
      return "bg-stone-100 text-stone-700";
    default:
      return "bg-surface-container text-on-surface-variant";
  }
}

function fulfillmentBadgeClass(status: OrderFulfillmentStatus) {
  switch (status) {
    case "delivered":
      return "bg-emerald-50 text-emerald-800";
    case "shipped":
      return "bg-primary-container/80 text-on-primary-container";
    case "cancelled":
      return "bg-error-container text-error";
    case "processing":
    case "pdi_pending":
    case "ready_to_pack":
      return "bg-amber-100 text-amber-900";
    default:
      return "bg-surface-container text-on-surface-variant";
  }
}

function formatShippingAddressLines(addr: Record<string, unknown>): string[] {
  const get = (k: string) =>
    typeof addr[k] === "string" && addr[k] ? (addr[k] as string).trim() : "";
  const name = get("recipient_name") || get("full_name") || get("name");
  const company = get("company");
  const line1 = get("line1") || get("address1") || get("street");
  const line2 = get("line2") || get("address2");
  const city = get("city");
  const state = get("state") || get("region");
  const postal = get("postal_code") || get("zip");
  const country = get("country");
  const cityStateZip = [city, state, postal].filter(Boolean).join(", ");
  return [name, company, line1, line2, cityStateZip, country].filter(Boolean);
}

export function OrdersManagerClient({
  initialOrders,
  initialQuery = "",
}: OrdersManagerClientProps) {
  const router = useRouter();
  const [orders, setOrders] = useState(initialOrders);
  const [query, setQuery] = useState(initialQuery);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);
  const [queueTab, setQueueTab] = useState<
    "all" | "needs_fulfillment" | "shipped" | "delivered" | "cancelled"
  >("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [selected, setSelected] = useState<AdminOrderView | null>(null);
  const [fulfillmentStatus, setFulfillmentStatus] =
    useState<OrderFulfillmentStatus>("pending");
  const [internalNotes, setInternalNotes] = useState("");
  const [carrier, setCarrier] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [bolNumber, setBolNumber] = useState("");
  const [isLtlFreight, setIsLtlFreight] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const listTopRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  const openOrder = (order: AdminOrderView) => {
    setSelected(order);
    setFulfillmentStatus(order.fulfillmentStatus);
    setInternalNotes(order.internalNotes ?? "");
    setCarrier(order.shipment?.carrier ?? "");
    setTrackingNumber(order.shipment?.trackingNumber ?? "");
    setTrackingUrl(order.shipment?.trackingUrl ?? "");
    setBolNumber(order.shipment?.bolNumber ?? "");
    setIsLtlFreight(order.shipment?.isLtlFreight ?? false);
    setCopiedAddr(false);
    setError(null);
  };

  // KPI metrics
  const metrics = useMemo(() => {
    let needsFulfillment = 0;
    let shippedOrDelivered = 0;
    let paidRevenueCents = 0;
    for (const o of orders) {
      if (OPEN_FULFILLMENT.has(o.fulfillmentStatus)) needsFulfillment += 1;
      if (
        o.fulfillmentStatus === "shipped" ||
        o.fulfillmentStatus === "delivered"
      ) {
        shippedOrDelivered += 1;
      }
      if (o.paymentStatus === "paid") paidRevenueCents += o.totalCents;
    }
    return {
      total: orders.length,
      needsFulfillment,
      shippedOrDelivered,
      paidRevenueCents,
    };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (
        queueTab === "needs_fulfillment" &&
        !OPEN_FULFILLMENT.has(o.fulfillmentStatus)
      ) {
        return false;
      }
      if (queueTab === "shipped" && o.fulfillmentStatus !== "shipped") {
        return false;
      }
      if (queueTab === "delivered" && o.fulfillmentStatus !== "delivered") {
        return false;
      }
      if (queueTab === "cancelled" && o.fulfillmentStatus !== "cancelled") {
        return false;
      }
      if (paymentFilter !== "all" && o.paymentStatus !== paymentFilter) {
        return false;
      }
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        (o.shipment?.trackingNumber?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [orders, query, queueTab, paymentFilter]);

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
    resetPage,
  } = usePagination(filtered, 25);

  useEffect(() => {
    resetPage();
  }, [query, queueTab, paymentFilter, resetPage]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/orders/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fulfillmentStatus,
          internalNotes: internalNotes.trim() || null,
          shipment: {
            carrier: carrier.trim() || null,
            trackingNumber: trackingNumber.trim() || null,
            trackingUrl: trackingUrl.trim() || null,
            bolNumber: bolNumber.trim() || null,
            isLtlFreight,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to update order.");
        return;
      }

      const updatedShipment = {
        carrier: carrier.trim() || null,
        serviceLevel: selected.shipment?.serviceLevel ?? null,
        trackingNumber: trackingNumber.trim() || null,
        trackingUrl: trackingUrl.trim() || null,
        bolNumber: bolNumber.trim() || null,
        isLtlFreight,
        notes: selected.shipment?.notes ?? null,
      };

      setOrders((prev) =>
        prev.map((o) =>
          o.id === selected.id
            ? {
                ...o,
                fulfillmentStatus,
                internalNotes: internalNotes.trim() || null,
                shipment: updatedShipment,
              }
            : o
        )
      );
      setSelected(null);
      showToast(
        json.emailNotificationSent
          ? `Order #${selected.orderNumber} updated and customer email notification sent.`
          : `Order #${selected.orderNumber} fulfillment & tracking saved.`
      );
      router.refresh();
    } catch {
      setError("Network error while updating order.");
    } finally {
      setSaving(false);
    }
  };

  const selectedAddrLines = selected
    ? formatShippingAddressLines(selected.shippingAddress)
    : [];

  return (
    <div className="flex flex-col gap-5">
      {/* Clean Page Header */}
      <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-headline text-[24px] font-bold tracking-[-0.02em] text-on-surface sm:text-[28px]">
            Orders
          </h1>
          <p className="mt-1 font-body text-[13.5px] text-on-surface-variant">
            Manage fulfillment stages, parcel tracking, and LTL freight BOL numbers independently from payment verification.
          </p>
        </div>

        <Link
          href="/order-tracking"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex self-start items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3.5 py-2 font-body text-[13px] font-semibold text-on-surface shadow-xs hover:bg-surface-container sm:self-auto"
        >
          <ExternalLink className="h-3.5 w-3.5 text-on-surface-variant" />
          <span>Customer Tracking Page</span>
        </Link>
      </div>

      {/* Feedback Toast */}
      {toast && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary-container px-4 py-2.5 font-body text-[13px] font-medium text-on-primary-container">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {toast}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss message"
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Band 1: 4 Actionable KPI Tiles (2×2 Mobile Bento, 4-col Desktop) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <button
          type="button"
          onClick={() => setQueueTab("all")}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            queueTab === "all"
              ? "border-primary/50 ring-1 ring-primary/15"
              : "border-outline-variant/90 hover:border-primary/35"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Total Orders
            </span>
            <ReceiptText className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {metrics.total}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            All recorded checkouts
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setQueueTab(
              queueTab === "needs_fulfillment" ? "all" : "needs_fulfillment"
            )
          }
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            queueTab === "needs_fulfillment"
              ? "border-amber-500 ring-1 ring-amber-400/30"
              : "border-outline-variant/90 hover:border-amber-400"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Needs Fulfillment
            </span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-amber-700 sm:text-[30px]">
            {metrics.needsFulfillment}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Pending, PDI, or ready to pack
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setQueueTab(queueTab === "shipped" ? "all" : "shipped")
          }
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            queueTab === "shipped"
              ? "border-primary/50 ring-1 ring-primary/15"
              : "border-outline-variant/90 hover:border-primary/35"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Shipped &amp; Delivered
            </span>
            <PackageCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {metrics.shippedOrDelivered}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Dispatched or completed
          </p>
        </button>

        <div className="flex flex-col justify-between rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Paid Revenue
            </span>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {formatMoney(metrics.paidRevenueCents)}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Server-verified paid orders
          </p>
        </div>
      </div>

      {/* Band 2: Queue Tabs + Search & Payment Filter */}
      <div ref={listTopRef} className="flex flex-col gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              ["all", "All Orders"],
              ["needs_fulfillment", "Needs Fulfillment"],
              ["shipped", "Shipped"],
              ["delivered", "Delivered"],
              ["cancelled", "Cancelled"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setQueueTab(key)}
              className={`shrink-0 rounded-lg px-3.5 py-2 font-body text-[13px] font-semibold transition-colors ${
                queueTab === key
                  ? "bg-primary text-white shadow-xs"
                  : "border border-outline-variant/90 bg-surface text-on-surface-variant hover:border-primary/35 hover:text-on-surface"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-xl border border-outline-variant/90 bg-surface p-3.5 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:flex-row sm:items-center">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search order #, customer name, email, or tracking #..."
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-[13.5px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </div>

          <select
            aria-label="Filter by payment status"
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-[13px] font-medium text-on-surface"
          >
            <option value="all">All Payments</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending Payment</option>
            <option value="unpaid">Unpaid</option>
            <option value="refunded">Refunded</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      {/* Band 3: Orders List (Mobile Cards + Desktop Table) */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-outline-variant/90 bg-surface px-6 py-16 text-center">
          <ReceiptText className="h-9 w-9 text-on-surface-variant/35" />
          <p className="mt-3 font-headline text-[16px] font-semibold text-on-surface">
            {orders.length === 0
              ? "No orders placed yet"
              : "No orders match your filters"}
          </p>
          <p className="mt-1 max-w-sm font-body text-[13px] text-on-surface-variant">
            {orders.length === 0
              ? "Completed checkouts will appear here automatically with line items, shipping addresses, and tracking tools."
              : "Try clearing your search or switching queue filters."}
          </p>
          {(query || queueTab !== "all" || paymentFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setQueueTab("all");
                setPaymentFilter("all");
              }}
              className="mt-4 rounded-lg border border-outline-variant px-3.5 py-2 font-body text-[12.5px] font-semibold text-primary hover:bg-surface-container"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile Order Cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {paginatedItems.map((order) => {
              const unitCount = order.items.reduce((s, i) => s + i.quantity, 0);
              return (
                <div
                  key={order.id}
                  className="flex flex-col gap-3 rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[13px] font-bold text-primary">
                        #{order.orderNumber}
                      </span>
                      <p className="mt-0.5 font-body text-[14px] font-semibold text-on-surface">
                        {order.customerName}
                      </p>
                      <p className="font-body text-[12px] text-on-surface-variant">
                        {new Date(order.createdAt).toLocaleDateString()} ·{" "}
                        {unitCount} {unitCount === 1 ? "unit" : "units"}
                      </p>
                    </div>
                    <span className="font-mono text-[15px] font-bold tabular-nums text-on-surface">
                      {formatMoney(order.totalCents)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-md px-2 py-0.5 font-body text-[11px] font-semibold capitalize ${paymentBadgeClass(
                        order.paymentStatus
                      )}`}
                    >
                      {order.paymentStatus.replace(/_/g, " ")}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 font-body text-[11px] font-semibold capitalize ${fulfillmentBadgeClass(
                        order.fulfillmentStatus
                      )}`}
                    >
                      {order.fulfillmentStatus.replace(/_/g, " ")}
                    </span>
                    {order.shipment?.trackingNumber && (
                      <span className="rounded-md bg-surface-container px-2 py-0.5 font-mono text-[10.5px] text-on-surface-variant">
                        {order.shipment.carrier || "Track"}:{" "}
                        {order.shipment.trackingNumber}
                      </span>
                    )}
                  </div>

                  <div className="flex justify-end border-t border-outline-variant/70 pt-3">
                    <button
                      type="button"
                      onClick={() => openOrder(order)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 font-body text-[12.5px] font-semibold text-white"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      Manage &amp; Fulfill
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Crisp Orders Table */}
          <div className="hidden overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left font-body text-[13.5px]">
                <thead className="border-b border-outline-variant/80 bg-surface-container-low/70 text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  <tr>
                    <th className="px-4 py-3">Order &amp; Date</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Items &amp; Tracking</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Fulfillment</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/70">
                  {paginatedItems.map((order) => {
                    const unitCount = order.items.reduce(
                      (s, i) => s + i.quantity,
                      0
                    );
                    return (
                      <tr
                        key={order.id}
                        className="transition-colors hover:bg-surface-container-low/60"
                      >
                        <td className="px-4 py-3">
                          <div className="font-mono text-[13px] font-bold text-primary">
                            #{order.orderNumber}
                          </div>
                          <div className="font-mono text-[11px] text-on-surface-variant">
                            {new Date(order.createdAt).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-on-surface">
                            {order.customerName}
                          </div>
                          <div className="text-[12px] text-on-surface-variant">
                            {order.customerEmail}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-mono text-[12px] text-on-surface">
                            {unitCount} {unitCount === 1 ? "unit" : "units"}
                          </div>
                          {order.shipment?.trackingNumber ? (
                            <div className="font-mono text-[11px] text-primary">
                              {order.shipment.carrier || "Carrier"} ·{" "}
                              {order.shipment.trackingNumber}
                            </div>
                          ) : (
                            <div className="text-[11px] text-on-surface-variant">
                              No tracking yet
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-md px-2 py-0.5 font-body text-[11.5px] font-semibold capitalize ${paymentBadgeClass(
                              order.paymentStatus
                            )}`}
                          >
                            {order.paymentStatus.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-md px-2 py-0.5 font-body text-[11.5px] font-semibold capitalize ${fulfillmentBadgeClass(
                              order.fulfillmentStatus
                            )}`}
                          >
                            {order.fulfillmentStatus.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-on-surface">
                          {formatMoney(order.totalCents)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openOrder(order)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12.5px] font-semibold text-on-surface hover:border-primary hover:text-primary"
                          >
                            <Truck className="h-3.5 w-3.5" />
                            Manage
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-outline-variant/90 bg-surface px-4 py-3 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
            <PaginationBar
              page={page}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[25, 50, 100]}
              itemLabel="orders"
              scrollTargetRef={listTopRef}
              alwaysShow
            />
          </div>
        </>
      )}

      {/* Slide-Over Order Fulfillment & Tracking Drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-charcoal/65 backdrop-blur-xs"
          onClick={() => setSelected(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-xl flex-col bg-surface shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-outline-variant/80 px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[13px] font-bold text-primary">
                    #{selected.orderNumber}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 font-body text-[11px] font-semibold capitalize ${paymentBadgeClass(
                      selected.paymentStatus
                    )}`}
                  >
                    Payment: {selected.paymentStatus.replace(/_/g, " ")}
                  </span>
                </div>
                <h2 className="mt-1 font-headline text-[18px] font-bold text-on-surface">
                  {selected.customerName}
                </h2>
                <p className="font-body text-[12px] text-on-surface-variant">
                  Placed {new Date(selected.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close order drawer"
                className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {error && (
                <div className="rounded-lg border border-error/30 bg-error-container px-4 py-3 font-body text-[12.5px] text-on-error-container">
                  {error}
                </div>
              )}

              {/* Quick Contact + Shipping Address */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-outline-variant/80 bg-surface-container-low/60 p-3.5">
                  <span className="font-body text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                    Customer Contact
                  </span>
                  <p className="mt-1.5 truncate font-body text-[13px] font-semibold text-on-surface">
                    {selected.customerEmail}
                  </p>
                  {selected.customerPhone && (
                    <p className="font-mono text-[12px] text-on-surface-variant">
                      {selected.customerPhone}
                    </p>
                  )}
                  <div className="mt-2.5 flex gap-1.5">
                    <a
                      href={`mailto:${selected.customerEmail}?subject=${encodeURIComponent(
                        `TurfCraft Order #${selected.orderNumber}`
                      )}`}
                      className="inline-flex items-center gap-1 rounded-md border border-outline-variant bg-surface px-2.5 py-1 font-body text-[11.5px] font-semibold text-on-surface hover:border-primary hover:text-primary"
                    >
                      <Mail className="h-3 w-3 text-primary" />
                      Email
                    </a>
                    {selected.customerPhone && (
                      <a
                        href={`tel:${selected.customerPhone}`}
                        className="inline-flex items-center gap-1 rounded-md border border-outline-variant bg-surface px-2.5 py-1 font-body text-[11.5px] font-semibold text-on-surface hover:border-primary hover:text-primary"
                      >
                        <Phone className="h-3 w-3 text-primary" />
                        Call
                      </a>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-outline-variant/80 bg-surface-container-low/60 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 font-body text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                      <MapPin className="h-3 w-3" />
                      Ship To
                    </span>
                    {selectedAddrLines.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(
                            selectedAddrLines.join("\n")
                          );
                          setCopiedAddr(true);
                          setTimeout(() => setCopiedAddr(false), 1800);
                        }}
                        className="inline-flex items-center gap-1 font-body text-[11px] font-semibold text-primary hover:underline"
                      >
                        {copiedAddr ? (
                          <>
                            <Check className="h-3 w-3" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  {selectedAddrLines.length > 0 ? (
                    <p className="mt-1.5 whitespace-pre-line font-body text-[12.5px] leading-snug text-on-surface">
                      {selectedAddrLines.join("\n")}
                    </p>
                  ) : (
                    <p className="mt-1.5 font-body text-[12.5px] text-on-surface-variant">
                      No shipping address on file (Local pickup or digital order).
                    </p>
                  )}
                </div>
              </div>

              {/* Line Items & Cost Breakdown */}
              <div>
                <h3 className="font-headline text-[14.5px] font-semibold text-on-surface">
                  Order Items ({selected.items.length})
                </h3>
                <div className="mt-2 divide-y divide-outline-variant/70 overflow-hidden rounded-xl border border-outline-variant/80">
                  {selected.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 bg-surface px-3.5 py-2.5 text-[13px]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-on-surface">
                          {item.productTitle}
                        </p>
                        <p className="font-mono text-[11px] text-on-surface-variant">
                          {item.sku} · Qty {item.quantity} ×{" "}
                          {formatMoney(item.unitPriceCents)}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono font-semibold tabular-nums text-on-surface">
                        {formatMoney(item.lineTotalCents)}
                      </span>
                    </div>
                  ))}
                  <div className="space-y-1 bg-surface-container-low/70 px-3.5 py-3 font-body text-[12.5px]">
                    <div className="flex justify-between text-on-surface-variant">
                      <span>Subtotal</span>
                      <span className="font-mono tabular-nums">
                        {formatMoney(selected.subtotalCents)}
                      </span>
                    </div>
                    {selected.discountCents > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Discount</span>
                        <span className="font-mono tabular-nums">
                          -{formatMoney(selected.discountCents)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-on-surface-variant">
                      <span>Shipping / Freight</span>
                      <span className="font-mono tabular-nums">
                        {formatMoney(selected.shippingCents)}
                      </span>
                    </div>
                    <div className="flex justify-between text-on-surface-variant">
                      <span>Tax</span>
                      <span className="font-mono tabular-nums">
                        {formatMoney(selected.taxCents)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-outline-variant/70 pt-2 font-headline text-[14.5px] font-bold text-on-surface">
                      <span>Order Total</span>
                      <span className="font-mono tabular-nums">
                        {formatMoney(selected.totalCents)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Fulfillment & Tracking Controls */}
              <div className="space-y-4 border-t border-outline-variant/80 pt-4">
                <h3 className="font-headline text-[14.5px] font-semibold text-on-surface">
                  Fulfillment &amp; Shipment Tracking
                </h3>

                <div>
                  <label className="mb-1 block font-body text-[12px] font-semibold text-on-surface">
                    Fulfillment Status
                  </label>
                  <select
                    value={fulfillmentStatus}
                    onChange={(e) =>
                      setFulfillmentStatus(
                        e.target.value as OrderFulfillmentStatus
                      )
                    }
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2.5 font-body text-[13.5px]"
                  >
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="pdi_pending">PDI Shop Inspection</option>
                    <option value="ready_to_pack">Ready to Pack</option>
                    <option value="shipped">Shipped (Sends Tracking Email)</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-body text-[12px] font-semibold text-on-surface">
                    Carrier
                  </label>
                  <input
                    type="text"
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    placeholder="UPS Ground / Estes LTL"
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-body text-[13.5px]"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {CARRIER_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setCarrier(preset);
                          setIsLtlFreight(preset.includes("LTL"));
                        }}
                        className={`rounded-md border px-2 py-0.5 font-body text-[11px] font-medium transition-colors ${
                          carrier === preset
                            ? "border-primary bg-primary text-white"
                            : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-primary hover:text-primary"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-body text-[12px] font-semibold text-on-surface">
                      Tracking Number
                    </label>
                    <input
                      type="text"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      placeholder="1Z999AA10123456784"
                      className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-body text-[12px] font-semibold text-on-surface">
                      LTL BOL # (Mowers / Engines)
                    </label>
                    <input
                      type="text"
                      value={bolNumber}
                      onChange={(e) => setBolNumber(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13px]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block font-body text-[12px] font-semibold text-on-surface">
                      Tracking Link URL (optional)
                    </label>
                    <input
                      type="url"
                      value={trackingUrl}
                      onChange={(e) => setTrackingUrl(e.target.value)}
                      placeholder="https://www.ups.com/track?..."
                      className="w-full rounded-lg border border-outline-variant px-3 py-2 font-body text-[13px]"
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 font-body text-[13px] text-on-surface">
                  <input
                    type="checkbox"
                    checked={isLtlFreight}
                    onChange={(e) => setIsLtlFreight(e.target.checked)}
                    className="rounded border-outline text-primary"
                  />
                  LTL Pallet Freight Shipment (Liftgate / Delivery Appointment)
                </label>

                <div>
                  <label className="mb-1 block font-body text-[12px] font-semibold text-on-surface">
                    Internal Notes
                  </label>
                  <textarea
                    rows={2}
                    value={internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    placeholder="Shop prep notes, liftgate call-ahead details..."
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-body text-[13px]"
                  />
                </div>
              </div>
            </div>

            {/* Sticky Drawer Footer */}
            <div className="flex items-center justify-end gap-2 border-t border-outline-variant/80 bg-surface px-5 py-3.5">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-outline-variant px-4 py-2 font-body text-[13px] font-semibold text-on-surface hover:bg-surface-container"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2 font-body text-[13px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] hover:bg-secondary active:scale-[0.97] disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Fulfillment
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
