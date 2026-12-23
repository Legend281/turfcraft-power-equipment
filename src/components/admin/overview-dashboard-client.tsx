"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Inbox,
  Package,
  Plus,
  ReceiptText,
  Sparkles,
  TrendingUp,
  Upload,
  Wrench,
} from "lucide-react";
import { formatMoney } from "@/lib/utils";

export interface OverviewDepartmentMetric {
  key: "new-mowers" | "used-mowers" | "new-parts" | "used-parts" | "junkyard";
  label: string;
  subtitle: string;
  count: number;
  unitLabel: string;
  stockUnits: number;
  adminHref: string;
  storefrontHref: string;
}

export interface OverviewOrderItem {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  totalCents: number;
  paymentStatus: string;
  fulfillmentStatus: string;
  createdAt: string;
}

export interface OverviewLowStockItem {
  productId: string;
  name: string;
  sku: string;
  warehouseBin: string | null;
  quantityOnHand: number;
  reorderPoint: number;
}

export interface OverviewServiceItem {
  id: string;
  kind: "pull" | "inquiry";
  reference: string;
  customerName: string;
  summary: string;
  status: string;
  createdAt: string;
}

interface OverviewDashboardClientProps {
  adminFirstName: string;
  storeName: string;
  activeBrandsCount: number;
  publishedProductsCount: number;
  totalProductsCount: number;
  totalUnitsInStock: number;
  customersCount: number;
  departments: OverviewDepartmentMetric[];
  orders: OverviewOrderItem[];
  lowStockItems: OverviewLowStockItem[];
  serviceDeskItems: OverviewServiceItem[];
}

