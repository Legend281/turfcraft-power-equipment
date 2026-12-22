"use client";

import { useState, useMemo, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, Truck, Loader2, X, CheckCircle2 } from "lucide-react";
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

export function OrdersManagerClient({
  initialOrders,
  initialQuery = "",
}: OrdersManagerClientProps) {
  const router = useRouter();
  const [orders, setOrders] = useState(initialOrders);
  const [query, setQuery] = useState(initialQuery);
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [fulfillmentFilter, setFulfillmentFilter] = useState("all");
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
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const openOrder = (order: AdminOrderView) => {
    setSelected(order);
    setFulfillmentStatus(order.fulfillmentStatus);
    setInternalNotes(order.internalNotes ?? "");
    setCarrier(order.shipment?.carrier ?? "");
    setTrackingNumber(order.shipment?.trackingNumber ?? "");
    setTrackingUrl(order.shipment?.trackingUrl ?? "");
    setBolNumber(order.shipment?.bolNumber ?? "");
    setIsLtlFreight(order.shipment?.isLtlFreight ?? false);
    setNotice(null);
    setError(null);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (paymentFilter !== "all" && o.paymentStatus !== paymentFilter)
        return false;
      if (
        fulfillmentFilter !== "all" &&
        o.fulfillmentStatus !== fulfillmentFilter
      )
        return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q)
      );
    });
  }, [orders, query, paymentFilter, fulfillmentFilter]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError(null);
    setNotice(null);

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

      setOrders((prev) =>
        prev.map((o) =>
          o.id === selected.id
            ? {
                ...o,
                fulfillmentStatus,
                internalNotes: internalNotes.trim() || null,
                shipment: {
                  carrier: carrier.trim() || null,
                  serviceLevel: o.shipment?.serviceLevel ?? null,
                  trackingNumber: trackingNumber.trim() || null,
                  trackingUrl: trackingUrl.trim() || null,
                  bolNumber: bolNumber.trim() || null,
                  isLtlFreight,
                  notes: o.shipment?.notes ?? null,
                },
              }
            : o
        )
      );
      setNotice("Order fulfillment & tracking saved.");
      router.refresh();
    } catch {
      setError("Network error while updating order.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <span className="font-label text-label-sm uppercase tracking-wider text-primary">
          Sales &amp; Fulfillment Operations
        </span>
        <h1 className="mt-0.5 font-headline text-headline-lg text-on-surface">
          Orders Management ({filtered.length})
        </h1>
        <p className="mt-1 font-body text-body-sm text-on-surface-variant">
          Payment status (server-verified) is tracked independently from
          warehouse fulfillment and freight dispatch.
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded border border-outline-variant bg-surface p-4 md:grid-cols-12">
        <div className="relative md:col-span-6">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order #, customer name, or email..."
            className="w-full rounded border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-body-md"
          />
        </div>
        <select
          aria-label="Filter by payment status"
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="rounded border border-outline-variant px-3 py-2 font-body text-body-sm md:col-span-3"
        >
          <option value="all">All Payment Statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="unpaid">Unpaid</option>
          <option value="refunded">Refunded</option>
          <option value="failed">Failed</option>
        </select>
        <select
          aria-label="Filter by fulfillment status"
          value={fulfillmentFilter}
          onChange={(e) => setFulfillmentFilter(e.target.value)}
          className="rounded border border-outline-variant px-3 py-2 font-body text-body-sm md:col-span-3"
        >
          <option value="all">All Fulfillment Statuses</option>
          <option value="pending">Pending</option>
          <option value="processing">Processing</option>
          <option value="pdi_pending">PDI Inspection</option>
          <option value="ready_to_pack">Ready to Pack</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded border border-outline-variant bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body text-body-sm">
            <thead className="border-b border-outline-variant bg-surface-container-low font-label text-[11px] uppercase text-on-surface-variant">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Fulfillment</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-on-surface-variant"
                  >
                    No orders found. Completed checkouts will appear here
                    automatically.
                  </td>
                </tr>
              ) : (
                filtered.map((order) => (
                  <tr key={order.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3">
                      <div className="font-mono text-mono-sm font-semibold text-primary">
                        {order.orderNumber}
                      </div>
                      <div className="text-[11px] text-on-surface-variant">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-title text-title-sm text-on-surface">
                        {order.customerName}
                      </div>
                      <div className="text-on-surface-variant">
                        {order.customerEmail}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-mono-sm">
                      {order.items.reduce((s, i) => s + i.quantity, 0)} units
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 font-label text-[11px] uppercase ${
                          order.paymentStatus === "paid"
                            ? "bg-primary-container text-on-primary-container"
                            : order.paymentStatus === "failed"
                              ? "bg-error-container text-error"
                              : "bg-surface-container text-on-surface-variant"
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-accent-container px-2 py-0.5 font-label text-[11px] uppercase text-on-accent-container">
                        {order.fulfillmentStatus.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-mono-sm tabular-nums text-on-surface">
                      {formatMoney(order.totalCents)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openOrder(order)}
                        className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface px-3 py-1.5 font-label text-label-sm hover:border-primary hover:text-primary"
                      >
                        <Truck className="h-3.5 w-3.5" />
                        Fulfill
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail & Shipment Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-charcoal/70 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-surface p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-outline-variant pb-4">
              <div>
                <span className="font-mono text-mono-sm text-primary">
                  {selected.orderNumber}
                </span>
                <h2 className="font-headline text-headline-md text-on-surface">
                  {selected.customerName}
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {selected.customerEmail}
                  {selected.customerPhone ? ` · ${selected.customerPhone}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded border border-outline-variant p-1.5 hover:bg-surface-container"
                aria-label="Close order drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded bg-error-container px-3 py-2 font-body text-body-sm text-on-error-container">
                {error}
              </div>
            )}
            {notice && (
              <div className="mt-4 flex items-center gap-2 rounded bg-primary-container px-3 py-2 font-body text-body-sm text-on-primary-container">
                <CheckCircle2 className="h-4 w-4" />
                {notice}
              </div>
            )}

            {/* Purchased Items */}
            <div className="mt-5">
              <h3 className="font-label text-label-sm uppercase text-on-surface-variant">
                Purchased Line Items
              </h3>
              <div className="mt-2 divide-y divide-outline-variant rounded border border-outline-variant">
                {selected.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 p-3 font-body text-body-sm"
                  >
                    <div>
                      <p className="font-title text-title-sm text-on-surface">
                        {item.productTitle}
                      </p>
                      <p className="font-mono text-[11px] text-on-surface-variant">
                        SKU: {item.sku} · Qty {item.quantity} ×{" "}
                        {formatMoney(item.unitPriceCents)}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-on-surface">
                      {formatMoney(item.lineTotalCents)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between bg-surface-container-low p-3 font-title text-title-sm">
                  <span>Order Total</span>
                  <span className="font-mono tabular-nums">
                    {formatMoney(selected.totalCents)}
                  </span>
                </div>
              </div>
            </div>

            {/* Fulfillment & Shipment Form */}
            <form onSubmit={handleSave} className="mt-6 flex flex-col gap-4">
              <div>
                <label className="mb-1 block font-label text-label-sm">
                  Fulfillment Status (Payment: {selected.paymentStatus})
                </label>
                <select
                  value={fulfillmentStatus}
                  onChange={(e) =>
                    setFulfillmentStatus(
                      e.target.value as OrderFulfillmentStatus
                    )
                  }
                  className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
                >
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="pdi_pending">PDI Shop Inspection</option>
                  <option value="ready_to_pack">Ready to Pack</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-label text-label-sm">
                    Carrier
                  </label>
                  <input
                    type="text"
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    placeholder="UPS Ground / Estes LTL"
                    className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-label text-label-sm">
                    Tracking #
                  </label>
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="1Z999AA10123456784"
                    className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-label text-label-sm">
                    Tracking URL
                  </label>
                  <input
                    type="url"
                    value={trackingUrl}
                    onChange={(e) => setTrackingUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-label text-label-sm">
                    LTL BOL # (Mowers/Engines)
                  </label>
                  <input
                    type="text"
                    value={bolNumber}
                    onChange={(e) => setBolNumber(e.target.value)}
                    placeholder="BOL-48219"
                    className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 font-body text-body-sm">
                <input
                  type="checkbox"
                  checked={isLtlFreight}
                  onChange={(e) => setIsLtlFreight(e.target.checked)}
                  className="rounded border-outline text-primary"
                />
                LTL Pallet Freight Shipment (Liftgate / Appointment)
              </label>

              <div>
                <label className="mb-1 block font-label text-label-sm">
                  Internal Staff Notes
                </label>
                <textarea
                  rows={3}
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded bg-primary px-4 py-2.5 font-label text-label-md text-on-primary hover:bg-secondary disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Fulfillment &amp; Tracking
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
