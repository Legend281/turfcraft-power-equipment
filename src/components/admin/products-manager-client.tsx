"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Plus,
  Upload,
  Download,
  ExternalLink,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle2,
  X,
  Package,
} from "lucide-react";
import { PaginationBar, usePagination } from "@/components/ui";
import { formatMoney } from "@/lib/utils";
import type { ProductCondition, ProductStatus } from "@/types/database";

export type ProductDepartmentKey =
  | "new-mowers"
  | "used-mowers"
  | "new-parts"
  | "used-parts"
  | "engines";

export interface AdminProductRow {
  id: string;
  sku: string;
  mpn: string | null;
  name: string;
  slug: string;
  brandId: string | null;
  brandName: string | null;
  brandSlug: string | null;
  categoryId: string | null;
  categoryName: string | null;
  department: ProductDepartmentKey;
  condition: ProductCondition;
  status: ProductStatus;
  priceCents: number;
  salePriceCents: number | null;
  shippingClass: string;
  quantityOnHand: number;
  reorderPoint: number;
  imageUrl: string | null;
  updatedAt: string;
}

const DEPARTMENT_TABS: Array<{
  key: "all" | ProductDepartmentKey;
  label: string;
}> = [
  { key: "all", label: "All Products" },
  { key: "new-mowers", label: "New Mowers" },
  { key: "used-mowers", label: "Used Mowers" },
  { key: "new-parts", label: "New OEM Parts" },
  { key: "used-parts", label: "Used OEM Parts" },
  { key: "engines", label: "Engines" },
];

const DEPARTMENT_LABELS: Record<ProductDepartmentKey, string> = {
  "new-mowers": "New Mowers",
  "used-mowers": "Used Mowers",
  "new-parts": "New Parts",
  "used-parts": "Used Parts",
  engines: "Engines",
};

interface ProductsManagerClientProps {
  initialProducts: AdminProductRow[];
  brands: Array<{ id: string; name: string; slug: string }>;
  categories: Array<{ id: string; name: string; slug: string }>;
  initialQuery?: string;
  initialDepartment?: "all" | ProductDepartmentKey;
}