export function OverviewDashboardClient({
  adminFirstName,
  storeName,
  activeBrandsCount,
  publishedProductsCount,
  totalProductsCount,
  totalUnitsInStock,
  customersCount,
  departments,
  orders,
  lowStockItems,
  serviceDeskItems,
}: OverviewDashboardClientProps) {
  const [periodDays, setPeriodDays] = useState<7 | 30 | 90>(30);
  const [orderTab, setOrderTab] = useState<"all" | "pending" | "paid">("all");
  const [actionTab, setActionTab] = useState<"stock" | "desk">(
    serviceDeskItems.length > 0 ? "desk" : "stock"
  );

  // Filter orders by selected timeframe (7D / 30D / 90D)
  const periodOrders = useMemo(() => {
    const cutoff = Date.now() - periodDays * 24 * 60 * 60 * 1000;
    return orders.filter((o) => new Date(o.createdAt).getTime() >= cutoff);
  }, [orders, periodDays]);

  const paidPeriodOrders = useMemo(
    () => periodOrders.filter((o) => o.paymentStatus === "paid"),
    [periodOrders]
  );

  const periodRevenueCents = useMemo(
    () => paidPeriodOrders.reduce((sum, o) => sum + o.totalCents, 0),
    [paidPeriodOrders]
  );

  const awaitingDispatchCount = useMemo(
    () =>
      orders.filter((o) =>
        ["pending", "processing", "pdi_pending", "ready_to_pack"].includes(
          o.fulfillmentStatus
        )
      ).length,
    [orders]
  );

  // Build real 6-bucket revenue/order chart bars from live orders (no fake bars!)
  const chartBuckets = useMemo(() => {
    const bucketCount = 6;
    const now = Date.now();
    const spanMs = periodDays * 24 * 60 * 60 * 1000;
    const bucketMs = spanMs / bucketCount;

    const buckets = Array.from({ length: bucketCount }, (_, idx) => {
      const start = now - spanMs + idx * bucketMs;
      const end = start + bucketMs;
      const endDate = new Date(end);
      const label = endDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      const matched = paidPeriodOrders.filter((o) => {
        const ts = new Date(o.createdAt).getTime();
        return ts >= start && ts <= end;
      });
      return {
        label,
        revenueCents: matched.reduce((s, o) => s + o.totalCents, 0),
        orderCount: matched.length,
      };
    });

    const maxRev = Math.max(1, ...buckets.map((b) => b.revenueCents));
    return buckets.map((b) => ({
      ...b,
      heightPct:
        b.revenueCents === 0
          ? 6
          : Math.max(16, Math.round((b.revenueCents / maxRev) * 100)),
    }));
  }, [paidPeriodOrders, periodDays]);

  const filteredOrders = useMemo(() => {
    return orders
      .filter((o) => {
        if (orderTab === "paid") return o.paymentStatus === "paid";
        if (orderTab === "pending") {
          return ["pending", "processing", "pdi_pending", "ready_to_pack"].includes(
            o.fulfillmentStatus
          );
        }
        return true;
      })
      .slice(0, 7);
  }, [orders, orderTab]);

  return (
    <div className="flex flex-col gap-6">
      {/* BAND 1: Clean Command Header + Unified Elevated KPI Strip */}
      <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-headline text-[22px] font-bold tracking-[-0.02em] text-on-surface sm:text-[26px]">
            Welcome back, {adminFirstName}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-body text-[13px] text-on-surface-variant">
            <span className="inline-flex items-center gap-1.5 font-medium text-primary">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {storeName} Live
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {publishedProductsCount} live listings · {activeBrandsCount}{" "}
              brands
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Period Switcher */}
          <div
            role="group"
            aria-label="Metrics timeframe"
            className="inline-flex items-center rounded-lg border border-outline-variant bg-surface p-0.5 shadow-xs"
          >
            {([7, 30, 90] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setPeriodDays(days)}
                className={`rounded-md px-3 py-1.5 font-body text-[12px] font-semibold transition-colors sm:text-[12.5px] ${
                  periodDays === days
                    ? "bg-primary text-white"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {days}D
              </button>
            ))}
          </div>

          <Link
            href="/admin/products/import"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3.5 py-2 font-body text-[12.5px] font-semibold text-on-surface shadow-xs transition-[transform,background-color] duration-150 hover:bg-surface-container active:scale-[0.97] sm:flex-none sm:text-[13px]"
          >
            <Upload className="h-3.5 w-3.5 text-on-surface-variant" />
            <span>CSV Import</span>
          </Link>

          <Link
            href="/admin/products/new"
            className="hidden items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-body text-[13px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.97] sm:inline-flex"
          >
            <Plus className="h-4 w-4" />
            <span>Add Product</span>
          </Link>
        </div>
      </div>

      {/* Unified 4-Metric KPI Rail — 2x2 Bento on Mobile, 4-Column Hairline Rail on Desktop */}
      <section
        aria-label="Core Store Metrics"
        className="grid grid-cols-2 overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04),0_8px_24px_rgba(16,24,20,0.03)] xl:grid-cols-4"
      >
        <Link
          href="/admin/payments"
          className="group flex flex-col justify-between gap-1.5 border-b border-r border-outline-variant/80 p-4 transition-colors hover:bg-surface-container-low/70 sm:gap-2 sm:p-5 xl:border-b-0"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="font-body text-[11.5px] font-medium text-on-surface-variant sm:text-[12.5px]">
              Paid Revenue ({periodDays}D)
            </span>
            <TrendingUp className="h-3.5 w-3.5 shrink-0 text-primary/70 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:h-4 sm:w-4" />
          </div>
          <div className="font-headline text-[21px] font-bold leading-none tracking-[-0.02em] tabular-nums text-on-surface sm:text-[28px]">
            {formatMoney(periodRevenueCents)}
          </div>
          <span className="font-body text-[11.5px] text-on-surface-variant sm:text-[12px]">
            {paidPeriodOrders.length} verified{" "}
            {paidPeriodOrders.length === 1 ? "payment" : "payments"}
          </span>
        </Link>

        <Link
          href="/admin/orders"
          className="group flex flex-col justify-between gap-1.5 border-b border-outline-variant/80 p-4 transition-colors hover:bg-surface-container-low/70 sm:gap-2 sm:p-5 xl:border-b-0 xl:border-r"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="font-body text-[11.5px] font-medium text-on-surface-variant sm:text-[12.5px]">
              Orders to Fulfill
            </span>
            <ReceiptText className="h-3.5 w-3.5 shrink-0 text-primary/70 sm:h-4 sm:w-4" />
          </div>
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-headline text-[21px] font-bold leading-none tracking-[-0.02em] tabular-nums text-on-surface sm:text-[28px]">
              {awaitingDispatchCount}
            </span>
            {awaitingDispatchCount > 0 && (
              <span className="rounded-full bg-accent-container px-2 py-0.5 font-mono text-[10.5px] font-semibold text-on-accent-container">
                Active
              </span>
            )}
          </div>
          <span className="font-body text-[11.5px] text-on-surface-variant sm:text-[12px]">
            {orders.length} total · {customersCount} accounts
          </span>
        </Link>

        <Link
          href="/admin/inventory"
          className="group flex flex-col justify-between gap-1.5 border-r border-outline-variant/80 p-4 transition-colors hover:bg-surface-container-low/70 sm:gap-2 sm:p-5"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="font-body text-[11.5px] font-medium text-on-surface-variant sm:text-[12.5px]">
              Products in Inventory
            </span>
            <Package className="h-3.5 w-3.5 shrink-0 text-primary/70 sm:h-4 sm:w-4" />
          </div>
          <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-2">
            <span className="font-headline text-[21px] font-bold leading-none tracking-[-0.02em] tabular-nums text-on-surface sm:text-[28px]">
              {totalProductsCount}
            </span>
            <span className="font-mono text-[11px] text-on-surface-variant tabular-nums sm:text-[12px]">
              ({totalUnitsInStock} units)
            </span>
          </div>
          <span className="font-body text-[11.5px] text-on-surface-variant sm:text-[12px]">
            {publishedProductsCount} live ·{" "}
            <span
              className={
                lowStockItems.length > 0
                  ? "font-semibold text-warning"
                  : "text-success"
              }
            >
              {lowStockItems.length} low stock
            </span>
          </span>
        </Link>

        <Link
          href="/admin/inquiries"
          className="group flex flex-col justify-between gap-1.5 p-4 transition-colors hover:bg-surface-container-low/70 sm:gap-2 sm:p-5"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="font-body text-[11.5px] font-medium text-on-surface-variant sm:text-[12.5px]">
              Counter &amp; Pull Desk
            </span>
            <Inbox className="h-3.5 w-3.5 shrink-0 text-primary/70 sm:h-4 sm:w-4" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-headline text-[21px] font-bold leading-none tracking-[-0.02em] tabular-nums text-on-surface sm:text-[28px]">
              {serviceDeskItems.length}
            </span>
            <span className="font-body text-[11.5px] text-on-surface-variant sm:text-[12px]">
              open
            </span>
          </div>
          <span className="font-body text-[11.5px] text-on-surface-variant sm:text-[12px]">
            Pulls &amp; counter messages
          </span>
        </Link>
      </section>

      {/* BAND 2: Storefront 5-Department Alignment Strip + Sales Telemetry */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Exact Mirror of Your 5 Public Storefront Departments */}
        <div className="flex flex-col gap-4 rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)] xl:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                Storefront Departments
              </h2>
              <p className="font-body text-[12.5px] text-on-surface-variant">
                Synced 1:1 with your public navigation bar
              </p>
            </div>
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1 font-body text-[12.5px] font-semibold text-primary hover:underline"
            >
              Manage All
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
            {departments.map((dept, index) => (
              <div
                key={dept.key}
                className={`group flex flex-col justify-between gap-2.5 rounded-lg border border-outline-variant/80 bg-surface-container-low/60 p-3 transition-colors hover:border-primary/40 hover:bg-surface sm:gap-3 sm:p-3.5 ${
                  index === departments.length - 1
                    ? "col-span-2 lg:col-span-1"
                    : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      href={dept.adminHref}
                      className="font-body text-[13.5px] font-semibold text-on-surface group-hover:text-primary"
                    >
                      {dept.label}
                    </Link>
                    <p className="font-body text-[11.5px] text-on-surface-variant">
                      {dept.subtitle}
                    </p>
                  </div>
                  <Link
                    href={dept.storefrontHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Open ${dept.label} on live storefront`}
                    className="rounded p-1 text-on-surface-variant/60 transition-colors hover:bg-surface-container hover:text-primary"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="flex items-baseline justify-between border-t border-outline-variant/60 pt-2.5">
                  <span className="font-headline text-[22px] font-bold leading-none tabular-nums text-on-surface">
                    {dept.count}
                  </span>
                  <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                    {dept.unitLabel}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Revenue Trend Chart (or Clean Launch Readiness Card if 0 orders yet) */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)] xl:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                Revenue Pulse ({periodDays}D)
              </h2>
              <p className="font-body text-[12.5px] text-on-surface-variant">
                Verified paid sales over time
              </p>
            </div>
            <span className="font-mono text-[13px] font-semibold tabular-nums text-primary">
              {formatMoney(periodRevenueCents)}
            </span>
          </div>

          {paidPeriodOrders.length === 0 ? (
            <div className="flex flex-1 flex-col justify-between gap-4 rounded-lg border border-dashed border-outline-variant bg-surface-container-low/70 p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-container text-primary">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-body text-[13.5px] font-semibold text-on-surface">
                    Storefront Ready for Orders
                  </p>
                  <p className="mt-0.5 font-body text-[12.5px] leading-relaxed text-on-surface-variant">
                    As verified orders come in, live revenue bars plot here
                    automatically. Complete these quick checks to launch:
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 text-[12.5px]">
                <Link
                  href="/admin/settings"
                  className="flex items-center justify-between rounded-md border border-outline-variant bg-surface px-3 py-2 font-medium text-on-surface hover:border-primary"
                >
                  <span>1. Confirm real store phone, address &amp; hours</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-primary" />
                </Link>
                <Link
                  href="/admin/products/new"
                  className="flex items-center justify-between rounded-md border border-outline-variant bg-surface px-3 py-2 font-medium text-on-surface hover:border-primary"
                >
                  <span>2. Upload real mower &amp; OEM part inventory</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-primary" />
                </Link>
                <Link
                  href="/admin/payments"
                  className="flex items-center justify-between rounded-md border border-outline-variant bg-surface px-3 py-2 font-medium text-on-surface hover:border-primary"
                >
                  <span>3. Configure live payment provider rules</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-primary" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-end pt-2">
              <div className="grid h-44 grid-cols-6 items-end gap-3 border-b border-outline-variant/80 pb-2.5">
                {chartBuckets.map((bucket) => (
                  <div
                    key={bucket.label}
                    className="group flex h-full flex-col items-center justify-end gap-2"
                    title={`${bucket.label}: ${formatMoney(bucket.revenueCents)} (${bucket.orderCount} orders)`}
                  >
                    <div className="flex h-36 w-full items-end justify-center">
                      <div
                        className={`w-full max-w-[34px] rounded-t-md transition-all duration-200 ${
                          bucket.revenueCents > 0
                            ? "bg-primary group-hover:bg-secondary"
                            : "bg-surface-container-high"
                        }`}
                        style={{ height: `${bucket.heightPct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10.5px] text-on-surface-variant">
                      {bucket.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* BAND 3: Primary Action Workbench (Orders Queue + Action Required Tabs) */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Recent Orders Queue */}
        <div className="flex flex-col gap-4 rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)] xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-headline text-[16px] font-semibold text-on-surface">
              Recent Orders
            </h2>

            <div className="flex items-center gap-3">
              <div className="inline-flex rounded-lg border border-outline-variant bg-surface-container-low p-0.5">
                {(
                  [
                    ["all", "All"],
                    ["pending", "To Ship"],
                    ["paid", "Paid"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setOrderTab(key)}
                    className={`rounded-md px-2.5 py-1 font-body text-[12px] font-medium transition-colors ${
                      orderTab === key
                        ? "bg-surface text-on-surface shadow-xs"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <Link
                href="/admin/orders"
                className="inline-flex items-center gap-1 font-body text-[12.5px] font-semibold text-primary hover:underline"
              >
                View All
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-outline-variant bg-surface-container-low/60 px-6 py-10 text-center">
              <ReceiptText className="mb-2 h-6 w-6 text-on-surface-variant/50" />
              <p className="font-body text-[13.5px] font-semibold text-on-surface">
                No matching orders yet
              </p>
              <p className="mt-1 max-w-sm font-body text-[12.5px] text-on-surface-variant">
                Customer orders placed on your storefront appear here instantly
                with live payment status and shipping controls.
              </p>
            </div>
          ) : (
            <>
              {/* Clean Mobile Stacked Order Cards (zero awkward horizontal table scroll) */}
              <div className="flex flex-col divide-y divide-outline-variant/70 sm:hidden">
                {filteredOrders.map((order) => (
                  <Link
                    key={order.id}
                    href={`/admin/orders?q=${encodeURIComponent(order.orderNumber)}`}
                    className="flex flex-col gap-1.5 py-3 transition-colors active:bg-surface-container-low"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[12.5px] font-semibold text-primary">
                        {order.orderNumber}
                      </span>
                      <span className="font-mono text-[13.5px] font-bold tabular-nums text-on-surface">
                        {formatMoney(order.totalCents)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-body text-[13px] font-medium text-on-surface">
                        {order.customerName}
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 font-body text-[10.5px] font-semibold capitalize ${
                            order.paymentStatus === "paid"
                              ? "bg-primary-container text-on-primary-container"
                              : order.paymentStatus === "failed"
                                ? "bg-error-container text-error"
                                : "bg-surface-container text-on-surface-variant"
                          }`}
                        >
                          {order.paymentStatus}
                        </span>
                        <span className="rounded-full bg-surface-container px-2 py-0.5 font-body text-[10.5px] font-medium capitalize text-on-surface">
                          {order.fulfillmentStatus.replace(/_/g, " ")}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Desktop / Tablet Data Table */}
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-outline-variant/80 font-body text-[11.5px] font-medium text-on-surface-variant">
                      <th className="pb-2.5 pr-4">Order</th>
                      <th className="pb-2.5 pr-4">Customer</th>
                      <th className="pb-2.5 pr-4">Payment</th>
                      <th className="pb-2.5 pr-4">Fulfillment</th>
                      <th className="pb-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/60 font-body text-[13px]">
                    {filteredOrders.map((order) => (
                      <tr
                        key={order.id}
                        className="transition-colors hover:bg-surface-container-low/70"
                      >
                        <td className="py-3 pr-4">
                          <Link
                            href={`/admin/orders?q=${encodeURIComponent(order.orderNumber)}`}
                            className="font-mono text-[12.5px] font-semibold text-primary hover:underline"
                          >
                            {order.orderNumber}
                          </Link>
                        </td>
                        <td className="py-3 pr-4">
                          <div className="font-medium text-on-surface">
                            {order.customerName}
                          </div>
                          <div className="text-[11.5px] text-on-surface-variant">
                            {order.customerEmail}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 font-body text-[11px] font-semibold capitalize ${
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
                        <td className="py-3 pr-4">
                          <span className="inline-flex rounded-full bg-surface-container px-2 py-0.5 font-body text-[11px] font-medium capitalize text-on-surface">
                            {order.fulfillmentStatus.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="py-3 text-right font-mono text-[13px] font-semibold tabular-nums text-on-surface">
                          {formatMoney(order.totalCents)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Action Required Panel (Tabbed Low Stock + Service Desk) */}
        <div className="flex flex-col gap-4 rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)] xl:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-[16px] font-semibold text-on-surface">
              Needs Attention
            </h2>

            <div className="inline-flex rounded-lg border border-outline-variant bg-surface-container-low p-0.5">
              <button
                type="button"
                onClick={() => setActionTab("stock")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-body text-[12px] font-medium transition-colors ${
                  actionTab === "stock"
                    ? "bg-surface text-on-surface shadow-xs"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span>Low Stock</span>
                <span className="font-mono text-[11px] tabular-nums text-primary">
                  {lowStockItems.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActionTab("desk")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-body text-[12px] font-medium transition-colors ${
                  actionTab === "desk"
                    ? "bg-surface text-on-surface shadow-xs"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span>Desk &amp; Pulls</span>
                <span className="font-mono text-[11px] tabular-nums text-primary">
                  {serviceDeskItems.length}
                </span>
              </button>
            </div>
          </div>

          {actionTab === "stock" ? (
            lowStockItems.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-outline-variant/70 bg-surface-container-low/60 p-8 text-center">
                <CheckCircle2 className="mb-2 h-6 w-6 text-success" />
                <p className="font-body text-[13.5px] font-semibold text-on-surface">
                  All Stock Levels Healthy
                </p>
                <p className="mt-1 font-body text-[12.5px] text-on-surface-variant">
                  Every tracked SKU is above its warehouse reorder alert point.
                </p>
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-between gap-3">
                <div className="divide-y divide-outline-variant/60">
                  {lowStockItems.slice(0, 6).map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/admin/products/${item.productId}`}
                          className="block truncate font-body text-[13px] font-medium text-on-surface hover:text-primary"
                        >
                          {item.name}
                        </Link>
                        <span className="font-mono text-[11px] text-on-surface-variant">
                          {item.sku}
                          {item.warehouseBin ? ` · ${item.warehouseBin}` : ""}
                        </span>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11.5px] font-semibold tabular-nums ${
                          item.quantityOnHand === 0
                            ? "bg-error-container text-error"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        <AlertTriangle className="h-3 w-3" />
                        {item.quantityOnHand} left
                      </span>
                    </div>
                  ))}
                </div>
                <Link
                  href="/admin/inventory"
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-outline-variant py-2 font-body text-[12.5px] font-semibold text-on-surface transition-colors hover:border-primary hover:text-primary"
                >
                  Open Inventory Manager
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )
          ) : serviceDeskItems.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-outline-variant bg-surface-container-low/60 p-8 text-center">
              <Wrench className="mb-2 h-6 w-6 text-on-surface-variant/50" />
              <p className="font-body text-[13.5px] font-semibold text-on-surface">
                Service Desk All Clear
              </p>
              <p className="mt-1 font-body text-[12.5px] text-on-surface-variant">
                New customer questions and junkyard part pull tickets appear
                here automatically.
              </p>
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-between gap-3">
              <div className="divide-y divide-outline-variant/60">
                {serviceDeskItems.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-primary">
                          {item.reference}
                        </span>
                        <span className="truncate font-body text-[13px] font-medium text-on-surface">
                          {item.customerName}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-1 font-body text-[12px] text-on-surface-variant">
                        {item.summary}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-primary-container px-2 py-0.5 font-body text-[11px] font-semibold capitalize text-on-primary-container">
                      {item.kind === "pull" ? "Pull" : "Counter"}
                    </span>
                  </div>
                ))}
              </div>
              <Link
                href="/admin/inquiries"
                className="inline-flex items-center justify-center gap-1 rounded-lg border border-outline-variant py-2 font-body text-[12.5px] font-semibold text-on-surface transition-colors hover:border-primary hover:text-primary"
              >
                Open Service Desk Queue
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
