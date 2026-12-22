"use client";

import { useState, useMemo, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal, History, Loader2 } from "lucide-react";
import { formatMoney } from "@/lib/utils";

export interface InventoryItemRow {
  productId: string;
  sku: string;
  mpn: string | null;
  name: string;
  priceCents: number;
  quantityOnHand: number;
  quantityReserved: number;
  reorderPoint: number;
  warehouseBin: string | null;
}

export interface InventoryMovementRow {
  id: string;
  productName: string;
  sku: string;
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

export function InventoryManagerClient({
  initialItems,
  initialMovements,
}: InventoryManagerClientProps) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "low" | "out">("all");
  const [selected, setSelected] = useState<InventoryItemRow | null>(null);
  const [delta, setDelta] = useState<string>("5");
  const [movementType, setMovementType] = useState<
    "purchase_order" | "manual_adjustment" | "order_cancel_restock"
  >("purchase_order");
  const [reason, setReason] = useState("Supplier restock PO received");
  const [reorderPoint, setReorderPoint] = useState<string>("5");
  const [warehouseBin, setWarehouseBin] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openAdjustModal = (item: InventoryItemRow) => {
    setSelected(item);
    setDelta("5");
    setMovementType("purchase_order");
    setReason("Supplier restock PO received");
    setReorderPoint(String(item.reorderPoint));
    setWarehouseBin(item.warehouseBin ?? "");
    setError(null);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === "out" && item.quantityOnHand > 0) return false;
      if (filter === "low" && item.quantityOnHand > item.reorderPoint)
        return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        (item.mpn?.toLowerCase().includes(q) ?? false) ||
        (item.warehouseBin?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [items, query, filter]);

  const totalUnits = items.reduce((s, i) => s + i.quantityOnHand, 0);
  const lowCount = items.filter(
    (i) => i.quantityOnHand > 0 && i.quantityOnHand <= i.reorderPoint
  ).length;
  const outCount = items.filter((i) => i.quantityOnHand === 0).length;
  const retailValueCents = items.reduce(
    (s, i) => s + i.quantityOnHand * i.priceCents,
    0
  );