export function ProductsManagerClient({
  initialProducts,
  brands,
  categories,
  initialQuery = "",
  initialDepartment = "all",
}: ProductsManagerClientProps) {
  const router = useRouter();
  const [products, setProducts] = useState<AdminProductRow[]>(initialProducts);
  const [departmentFilter, setDepartmentFilter] = useState<
    "all" | ProductDepartmentKey
  >(initialDepartment);
  const [query, setQuery] = useState(initialQuery);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    setDepartmentFilter(initialDepartment);
  }, [initialDepartment]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [brandFilter, setBrandFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "error" | "success";
    message: string;
  } | null>(null);

  const deptCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: products.length,
      "new-mowers": 0,
      "used-mowers": 0,
      "new-parts": 0,
      "used-parts": 0,
      engines: 0,
    };
    for (const p of products) {
      counts[p.department] = (counts[p.department] ?? 0) + 1;
    }
    return counts;
  }, [products]);

  const listTopRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (departmentFilter !== "all" && p.department !== departmentFilter) {
        return false;
      }
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (brandFilter !== "all" && p.brandId !== brandFilter) return false;
      if (categoryFilter !== "all" && p.categoryId !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.mpn?.toLowerCase().includes(q) ?? false) ||
        (p.brandName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [
    products,
    departmentFilter,
    query,
    statusFilter,
    brandFilter,
    categoryFilter,
  ]);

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
  }, [departmentFilter, query, statusFilter, brandFilter, categoryFilter, resetPage]);

  const allVisibleSelected =
    paginatedItems.length > 0 &&
    paginatedItems.every((p) => selectedIds.includes(p.id));

  const toggleSelectAll = () => {
    const pageIds = paginatedItems.map((p) => p.id);
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const togglePublish = async (row: AdminProductRow) => {
    const nextStatus: ProductStatus =
      row.status === "published" ? "draft" : "published";
    setBusyId(row.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/products/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          tone: "error",
          message: json.error ?? "Failed to update status.",
        });
        return;
      }
      setProducts((prev) =>
        prev.map((item) =>
          item.id === row.id ? { ...item, status: nextStatus } : item
        )
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (row: AdminProductRow) => {
    const ok = window.confirm(
      `Delete "${row.name}" (${row.sku}) permanently? Past order receipts remain intact.`
    );
    if (!ok) return;
    setBusyId(row.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/products/${row.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          tone: "error",
          message: json.error ?? "Failed to delete product.",
        });
        return;
      }
      setProducts((prev) => prev.filter((item) => item.id !== row.id));
      setSelectedIds((prev) => prev.filter((id) => id !== row.id));
      setFeedback({
        tone: "success",
        message: `Removed "${row.name}" from catalog.`,
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const runBulkStatus = async (nextStatus: ProductStatus) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    setFeedback(null);
    try {
      await Promise.all(
        selectedIds.map((id) =>
          fetch(`/api/admin/products/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: nextStatus }),
          })
        )
      );
      setProducts((prev) =>
        prev.map((p) =>
          selectedIds.includes(p.id) ? { ...p, status: nextStatus } : p
        )
      );
      setFeedback({
        tone: "success",
        message: `Updated ${selectedIds.length} product(s) to ${nextStatus}.`,
      });
      setSelectedIds([]);
      router.refresh();
    } finally {
      setBulkBusy(false);
    }
  };

  const runBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    const ok = window.confirm(
      `Permanently delete ${selectedIds.length} selected product(s)?`
    );
    if (!ok) return;
    setBulkBusy(true);
    setFeedback(null);
    try {
      await Promise.all(
        selectedIds.map((id) =>
          fetch(`/api/admin/products/${id}`, { method: "DELETE" })
        )
      );
      const removedCount = selectedIds.length;
      setProducts((prev) => prev.filter((p) => !selectedIds.includes(p.id)));
      setSelectedIds([]);
      setFeedback({
        tone: "success",
        message: `Deleted ${removedCount} product(s).`,
      });
      router.refresh();
    } finally {
      setBulkBusy(false);
    }
  };

  const hasActiveFilters =
    query.trim().length > 0 ||
    statusFilter !== "all" ||
    brandFilter !== "all" ||
    categoryFilter !== "all";

  return (
    <div className="flex flex-col gap-5">
      {/* Clean Page Header */}
      <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-headline text-[24px] font-bold tracking-[-0.02em] text-on-surface sm:text-[26px]">
            Products
          </h1>
          <p className="mt-0.5 font-body text-[13px] text-on-surface-variant">
            Manage mowers and OEM parts synced live to your storefront
            departments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              window.location.assign("/api/admin/products/csv?mode=export")
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-[12.5px] font-semibold text-on-surface shadow-xs transition-[transform,background-color] duration-150 hover:bg-surface-container active:scale-[0.97]"
          >
            <Download className="h-3.5 w-3.5 text-on-surface-variant" />
            <span>Export</span>
          </button>
          <Link
            href="/admin/products/import"
            className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-[12.5px] font-semibold text-on-surface shadow-xs transition-[transform,background-color] duration-150 hover:bg-surface-container active:scale-[0.97]"
          >
            <Upload className="h-3.5 w-3.5 text-on-surface-variant" />
            <span>Import CSV</span>
          </Link>
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-body text-[13px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.97]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Product</span>
          </Link>
        </div>
      </div>

      {/* Storefront 4-Department Tab Bar (Horizontally scrollable on mobile) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {DEPARTMENT_TABS.map((tab) => {
          const active = departmentFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setDepartmentFilter(tab.key);
                setSelectedIds([]);
              }}
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 font-body text-[13px] font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.98] ${
                active
                  ? "bg-primary text-white shadow-xs"
                  : "border border-outline-variant/90 bg-surface text-on-surface-variant hover:border-primary/40 hover:text-on-surface"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                  active
                    ? "bg-white/15 text-white"
                    : "bg-surface-container text-on-surface-variant"
                }`}
              >
                {deptCounts[tab.key] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-lg border px-4 py-3 font-body text-[13px] ${
            feedback.tone === "error"
              ? "border-error/30 bg-error-container text-on-error-container"
              : "border-primary/25 bg-primary-container text-on-primary-container"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {feedback.tone === "success" && (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            {feedback.message}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notice"
          >
            <X className="h-4 w-4 opacity-70 hover:opacity-100" />
          </button>
        </div>
      )}

      {/* Search & Filter Container + Bulk Actions Strip */}
      <div
        ref={listTopRef}
        className="overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)]"
      >
        <div className="grid grid-cols-1 gap-2.5 border-b border-outline-variant/80 p-3.5 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, SKU, MPN, or brand..."
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-[13.5px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </div>

          <div className="grid grid-cols-3 gap-2 md:col-span-7">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-outline-variant bg-surface px-2.5 py-2 font-body text-[12.5px] text-on-surface"
            >
              <option value="all">All Status</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>

            <select
              aria-label="Filter by brand"
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="rounded-lg border border-outline-variant bg-surface px-2.5 py-2 font-body text-[12.5px] text-on-surface"
            >
              <option value="all">All Brands</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-outline-variant bg-surface px-2.5 py-2 font-body text-[12.5px] text-on-surface"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active Bulk Selection Bar */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant bg-primary-container/50 px-4 py-2.5">
            <span className="font-body text-[13px] font-semibold text-on-primary-container">
              {selectedIds.length} selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => runBulkStatus("published")}
                className="rounded-md bg-primary px-3 py-1.5 font-body text-[12px] font-semibold text-white hover:bg-secondary disabled:opacity-50"
              >
                Publish Selected
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={() => runBulkStatus("draft")}
                className="rounded-md border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12px] font-semibold text-on-surface hover:bg-surface-container disabled:opacity-50"
              >
                Move to Draft
              </button>
              <button
                type="button"
                disabled={bulkBusy}
                onClick={runBulkDelete}
                className="rounded-md border border-error/30 bg-error-container px-3 py-1.5 font-body text-[12px] font-semibold text-error hover:bg-error hover:text-white disabled:opacity-50"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="ml-1 font-body text-[12px] text-on-surface-variant hover:text-on-surface"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Empty State */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <Package className="mb-3 h-8 w-8 text-on-surface-variant/45" />
            <p className="font-body text-[14.5px] font-semibold text-on-surface">
              No products found
            </p>
            <p className="mt-1 max-w-sm font-body text-[13px] text-on-surface-variant">
              {hasActiveFilters
                ? "Try clearing your search or switching department filters."
                : "Add your first product in this department to publish it live on the storefront."}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setStatusFilter("all");
                    setBrandFilter("all");
                    setCategoryFilter("all");
                  }}
                  className="rounded-lg border border-outline-variant px-4 py-2 font-body text-[13px] font-semibold text-on-surface hover:bg-surface-container"
                >
                  Clear Filters
                </button>
              )}
              <Link
                href="/admin/products/new"
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-body text-[13px] font-semibold text-white hover:bg-secondary"
              >
                <Plus className="h-4 w-4" />
                Add Product
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Mobile Product Cards (< md) — Zero Horizontal Scroll */}
            <div className="divide-y divide-outline-variant/70 md:hidden">
              {paginatedItems.map((row) => {
                const isLow = row.quantityOnHand <= row.reorderPoint;
                return (
                  <div key={row.id} className="flex flex-col gap-3 p-4">
                    <div className="flex items-start gap-3">
                      <Link
                        href={`/admin/products/${row.id}`}
                        className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low"
                      >
                        {row.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={row.imageUrl}
                            alt={row.name}
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/admin/products/${row.id}`}
                          className="line-clamp-2 font-body text-[13.5px] font-semibold leading-snug text-on-surface hover:text-primary"
                        >
                          {row.name}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-on-surface-variant">
                          <span>{row.sku}</span>
                          {row.brandName && <span>· {row.brandName}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-surface-container px-2 py-0.5 font-body text-[11px] font-semibold text-on-surface">
                          {DEPARTMENT_LABELS[row.department]}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                            row.quantityOnHand === 0
                              ? "bg-error-container text-error"
                              : isLow
                                ? "bg-amber-100 text-amber-900"
                                : "bg-surface-container-low text-on-surface-variant"
                          }`}
                        >
                          {row.quantityOnHand} in stock
                        </span>
                      </div>

                      <div className="font-mono text-[14px] font-bold tabular-nums text-on-surface">
                        {formatMoney(row.salePriceCents ?? row.priceCents)}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-outline-variant/60 pt-2.5">
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() => togglePublish(row)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-body text-[11.5px] font-semibold capitalize ${
                          row.status === "published"
                            ? "bg-primary-container text-on-primary-container"
                            : "bg-surface-container text-on-surface-variant"
                        }`}
                      >
                        {row.status === "published" ? (
                          <Eye className="h-3 w-3" />
                        ) : (
                          <EyeOff className="h-3 w-3" />
                        )}
                        {row.status}
                      </button>

                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/products/${row.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-outline-variant px-2.5 font-body text-[12px] font-medium text-on-surface-variant hover:text-on-surface"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          View
                        </Link>
                        <Link
                          href={`/admin/products/${row.id}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-surface-container px-2.5 font-body text-[12px] font-semibold text-primary"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={() => handleDelete(row)}
                          aria-label={`Delete ${row.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:border-error/40 hover:bg-error-container hover:text-error"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Data Table (>= md) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead className="border-b border-outline-variant/80 bg-surface-container-low/70 font-body text-[11.5px] font-semibold text-on-surface-variant">
                  <tr>
                    <th className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label="Select all visible products"
                        checked={allVisibleSelected}
                        onChange={toggleSelectAll}
                        className="rounded border-outline text-primary focus:ring-primary"
                      />
                    </th>
                    <th className="px-3 py-3">Product</th>
                    <th className="px-3 py-3">Department &amp; Brand</th>
                    <th className="px-3 py-3 text-right">Price</th>
                    <th className="px-3 py-3 text-right">Stock</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/65 font-body text-[13px]">
                  {paginatedItems.map((row) => {
                    const isLow = row.quantityOnHand <= row.reorderPoint;
                    const checked = selectedIds.includes(row.id);
                    return (
                      <tr
                        key={row.id}
                        className={`transition-colors ${
                          checked
                            ? "bg-primary-container/25"
                            : "hover:bg-surface-container-low/65"
                        }`}
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label={`Select ${row.name}`}
                            checked={checked}
                            onChange={() => toggleSelectOne(row.id)}
                            className="rounded border-outline text-primary focus:ring-primary"
                          />
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-3">
                            <Link
                              href={`/admin/products/${row.id}`}
                              className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low"
                            >
                              {row.imageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={row.imageUrl}
                                  alt={row.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : null}
                            </Link>
                            <div className="min-w-0">
                              <Link
                                href={`/admin/products/${row.id}`}
                                className="line-clamp-1 font-medium text-on-surface hover:text-primary"
                              >
                                {row.name}
                              </Link>
                              <div className="font-mono text-[11px] text-on-surface-variant">
                                {row.sku}
                                {row.mpn ? ` · MPN ${row.mpn}` : ""}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-md bg-surface-container px-2 py-0.5 text-[11px] font-semibold text-on-surface">
                              {DEPARTMENT_LABELS[row.department]}
                            </span>
                            <span className="font-medium text-on-surface">
                              {row.brandName ?? "—"}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11.5px] text-on-surface-variant">
                            {row.categoryName ?? "Uncategorized"}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums">
                          {row.salePriceCents != null ? (
                            <div className="flex flex-col items-end">
                              <span className="font-semibold text-primary">
                                {formatMoney(row.salePriceCents)}
                              </span>
                              <span className="text-[11px] text-on-surface-variant line-through">
                                {formatMoney(row.priceCents)}
                              </span>
                            </div>
                          ) : (
                            <span className="font-semibold text-on-surface">
                              {formatMoney(row.priceCents)}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                              row.quantityOnHand === 0
                                ? "bg-error-container text-error"
                                : isLow
                                  ? "bg-amber-100 text-amber-900"
                                  : "text-on-surface"
                            }`}
                          >
                            {row.quantityOnHand}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            onClick={() => togglePublish(row)}
                            title="Toggle Published / Draft"
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold capitalize transition-colors disabled:opacity-50 ${
                              row.status === "published"
                                ? "bg-primary-container text-on-primary-container hover:bg-primary hover:text-white"
                                : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                            }`}
                          >
                            {row.status === "published" ? (
                              <Eye className="h-3 w-3" />
                            ) : (
                              <EyeOff className="h-3 w-3" />
                            )}
                            {row.status}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              href={`/products/${row.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`View ${row.name} on storefront`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                            <Link
                              href={`/admin/products/${row.id}`}
                              aria-label={`Edit ${row.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant transition-colors hover:border-primary/40 hover:bg-primary-container/40 hover:text-primary"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Link>
                            <button
                              type="button"
                              disabled={busyId === row.id}
                              onClick={() => handleDelete(row)}
                              aria-label={`Delete ${row.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant transition-colors hover:border-error/40 hover:bg-error-container hover:text-error disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="border-t border-outline-variant/80 px-4 py-3">
              <PaginationBar
                page={page}
                totalPages={totalPages}
                totalItems={totalItems}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                pageSizeOptions={[25, 50, 100]}
                itemLabel="products"
                scrollTargetRef={listTopRef}
                alwaysShow
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
