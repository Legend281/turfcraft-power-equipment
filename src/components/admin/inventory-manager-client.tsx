"use client";

import { useEffect, useState, useMemo, useRef, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  SlidersHorizontal,
  History,
  Loader2,
  Package,
  AlertTriangle,
  XCircle,
  CheckCircle2,
  Minus,
  Plus,
  X,
  ArrowRight,
  ExternalLink,
  Layers,
} from "lucide-react";
import { PaginationBar, usePagination } from "@/components/ui";

export type InventoryDepartment =
  | "new-mowers"
  | "used-mowers"
  | "new-parts"
  | "used-parts"
  | "engines";

export interface InventoryItemRow {
  productId: string;
  sku: string;
  mpn: string | null;
  name: string;
  slug: string;
  brandName: string;
  department: InventoryDepartment;
  status: string;
  imageUrl: string | null;
  quantityOnHand: number;
  quantityReserved: number;
  reorderPoint: number;
}

export interface InventoryMovementRow {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  imageUrl: string | null;
  delta: number;
  quantityAfter: number;
  movementType: string;
  reason: string | null;
  createdAt: string;
}

interface InventoryManagerClientProps {
  initialItems: InventoryItemRow[];
  initialMovements: InventoryMovementRow[];
}

const DEPT_TABS: Array<{
  key: "all" | InventoryDepartment;
  label: string;
  shortLabel: string;
}> = [
  { key: "all", label: "All Departments", shortLabel: "All" },
  { key: "new-mowers", label: "New Mowers", shortLabel: "New Mowers" },
  { key: "used-mowers", label: "Used Mowers", shortLabel: "Used Mowers" },
  { key: "new-parts", label: "New OEM Parts", shortLabel: "New Parts" },
  { key: "used-parts", label: "Used OEM Parts", shortLabel: "Used Parts" },
  { key: "engines", label: "Engines", shortLabel: "Engines" },
];

const DEPT_META: Record<
  InventoryDepartment,
  { label: string; badgeClass: string }
> = {
  "new-mowers": {
    label: "New Mowers",
    badgeClass: "bg-primary-container/80 text-on-primary-container",
  },
  "used-mowers": {
    label: "Used Mowers",
    badgeClass: "bg-amber-100 text-amber-900",
  },
  "new-parts": {
    label: "New Parts",
    badgeClass: "bg-emerald-50 text-emerald-800 border border-emerald-200/70",
  },
  "used-parts": {
    label: "Used Parts",
    badgeClass: "bg-stone-100 text-stone-700 border border-stone-200",
  },
  engines: {
    label: "Engines",
    badgeClass: "bg-sky-50 text-sky-900 border border-sky-200/80",
  },
};

function formatMovementLabel(type: string) {
  switch (type) {
    case "purchase_order":
      return "Supplier Restock";
    case "order_sale":
      return "Order Sold";
    case "order_cancel_restock":
      return "Order Restock";
    case "csv_import":
      return "CSV Import";
    default:
      return "Manual Update";
  }
}

