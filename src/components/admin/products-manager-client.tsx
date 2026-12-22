"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  PlusSquare,
  Upload,
  Download,
  ExternalLink,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
} from "lucide-react";
import { formatMoney } from "@/lib/utils";
import type { ProductCondition, ProductStatus } from "@/types/database";

export interface AdminProductRow {
  id: string;
  sku: string;
  mpn: string | null;
  name: string;
  slug: string;
  brandId: string | null;
  brandName: string | null;
  categoryId: string | null;
  categoryName: string | null;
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

interface ProductsManagerClientProps {
  initialProducts: AdminProductRow[];
  brands: Array<{ id: string; name: string }>;
  categories: Array<{ id: string; name: string }>;
  initialQuery?: string;
}

export function ProductsManagerClient({
  initialProducts,
  brands,
  categories,
  initialQuery = "",
}: ProductsManagerClientProps) {
  const router = useRouter();
  const [products, setProducts] = useState<AdminProductRow[]>(initialProducts);
  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [conditionFilter, setConditionFilter] = useState<string>("all");
  const [brandFilter, setBrandFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (conditionFilter !== "all" && p.condition !== conditionFilter)
        return false;
      if (brandFilter !== "all" && p.brandId !== brandFilter) return false;
      if (categoryFilter !== "all" && p.categoryId !== categoryFilter)
        return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.mpn?.toLowerCase().includes(q) ?? false) ||
        (p.brandName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [products, query, statusFilter, conditionFilter, brandFilter, categoryFilter]);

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
        setFeedback(json.error ?? "Failed to update status.");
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
      `Delete "${row.name}" (${row.sku}) permanently? Past order line snapshots are preserved, but the catalog listing will be removed.`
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
        setFeedback(json.error ?? "Failed to delete product.");
        return;
      }
      setProducts((prev) => prev.filter((item) => item.id !== row.id));
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="font-label text-label-sm uppercase tracking-wider text-primary">
            Catalog Management
          </span>
          <h1 className="mt-0.5 font-headline text-headline-lg text-on-surface">
            Products ({filtered.length})
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              window.location.assign("/api/admin/products/csv?mode=export")
            }
            className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface px-3.5 py-2 font-label text-label-md text-on-surface hover:bg-surface-container"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <Link
            href="/admin/products/import"
            className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface px-3.5 py-2 font-label text-label-md text-on-surface hover:bg-surface-container"
          >
            <Upload className="h-4 w-4" />
            Bulk Import
          </Link>
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary hover:bg-secondary"
          >
            <PlusSquare className="h-4 w-4" />
            Add Product
          </Link>
        </div>
      </div>

      {feedback && (
        <div className="rounded border border-error/30 bg-error-container px-4 py-3 font-body text-body-sm text-on-error-container">
          {feedback}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="grid grid-cols-1 gap-3 rounded border border-outline-variant bg-surface p-4 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, SKU, MPN, or brand..."
            className="w-full rounded border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-body-md text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded border border-outline-variant bg-surface py-2 px-3 font-body text-body-sm text-on-surface md:col-span-2"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>

        <select
          aria-label="Filter by condition"
          value={conditionFilter}
          onChange={(e) => setConditionFilter(e.target.value)}
          className="rounded border border-outline-variant bg-surface py-2 px-3 font-body text-body-sm text-on-surface md:col-span-2"
        >
          <option value="all">All Conditions</option>
          <option value="new">New</option>
          <option value="used">Used</option>
          <option value="refurbished">Refurbished</option>
        </select>

        <select
          aria-label="Filter by brand"
          value={brandFilter}
          onChange={(e) => setBrandFilter(e.target.value)}
          className="rounded border border-outline-variant bg-surface py-2 px-3 font-body text-body-sm text-on-surface md:col-span-2"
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
          className="rounded border border-outline-variant bg-surface py-2 px-3 font-body text-body-sm text-on-surface md:col-span-2"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Products Table */}
      <div className="overflow-hidden rounded border border-outline-variant bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-outline-variant bg-surface-container-low font-label text-[11px] uppercase tracking-wider text-on-surface-variant">
              <tr>
                <th className="px-4 py-3">Product / SKU</th>
                <th className="px-4 py-3">Brand &amp; Category</th>
                <th className="px-4 py-3">Condition</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant font-body text-body-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-on-surface-variant"
                  >
                    No products match your current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => {
                  const isLow = row.quantityOnHand <= row.reorderPoint;
                  return (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-surface-container-low"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded border border-outline-variant bg-surface-container-low">
                            {row.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={row.imageUrl}
                                alt={row.name}
                                className="h-full w-full object-cover"
                              />
                            ) : null}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/admin/products/${row.id}`}
                              className="line-clamp-1 font-title text-title-sm text-on-surface hover:text-primary"
                            >
                              {row.name}
                            </Link>
                            <div className="font-mono text-[11px] text-on-surface-variant">
                              SKU: {row.sku}
                              {row.mpn ? ` · MPN: ${row.mpn}` : ""}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-on-surface">
                          {row.brandName ?? "—"}
                        </div>
                        <div className="text-on-surface-variant">
                          {row.categoryName ?? "Uncategorized"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-surface-container px-2 py-0.5 font-label text-[11px] uppercase text-on-surface">
                          {row.condition}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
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
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        <span
                          className={`rounded px-2 py-0.5 text-[12px] ${
                            row.quantityOnHand === 0
                              ? "bg-error-container text-error"
                              : isLow
                                ? "bg-accent-container text-on-accent-container"
                                : "text-on-surface"
                          }`}
                        >
                          {row.quantityOnHand}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={() => togglePublish(row)}
                          title="Click to toggle Published / Draft"
                          className={`inline-flex items-center gap-1 rounded px-2 py-1 font-label text-[11px] uppercase transition-colors disabled:opacity-50 ${
                            row.status === "published"
                              ? "bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary"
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
                            className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          <Link
                            href={`/admin/products/${row.id}`}
                            aria-label={`Edit ${row.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-primary"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            onClick={() => handleDelete(row)}
                            aria-label={`Delete ${row.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:border-error/40 hover:bg-error-container hover:text-error disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