  const submitAdjustment = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selected.productId,
          delta: Number(delta) || 0,
          movementType,
          reason,
          reorderPoint: Number(reorderPoint) || 0,
          warehouseBin: warehouseBin.trim() || null,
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
                reorderPoint: Number(reorderPoint) || 0,
                warehouseBin: warehouseBin.trim() || null,
              }
            : row
        )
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
    <div className="flex flex-col gap-6">
      <div>
        <span className="font-label text-label-sm uppercase tracking-wider text-primary">
          Warehouse Stock Control
        </span>
        <h1 className="mt-0.5 font-headline text-headline-lg text-on-surface">
          Inventory &amp; Bin Management
        </h1>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="rounded border border-outline-variant bg-surface p-4">
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            Total Units On Hand
          </span>
          <p className="mt-1 font-headline text-headline-md tabular-nums text-on-surface">
            {totalUnits}
          </p>
        </div>
        <div className="rounded border border-outline-variant bg-surface p-4">
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            Low Stock SKUs
          </span>
          <p className="mt-1 font-headline text-headline-md tabular-nums text-warning">
            {lowCount}
          </p>
        </div>
        <div className="rounded border border-outline-variant bg-surface p-4">
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            Out of Stock
          </span>
          <p className="mt-1 font-headline text-headline-md tabular-nums text-error">
            {outCount}
          </p>
        </div>
        <div className="rounded border border-outline-variant bg-surface p-4">
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            Retail Stock Value
          </span>
          <p className="mt-1 font-headline text-headline-md tabular-nums text-primary">
            {formatMoney(retailValueCents)}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col justify-between gap-3 rounded border border-outline-variant bg-surface p-4 sm:flex-row sm:items-center">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by SKU, MPN, product name, or bin..."
            className="w-full rounded border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-body-md"
          />
        </div>

        <div className="flex items-center gap-1 rounded border border-outline-variant p-1">
          {(
            [
              ["all", "All SKUs"],
              ["low", "Low / Reorder"],
              ["out", "Out of Stock"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-sm px-3 py-1.5 font-label text-label-sm transition-colors ${
                filter === key
                  ? "bg-primary text-on-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Stock Table */}
      <div className="overflow-hidden rounded border border-outline-variant bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-outline-variant bg-surface-container-low font-label text-[11px] uppercase text-on-surface-variant">
              <tr>
                <th className="px-4 py-3">SKU / Product</th>
                <th className="px-4 py-3">Warehouse Bin</th>
                <th className="px-4 py-3 text-right">On Hand</th>
                <th className="px-4 py-3 text-right">Reorder At</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant font-body text-body-sm">
              {filtered.map((item) => {
                const status =
                  item.quantityOnHand === 0
                    ? "Out of Stock"
                    : item.quantityOnHand <= item.reorderPoint
                      ? "Low Stock"
                      : "Healthy";
                return (
                  <tr
                    key={item.productId}
                    className="hover:bg-surface-container-low"
                  >
                    <td className="px-4 py-3">
                      <p className="font-title text-title-sm text-on-surface">
                        {item.name}
                      </p>
                      <p className="font-mono text-[11px] text-on-surface-variant">
                        {item.sku}
                        {item.mpn ? ` · MPN ${item.mpn}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-mono-sm text-on-surface-variant">
                      {item.warehouseBin ?? "Unassigned"}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-title-sm tabular-nums text-on-surface">
                      {item.quantityOnHand}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-mono-sm tabular-nums text-on-surface-variant">
                      {item.reorderPoint}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 font-label text-[11px] uppercase ${
                          status === "Out of Stock"
                            ? "bg-error-container text-error"
                            : status === "Low Stock"
                              ? "bg-accent-container text-on-accent-container"
                              : "bg-primary-container text-on-primary-container"
                        }`}
                      >
                        {status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openAdjustModal(item)}
                        className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface px-3 py-1.5 font-label text-label-sm text-on-surface hover:border-primary hover:text-primary"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        Adjust Stock
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Movement Ledger */}
      <section className="rounded border border-outline-variant bg-surface p-6">
        <div className="mb-4 flex items-center gap-2">
          <History className="h-4 w-4 text-primary" />
          <h2 className="font-headline text-headline-sm text-on-surface">
            Recent Inventory Ledger
          </h2>
        </div>
        {initialMovements.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant">
            Stock movements will be recorded here automatically on adjustments,
            CSV imports, and verified orders.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm">
              <thead className="border-b border-outline-variant font-label text-[11px] uppercase text-on-surface-variant">
                <tr>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">SKU / Item</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4 text-right">Delta</th>
                  <th className="py-2 pr-4 text-right">Qty After</th>
                  <th className="py-2">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {initialMovements.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-on-surface-variant">
                      {new Date(m.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span className="font-mono text-mono-sm text-on-surface">
                        {m.sku}
                      </span>{" "}
                      <span className="text-on-surface-variant">
                        · {m.productName}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-label text-[11px] uppercase text-primary">
                      {m.movementType.replace(/_/g, " ")}
                    </td>
                    <td
                      className={`py-2.5 pr-4 text-right font-mono tabular-nums ${
                        m.delta >= 0 ? "text-success" : "text-error"
                      }`}
                    >
                      {m.delta >= 0 ? `+${m.delta}` : m.delta}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                      {m.quantityAfter}
                    </td>
                    <td className="py-2.5 text-on-surface-variant">
                      {m.reason ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Adjust Stock Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/70 p-4 backdrop-blur-xs">
          <form
            onSubmit={submitAdjustment}
            className="w-full max-w-md rounded-md border border-outline-variant bg-surface p-6 shadow-xl"
          >
            <h3 className="font-headline text-headline-sm text-on-surface">
              Adjust Stock · {selected.sku}
            </h3>
            <p className="mt-1 font-body text-body-sm text-on-surface-variant">
              {selected.name} (Current on hand:{" "}
              <strong className="font-mono text-on-surface">
                {selected.quantityOnHand}
              </strong>
              )
            </p>

            {error && (
              <div className="mt-3 rounded bg-error-container px-3 py-2 font-body text-body-sm text-on-error-container">
                {error}
              </div>
            )}

            <div className="mt-4 flex flex-col gap-3">
              <div>
                <label className="mb-1 block font-label text-label-sm">
                  Quantity Change (+ to add, - to deduct, 0 for bin/reorder
                  only)
                </label>
                <input
                  required
                  type="number"
                  value={delta}
                  onChange={(e) => setDelta(e.target.value)}
                  className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
                />
              </div>

              <div>
                <label className="mb-1 block font-label text-label-sm">
                  Movement Type
                </label>
                <select
                  value={movementType}
                  onChange={(e) =>
                    setMovementType(
                      e.target.value as
                        | "purchase_order"
                        | "manual_adjustment"
                        | "order_cancel_restock"
                    )
                  }
                  className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
                >
                  <option value="purchase_order">
                    Purchase Order Received
                  </option>
                  <option value="manual_adjustment">
                    Manual Cycle Count Adjustment
                  </option>
                  <option value="order_cancel_restock">
                    Cancelled Order Restock
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-label text-label-sm">
                  Audit Reason *
                </label>
                <input
                  required
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-label text-label-sm">
                    Reorder Point
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={reorderPoint}
                    onChange={(e) => setReorderPoint(e.target.value)}
                    className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-label text-label-sm">
                    Warehouse Bin
                  </label>
                  <input
                    type="text"
                    value={warehouseBin}
                    onChange={(e) => setWarehouseBin(e.target.value)}
                    placeholder="BIN-A04"
                    className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded border border-outline-variant px-4 py-2 font-label text-label-md text-on-surface hover:bg-surface-container"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary hover:bg-secondary disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Adjustment
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