export function InventoryManagerClient({
  initialItems,
  initialMovements,
}: InventoryManagerClientProps) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [movements, setMovements] = useState(initialMovements);
  const [activeView, setActiveView] = useState<"stock" | "history">("stock");
  const [deptFilter, setDeptFilter] = useState<"all" | InventoryDepartment>(
    "all"
  );
  const [healthFilter, setHealthFilter] = useState<
    "all" | "healthy" | "low" | "out"
  >("all");
  const [query, setQuery] = useState("");
  const [steppingId, setSteppingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Adjust Drawer/Modal state
  const [selected, setSelected] = useState<InventoryItemRow | null>(null);
  const [adjustMode, setAdjustMode] = useState<"delta" | "exact">("delta");
  const [deltaInput, setDeltaInput] = useState<string>("5");
  const [exactInput, setExactInput] = useState<string>("0");
  const [movementType, setMovementType] = useState<
    "purchase_order" | "manual_adjustment" | "order_cancel_restock"
  >("purchase_order");
  const [reason, setReason] = useState("Supplier restock received");
  const [reorderPoint, setReorderPoint] = useState<string>("5");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  const openAdjustModal = (item: InventoryItemRow) => {
    setSelected(item);
    setAdjustMode("delta");
    setDeltaInput("5");
    setExactInput(String(item.quantityOnHand));
    setMovementType("purchase_order");
    setReason("Supplier restock received");
    setReorderPoint(String(item.reorderPoint));
    setError(null);
  };

  // Department counts
  const deptCounts = useMemo(() => {
    const counts: Record<"all" | InventoryDepartment, number> = {
      all: items.length,
      "new-mowers": 0,
      "used-mowers": 0,
      "new-parts": 0,
      "used-parts": 0,
      engines: 0,
    };
    for (const item of items) {
      counts[item.department] += 1;
    }
    return counts;
  }, [items]);

  const stockTopRef = useRef<HTMLDivElement>(null);
  const historyTopRef = useRef<HTMLElement>(null);

  // Global KPI stats
  const totalProducts = items.length;
  const totalUnits = items.reduce((s, i) => s + i.quantityOnHand, 0);
  const lowCount = items.filter(
    (i) => i.quantityOnHand > 0 && i.quantityOnHand <= i.reorderPoint
  ).length;
  const outCount = items.filter((i) => i.quantityOnHand === 0).length;
  const healthyCount = totalProducts - lowCount - outCount;

  // Filtered stock rows
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (deptFilter !== "all" && item.department !== deptFilter) return false;
      if (healthFilter === "out" && item.quantityOnHand > 0) return false;
      if (
        healthFilter === "low" &&
        !(item.quantityOnHand > 0 && item.quantityOnHand <= item.reorderPoint)
      ) {
        return false;
      }
      if (
        healthFilter === "healthy" &&
        item.quantityOnHand <= item.reorderPoint
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.brandName.toLowerCase().includes(q) ||
        (item.mpn?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [items, deptFilter, healthFilter, query]);

  const stockPagination = usePagination(filtered, 25);
  const { resetPage: resetStockPage } = stockPagination;
  const historyPagination = usePagination(movements, 25);

  useEffect(() => {
    resetStockPage();
  }, [deptFilter, healthFilter, query, resetStockPage]);

  // Fast inline -1 / +1 stepper right in the row or mobile card
  const handleQuickStep = async (item: InventoryItemRow, stepDelta: number) => {
    if (steppingId) return;
    if (item.quantityOnHand + stepDelta < 0) return;

    setSteppingId(item.productId);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: item.productId,
          delta: stepDelta,
          movementType: stepDelta > 0 ? "purchase_order" : "manual_adjustment",
          reason:
            stepDelta > 0
              ? `Quick +${stepDelta} stock restock`
              : `Quick ${stepDelta} counter deduction`,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error ?? "Failed to update stock.");
        return;
      }

      setItems((prev) =>
        prev.map((row) =>
          row.productId === item.productId
            ? { ...row, quantityOnHand: json.quantityOnHand }
            : row
        )
      );
      if (json.movement) {
        setMovements((prev) => [
          {
            ...json.movement,
            productId: item.productId,
            productName: item.name,
            sku: item.sku,
            imageUrl: item.imageUrl,
          },
          ...prev,
        ]);
      }
      showToast(
        `${item.sku}: stock updated to ${json.quantityOnHand} on hand.`
      );
      router.refresh();
    } finally {
      setSteppingId(null);
    }
  };

  // Compute live preview for modal
  const computedDelta = selected
    ? adjustMode === "exact"
      ? (Number(exactInput) || 0) - selected.quantityOnHand
      : Number(deltaInput) || 0
    : 0;
  const computedAfter = selected
    ? selected.quantityOnHand + computedDelta
    : 0;

  const submitAdjustment = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    if (computedAfter < 0) {
      setError("Stock cannot drop below 0.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const nextReorder = Math.max(0, Number(reorderPoint) || 0);
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selected.productId,
          delta: computedDelta,
          movementType,
          reason:
            reason.trim() ||
            (computedDelta === 0
              ? "Updated low-stock alert threshold"
              : "Stock count updated"),
          reorderPoint: nextReorder,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Adjustment failed.");
        return;
      }

      setItems((prev) =>
        prev.map((row) =>
          row.productId === selected.productId
            ? {
                ...row,
                quantityOnHand: json.quantityOnHand,
                reorderPoint: nextReorder,
              }
            : row
        )
      );

      if (json.movement) {
        setMovements((prev) => [
          {
            ...json.movement,
            productId: selected.productId,
            productName: selected.name,
            sku: selected.sku,
            imageUrl: selected.imageUrl,
          },
          ...prev,
        ]);
      }

      showToast(
        `${selected.sku} updated · ${json.quantityOnHand} on hand (alert ≤ ${nextReorder}).`
      );
      setSelected(null);
      router.refresh();
    } catch {
      setError("Network error while adjusting stock.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Clean Page Header (No Eyebrow Kicker) */}
      <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-headline text-[24px] font-bold tracking-[-0.02em] text-on-surface sm:text-[28px]">
            Inventory
          </h1>
          <p className="mt-1 font-body text-[13.5px] text-on-surface-variant">
            Update stock counts live, set low-stock alerts, and track every restock or order deduction.
          </p>
        </div>

        {/* View Switcher: Stock Levels vs Stock History */}
        <div className="inline-flex self-start rounded-lg border border-outline-variant/90 bg-surface p-1 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveView("stock")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 font-body text-[13px] font-semibold transition-colors ${
              activeView === "stock"
                ? "bg-primary text-white shadow-xs"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Stock Levels
          </button>
          <button
            type="button"
            onClick={() => setActiveView("history")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 font-body text-[13px] font-semibold transition-colors ${
              activeView === "history"
                ? "bg-primary text-white shadow-xs"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Stock History
            <span
              className={`rounded px-1.5 py-0.5 font-mono text-[10.5px] tabular-nums ${
                activeView === "history"
                  ? "bg-white/20 text-white"
                  : "bg-surface-container text-on-surface-variant"
              }`}
            >
              {movements.length}
            </span>
          </button>
        </div>
      </div>

      {/* Live Feedback Toast */}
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
          onClick={() => {
            setActiveView("stock");
            setHealthFilter("all");
          }}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            activeView === "stock" && healthFilter === "all"
              ? "border-primary/45 ring-1 ring-primary/15"
              : "border-outline-variant/90 hover:border-primary/35"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Products Tracked
            </span>
            <Package className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {totalProducts}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            {healthyCount} healthy · {totalUnits.toLocaleString()} total units
          </p>
        </button>

        <div className="flex flex-col justify-between rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Units On Hand
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {totalUnits.toLocaleString()}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Ready to ship across 4 depts
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setActiveView("stock");
            setHealthFilter(healthFilter === "low" ? "all" : "low");
          }}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            activeView === "stock" && healthFilter === "low"
              ? "border-amber-500 ring-1 ring-amber-400/30"
              : "border-outline-variant/90 hover:border-amber-400"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Low Stock Alerts
            </span>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-amber-700 sm:text-[30px]">
            {lowCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            {lowCount > 0 ? "Tap to review & restock" : "All SKUs above alert"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveView("stock");
            setHealthFilter(healthFilter === "out" ? "all" : "out");
          }}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            activeView === "stock" && healthFilter === "out"
              ? "border-error ring-1 ring-error/25"
              : "border-outline-variant/90 hover:border-error/50"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Out of Stock
            </span>
            <XCircle
              className={`h-4 w-4 ${
                outCount > 0 ? "text-error" : "text-on-surface-variant/50"
              }`}
            />
          </div>
          <p
            className={`mt-2 font-headline text-[26px] font-bold leading-none tabular-nums sm:text-[30px] ${
              outCount > 0 ? "text-error" : "text-on-surface"
            }`}
          >
            {outCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            {outCount > 0 ? "Unavailable on storefront" : "Zero stockouts"}
          </p>
        </button>
      </div>

      {activeView === "stock" ? (
        <div ref={stockTopRef} className="flex flex-col gap-4">
          {/* 5-Department Filter Bar (Horizontally Scrollable on Phones) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {DEPT_TABS.map((tab) => {
              const active = deptFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setDeptFilter(tab.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 font-body text-[13px] font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.98] ${
                    active
                      ? "bg-primary text-white shadow-xs"
                      : "border border-outline-variant/90 bg-surface text-on-surface-variant hover:border-primary/35 hover:text-on-surface"
                  }`}
                >
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-surface-container text-on-surface-variant"
                    }`}
                  >
                    {deptCounts[tab.key]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Stock Health Filter Bar */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-outline-variant/90 bg-surface p-3.5 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:flex-row sm:items-center">
            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by product name, brand, SKU, or MPN..."
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-[13.5px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", "All"],
                  ["healthy", "Healthy"],
                  ["low", "Low Stock"],
                  ["out", "Out of Stock"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setHealthFilter(key)}
                  className={`rounded-lg px-3 py-1.5 font-body text-[12.5px] font-semibold transition-colors ${
                    healthFilter === key
                      ? "bg-charcoal text-white"
                      : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Empty State */}
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-outline-variant/90 bg-surface px-6 py-14 text-center">
              <Package className="h-8 w-8 text-on-surface-variant/40" />
              <p className="mt-3 font-headline text-[16px] font-semibold text-on-surface">
                No matching products
              </p>
              <p className="mt-1 font-body text-[13px] text-on-surface-variant">
                Try clearing your search or switching department/stock filters.
              </p>
              {(query || deptFilter !== "all" || healthFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setDeptFilter("all");
                    setHealthFilter("all");
                  }}
                  className="mt-4 rounded-lg border border-outline-variant px-3.5 py-1.5 font-body text-[12.5px] font-semibold text-primary hover:bg-surface-container"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Mobile Stock Cards (Zero Horizontal Scroll) */}
              <div className="flex flex-col gap-3 md:hidden">
                {stockPagination.paginatedItems.map((item) => {
                  const dept = DEPT_META[item.department];
                  const isOut = item.quantityOnHand === 0;
                  const isLow = !isOut && item.quantityOnHand <= item.reorderPoint;
                  const busy = steppingId === item.productId;

                  return (
                    <div
                      key={item.productId}
                      className="flex flex-col gap-3 rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)]"
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-outline-variant/80 bg-surface-container-low">
                          {item.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-on-surface-variant/40">
                              <Package className="h-5 w-5" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-md px-1.5 py-0.5 font-body text-[10.5px] font-semibold ${dept.badgeClass}`}
                            >
                              {dept.label}
                            </span>
                            <span
                              className={`rounded-md px-1.5 py-0.5 font-body text-[10.5px] font-semibold ${
                                isOut
                                  ? "bg-error-container text-error"
                                  : isLow
                                    ? "bg-amber-100 text-amber-900"
                                    : "bg-emerald-50 text-emerald-800"
                              }`}
                            >
                              {isOut
                                ? "Out of Stock"
                                : isLow
                                  ? "Low Stock"
                                  : "Healthy"}
                            </span>
                          </div>
                          <Link
                            href={`/admin/products/${item.productId}`}
                            className="mt-1 line-clamp-2 block font-body text-[14px] font-semibold leading-snug text-on-surface hover:text-primary"
                          >
                            {item.name}
                          </Link>
                          <p className="mt-0.5 font-mono text-[11px] text-on-surface-variant">
                            {item.brandName} · {item.sku}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-outline-variant/70 pt-3">
                        {/* Inline Quick Stepper */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy || item.quantityOnHand <= 0}
                            onClick={() => handleQuickStep(item, -1)}
                            aria-label="Decrease stock by 1"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant bg-surface-container-low text-on-surface transition-transform active:scale-95 disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <div className="min-w-[44px] text-center">
                            {busy ? (
                              <Loader2 className="mx-auto h-4 w-4 animate-spin text-primary" />
                            ) : (
                              <span className="font-mono text-[15px] font-bold tabular-nums text-on-surface">
                                {item.quantityOnHand}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleQuickStep(item, 1)}
                            aria-label="Increase stock by 1"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant bg-surface-container-low text-on-surface transition-transform active:scale-95 disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <span className="ml-1 font-body text-[11px] text-on-surface-variant">
                            Alert ≤ {item.reorderPoint}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => openAdjustModal(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12.5px] font-semibold text-on-surface hover:border-primary hover:text-primary"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                          Adjust
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Crisp Stock Table */}
              <div className="hidden overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)] md:block">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="border-b border-outline-variant/80 bg-surface-container-low/70 font-body text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                      <tr>
                        <th className="px-4 py-3">Product &amp; SKU</th>
                        <th className="px-4 py-3">Department</th>
                        <th className="px-4 py-3">Stock Health</th>
                        <th className="px-4 py-3 text-center">
                          Quick Adjust
                        </th>
                        <th className="px-4 py-3 text-right">Alert At</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/70 font-body text-[13.5px]">
                      {stockPagination.paginatedItems.map((item) => {
                        const dept = DEPT_META[item.department];
                        const isOut = item.quantityOnHand === 0;
                        const isLow =
                          !isOut && item.quantityOnHand <= item.reorderPoint;
                        const busy = steppingId === item.productId;

                        return (
                          <tr
                            key={item.productId}
                            className="transition-colors hover:bg-surface-container-low/60"
                          >
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-outline-variant/80 bg-surface-container-low">
                                  {item.imageUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={item.imageUrl}
                                      alt={item.name}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center text-on-surface-variant/40">
                                      <Package className="h-4 w-4" />
                                    </div>
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <Link
                                    href={`/admin/products/${item.productId}`}
                                    className="line-clamp-1 font-semibold text-on-surface hover:text-primary"
                                  >
                                    {item.name}
                                  </Link>
                                  <p className="mt-0.5 font-mono text-[11px] text-on-surface-variant">
                                    {item.brandName} · {item.sku}
                                    {item.mpn ? ` · MPN ${item.mpn}` : ""}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex whitespace-nowrap rounded-md px-2 py-0.5 font-body text-[11.5px] font-semibold ${dept.badgeClass}`}
                              >
                                {dept.label}
                              </span>
                            </td>

                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 font-body text-[11.5px] font-semibold ${
                                  isOut
                                    ? "bg-error-container text-error"
                                    : isLow
                                      ? "bg-amber-100 text-amber-900"
                                      : "bg-emerald-50 text-emerald-800"
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    isOut
                                      ? "bg-error"
                                      : isLow
                                        ? "bg-amber-500"
                                        : "bg-emerald-600"
                                  }`}
                                />
                                {isOut
                                  ? "Out of Stock"
                                  : isLow
                                    ? "Low Stock"
                                    : "Healthy"}
                              </span>
                            </td>

                            <td className="px-4 py-3">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busy || item.quantityOnHand <= 0}
                                  onClick={() => handleQuickStep(item, -1)}
                                  aria-label={`Decrease ${item.name} stock by 1`}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-outline-variant bg-surface text-on-surface transition-[background-color,transform] hover:bg-surface-container active:scale-95 disabled:opacity-35"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <div className="min-w-[38px] text-center">
                                  {busy ? (
                                    <Loader2 className="mx-auto h-3.5 w-3.5 animate-spin text-primary" />
                                  ) : (
                                    <span className="font-mono text-[14px] font-bold tabular-nums text-on-surface">
                                      {item.quantityOnHand}
                                    </span>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleQuickStep(item, 1)}
                                  aria-label={`Increase ${item.name} stock by 1`}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-outline-variant bg-surface text-on-surface transition-[background-color,transform] hover:bg-surface-container active:scale-95 disabled:opacity-35"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>

                            <td className="px-4 py-3 text-right font-mono text-[12.5px] tabular-nums text-on-surface-variant">
                              ≤ {item.reorderPoint}
                            </td>

                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => openAdjustModal(item)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12.5px] font-semibold text-on-surface transition-colors hover:border-primary hover:text-primary"
                              >
                                <SlidersHorizontal className="h-3.5 w-3.5" />
                                Restock / Alert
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
                  page={stockPagination.page}
                  totalPages={stockPagination.totalPages}
                  totalItems={stockPagination.totalItems}
                  pageSize={stockPagination.pageSize}
                  onPageChange={stockPagination.setPage}
                  onPageSizeChange={stockPagination.setPageSize}
                  pageSizeOptions={[25, 50, 100]}
                  itemLabel="products"
                  scrollTargetRef={stockTopRef}
                  alwaysShow
                />
              </div>
            </>
          )}
        </div>
      ) : (
        /* Stock History View */
        <section
          ref={historyTopRef}
          className="overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)]"
        >
          <div className="flex items-center justify-between border-b border-outline-variant/80 px-5 py-4">
            <div>
              <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                Stock Activity Ledger
              </h2>
              <p className="font-body text-[12.5px] text-on-surface-variant">
                Every restock, counter update, CSV import, and paid order deduction.
              </p>
            </div>
          </div>

          {movements.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <History className="h-8 w-8 text-on-surface-variant/40" />
              <p className="mt-3 font-headline text-[15.5px] font-semibold text-on-surface">
                No stock changes recorded yet
              </p>
              <p className="mt-1 max-w-sm font-body text-[13px] text-on-surface-variant">
                Adjust any product quantity using the quick stepper or Restock modal to see movements logged here.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile History List */}
              <div className="divide-y divide-outline-variant/70 md:hidden">
                {historyPagination.paginatedItems.map((m) => (
                  <div key={m.id} className="flex items-start justify-between gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-body text-[13.5px] font-semibold text-on-surface">
                        {m.productName}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-on-surface-variant">
                        {m.sku} · {formatMovementLabel(m.movementType)}
                      </p>
                      {m.reason && (
                        <p className="mt-1 font-body text-[12px] text-on-surface-variant">
                          {m.reason}
                        </p>
                      )}
                      <p className="mt-1 font-mono text-[10.5px] text-on-surface-variant/80">
                        {new Date(m.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 font-mono text-[13px] font-bold tabular-nums ${
                          m.delta >= 0
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-error-container text-error"
                        }`}
                      >
                        {m.delta >= 0 ? `+${m.delta}` : m.delta}
                      </span>
                      <p className="mt-1 font-mono text-[11px] tabular-nums text-on-surface-variant">
                        Now: {m.quantityAfter}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop History Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left font-body text-[13px]">
                  <thead className="border-b border-outline-variant/80 bg-surface-container-low/70 text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                    <tr>
                      <th className="px-5 py-3">Date &amp; Time</th>
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3 text-right">Change</th>
                      <th className="px-4 py-3 text-right">After</th>
                      <th className="px-5 py-3">Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/70">
                    {historyPagination.paginatedItems.map((m) => (
                      <tr
                        key={m.id}
                        className="hover:bg-surface-container-low/60"
                      >
                        <td className="whitespace-nowrap px-5 py-3 font-mono text-[11.5px] text-on-surface-variant">
                          {new Date(m.createdAt).toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-semibold text-on-surface">
                            {m.productName}
                          </span>
                          <span className="ml-2 font-mono text-[11px] text-on-surface-variant">
                            {m.sku}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-surface-container px-2 py-0.5 font-body text-[11.5px] font-semibold text-on-surface">
                            {formatMovementLabel(m.movementType)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={`inline-block rounded-md px-2 py-0.5 font-mono text-[12.5px] font-bold tabular-nums ${
                              m.delta >= 0
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-error-container text-error"
                            }`}
                          >
                            {m.delta >= 0 ? `+${m.delta}` : m.delta}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-on-surface">
                          {m.quantityAfter}
                        </td>
                        <td className="px-5 py-3 text-on-surface-variant">
                          {m.reason ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-outline-variant/80 px-4 py-3">
                <PaginationBar
                  page={historyPagination.page}
                  totalPages={historyPagination.totalPages}
                  totalItems={historyPagination.totalItems}
                  pageSize={historyPagination.pageSize}
                  onPageChange={historyPagination.setPage}
                  onPageSizeChange={historyPagination.setPageSize}
                  pageSizeOptions={[25, 50, 100]}
                  itemLabel="movements"
                  scrollTargetRef={historyTopRef}
                  alwaysShow
                />
              </div>
            </>
          )}
        </section>
      )}

      {/* Sleek Restock & Alert Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setSelected(null)}
        >
          <form
            onSubmit={submitAdjustment}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-t-2xl border border-outline-variant bg-surface shadow-2xl sm:rounded-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-outline-variant/80 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low">
                  {selected.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selected.imageUrl}
                      alt={selected.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-on-surface-variant/40">
                      <Package className="h-5 w-5" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="line-clamp-1 font-headline text-[16px] font-bold text-on-surface">
                    {selected.name}
                  </h3>
                  <p className="font-mono text-[11.5px] text-on-surface-variant">
                    {selected.brandName} · {selected.sku}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col gap-4 p-5">
              {error && (
                <div className="rounded-lg border border-error/30 bg-error-container px-3.5 py-2.5 font-body text-[12.5px] text-on-error-container">
                  {error}
                </div>
              )}

              {/* Live Before → After Preview Banner */}
              <div className="flex items-center justify-between rounded-xl border border-outline-variant/80 bg-surface-container-low px-4 py-3">
                <div>
                  <span className="block font-body text-[11px] font-medium text-on-surface-variant">
                    Current Stock
                  </span>
                  <span className="font-mono text-[20px] font-bold tabular-nums text-on-surface">
                    {selected.quantityOnHand}
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 text-on-surface-variant" />
                <div className="text-right">
                  <span className="block font-body text-[11px] font-medium text-on-surface-variant">
                    New Stock
                  </span>
                  <span
                    className={`font-mono text-[20px] font-bold tabular-nums ${
                      computedAfter < 0
                        ? "text-error"
                        : computedAfter === 0
                          ? "text-error"
                          : computedAfter <= (Number(reorderPoint) || 0)
                            ? "text-amber-700"
                            : "text-primary"
                    }`}
                  >
                    {computedAfter}
                  </span>
                </div>
              </div>

              {/* Mode Switch: Add/Remove vs Set Exact Count */}
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-surface-container-low p-1">
                <button
                  type="button"
                  onClick={() => setAdjustMode("delta")}
                  className={`rounded-md py-1.5 font-body text-[12.5px] font-semibold transition-colors ${
                    adjustMode === "delta"
                      ? "bg-surface text-on-surface shadow-xs"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  Add / Remove (+/-)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdjustMode("exact");
                    setExactInput(String(selected.quantityOnHand));
                  }}
                  className={`rounded-md py-1.5 font-body text-[12.5px] font-semibold transition-colors ${
                    adjustMode === "exact"
                      ? "bg-surface text-on-surface shadow-xs"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  Set Exact Count
                </button>
              </div>

              {adjustMode === "delta" ? (
                <div className="flex flex-col gap-2">
                  <label className="font-body text-[12.5px] font-semibold text-on-surface">
                    Quantity to Add or Deduct
                  </label>
                  <input
                    required
                    type="number"
                    value={deltaInput}
                    onChange={(e) => setDeltaInput(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant px-3.5 py-2 font-mono text-[14px] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[-5, -1, 1, 5, 10, 25].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDeltaInput(String(preset))}
                        className={`rounded-md border px-2.5 py-1 font-mono text-[11.5px] font-semibold transition-colors ${
                          Number(deltaInput) === preset
                            ? "border-primary bg-primary text-white"
                            : "border-outline-variant bg-surface-container-low text-on-surface hover:border-primary/50"
                        }`}
                      >
                        {preset > 0 ? `+${preset}` : preset}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <label className="font-body text-[12.5px] font-semibold text-on-surface">
                    Exact Quantity On Hand
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={exactInput}
                    onChange={(e) => setExactInput(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant px-3.5 py-2 font-mono text-[14px] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    Reason Type
                  </label>
                  <select
                    value={movementType}
                    onChange={(e) => {
                      const next = e.target.value as
                        | "purchase_order"
                        | "manual_adjustment"
                        | "order_cancel_restock";
                      setMovementType(next);
                      if (next === "purchase_order") {
                        setReason("Supplier restock received");
                      } else if (next === "order_cancel_restock") {
                        setReason("Returned / cancelled order restock");
                      } else {
                        setReason("Shop inventory count update");
                      }
                    }}
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-[13px]"
                  >
                    <option value="purchase_order">Supplier Restock</option>
                    <option value="manual_adjustment">Shop Count Update</option>
                    <option value="order_cancel_restock">Order Return</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    Low-Stock Alert At
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={reorderPoint}
                    onChange={(e) => setReorderPoint(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13px]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                  Note (saved to Stock History)
                </label>
                <input
                  required
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant px-3.5 py-2 font-body text-[13px]"
                />
              </div>

              <div className="flex items-center justify-between border-t border-outline-variant/70 pt-3">
                <Link
                  href={`/admin/products/${selected.productId}`}
                  className="inline-flex items-center gap-1 font-body text-[12.5px] font-semibold text-primary hover:underline"
                >
                  Edit Product
                  <ExternalLink className="h-3 w-3" />
                </Link>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="rounded-lg border border-outline-variant px-4 py-2 font-body text-[13px] font-semibold text-on-surface hover:bg-surface-container"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || computedAfter < 0}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-body text-[13px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] hover:bg-secondary active:scale-[0.97] disabled:opacity-50"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    Save Stock
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
