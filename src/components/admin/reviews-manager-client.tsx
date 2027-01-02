"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  X,
  Trash2,
  Star,
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  MessageSquareHeart,
  ExternalLink,
  Loader2,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  FilterX,
  AlertTriangle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui";
import type { ReviewStatus } from "@/types/database";

export interface AdminReviewRow {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  productSlug: string | null;
  authorName: string;
  rating: number;
  title: string | null;
  body: string;
  isVerifiedPurchase: boolean;
  status: ReviewStatus;
  rejectionReason: string | null;
  experienceDate: string | null;
  moderatedAt: string | null;
  createdAt: string;
}

export interface AdminReviewStats {
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  totalCount: number;
  averageApprovedRating: number | null;
}

export interface AdminReviewPagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface AdminReviewProductOption {
  id: string;
  name: string;
  sku: string;
}

const REJECTION_PRESETS = [
  "Spam or promotional content",
  "Profanity or abusive language",
  "Duplicate submission",
  "Unrelated to this product",
];

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function truncateExcerpt(text: string, maxLen = 130): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen).trimEnd()}…`;
}

export function ReviewsManagerClient({
  initialReviews,
  initialStats,
  initialPagination,
  products,
}: {
  initialReviews: AdminReviewRow[];
  initialStats: AdminReviewStats;
  initialPagination: AdminReviewPagination;
  products: AdminReviewProductOption[];
}) {
  const router = useRouter();
  const isFirstMount = useRef(true);

  const [reviews, setReviews] = useState<AdminReviewRow[]>(initialReviews);
  const [stats, setStats] = useState<AdminReviewStats>(initialStats);
  const [pagination, setPagination] =
    useState<AdminReviewPagination>(initialPagination);

  // Filter state
  const [statusFilter, setStatusFilter] = useState<"all" | ReviewStatus>("all");
  const [ratingFilter, setRatingFilter] = useState<string>("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [productFilter, setProductFilter] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");
  const [page, setPage] = useState<number>(initialPagination.page);
  const [pageSize, setPageSize] = useState<number>(initialPagination.pageSize);

  // Selection & UI state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [toast, setToast] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);

  // Modals state
  const [rejectModal, setRejectModal] = useState<{
    mode: "single" | "bulk";
    targetRow?: AdminReviewRow;
    ids: string[];
  } | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<AdminReviewRow | null>(null);
  const [detailTarget, setDetailTarget] = useState<AdminReviewRow | null>(null);

  const showToast = useCallback(
    (message: string, tone: "success" | "error" = "success") => {
      setToast({ message, tone });
      setTimeout(() => {
        setToast((curr) => (curr?.message === message ? null : curr));
      }, 3800);
    },
    []
  );

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 260);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch reviews from /api/admin/reviews whenever filters or pagination change
  const fetchReviews = useCallback(
    async (opts?: { pageOverride?: number }) => {
      const targetPage = opts?.pageOverride ?? page;
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (statusFilter !== "all") params.set("status", statusFilter);
        if (ratingFilter !== "all") params.set("rating", ratingFilter);
        if (verifiedOnly) params.set("verifiedOnly", "true");
        if (productFilter !== "all") params.set("productId", productFilter);
        if (dateFrom) params.set("dateFrom", dateFrom);
        if (dateTo) params.set("dateTo", dateTo);
        if (debouncedQuery) params.set("q", debouncedQuery);
        params.set("page", String(targetPage));
        params.set("pageSize", String(pageSize));

        const res = await fetch(`/api/admin/reviews?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          const errJson = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          showToast(errJson.error ?? "Failed to load reviews.", "error");
          return;
        }
        const json = (await res.json()) as {
          reviews: AdminReviewRow[];
          pagination: AdminReviewPagination;
          stats: AdminReviewStats;
        };
        setReviews(json.reviews);
        setPagination(json.pagination);
        setStats(json.stats);
        setSelectedIds(new Set());
      } catch {
        showToast("Network error while loading reviews.", "error");
      } finally {
        setLoading(false);
      }
    },
    [
      page,
      pageSize,
      statusFilter,
      ratingFilter,
      verifiedOnly,
      productFilter,
      dateFrom,
      dateTo,
      debouncedQuery,
      showToast,
    ]
  );

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    void fetchReviews();
  }, [fetchReviews]);

  const hasActiveFilters =
    statusFilter !== "all" ||
    ratingFilter !== "all" ||
    verifiedOnly ||
    productFilter !== "all" ||
    Boolean(dateFrom) ||
    Boolean(dateTo) ||
    Boolean(searchInput.trim());

  const resetFilters = () => {
    setStatusFilter("all");
    setRatingFilter("all");
    setVerifiedOnly(false);
    setProductFilter("all");
    setDateFrom("");
    setDateTo("");
    setSearchInput("");
    setDebouncedQuery("");
    setPage(1);
  };

  // Selection helpers
  const allVisibleSelected =
    reviews.length > 0 && reviews.every((r) => selectedIds.has(r.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(reviews.map((r) => r.id)));
    }
  };

  const toggleRowSelection = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Single row Approve / Reject via PATCH /api/admin/reviews/[id]
  const moderateSingle = async (
    row: AdminReviewRow,
    status: "approved" | "rejected",
    reason?: string
  ) => {
    setBusyId(row.id);
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(row.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          ...(status === "rejected" ? { reason: reason?.trim() || null } : {}),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showToast(json.error ?? "Could not update review status.", "error");
        return false;
      }
      showToast(
        status === "approved"
          ? `Review by ${row.authorName} approved and now live on the storefront.`
          : `Review by ${row.authorName} rejected and hidden from the storefront.`
      );
      if (detailTarget?.id === row.id) {
        setDetailTarget((prev) =>
          prev
            ? {
                ...prev,
                status,
                rejectionReason:
                  status === "rejected" ? reason?.trim() || null : null,
              }
            : null
        );
      }
      await fetchReviews();
      router.refresh();
      return true;
    } finally {
      setBusyId(null);
    }
  };

  // Bulk Approve / Reject via PATCH /api/admin/reviews
  const moderateBulk = async (
    ids: string[],
    status: "approved" | "rejected",
    reason?: string
  ) => {
    if (ids.length === 0) return false;
    setBulkBusy(true);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids,
          status,
          ...(status === "rejected" ? { reason: reason?.trim() || null } : {}),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        updatedCount?: number;
      };
      if (!res.ok) {
        showToast(json.error ?? "Bulk moderation failed.", "error");
        return false;
      }
      const count = json.updatedCount ?? ids.length;
      showToast(
        status === "approved"
          ? `Approved ${count} ${count === 1 ? "review" : "reviews"}.`
          : `Rejected ${count} ${count === 1 ? "review" : "reviews"}.`
      );
      setSelectedIds(new Set());
      await fetchReviews();
      router.refresh();
      return true;
    } finally {
      setBulkBusy(false);
    }
  };

  // Permanent delete via DELETE /api/admin/reviews/[id]
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const row = deleteTarget;
    setBusyId(row.id);
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(row.id)}`, {
        method: "DELETE",
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showToast(json.error ?? "Could not delete review.", "error");
        return;
      }
      setDeleteTarget(null);
      if (detailTarget?.id === row.id) setDetailTarget(null);
      showToast(`Review by ${row.authorName} permanently deleted.`);
      await fetchReviews();
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const openSingleReject = (row: AdminReviewRow) => {
    setRejectReason(row.rejectionReason ?? "");
    setRejectModal({ mode: "single", targetRow: row, ids: [row.id] });
  };

  const openBulkReject = () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setRejectReason("");
    setRejectModal({ mode: "bulk", ids });
  };

  const handleConfirmReject = async () => {
    if (!rejectModal) return;
    const ok =
      rejectModal.mode === "single" && rejectModal.targetRow
        ? await moderateSingle(rejectModal.targetRow, "rejected", rejectReason)
        : await moderateBulk(rejectModal.ids, "rejected", rejectReason);

    if (ok) {
      setRejectModal(null);
      setRejectReason("");
    }
  };

  const rangeStart =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1;
  const rangeEnd = Math.min(
    pagination.total,
    pagination.page * pagination.pageSize
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-headline text-[24px] font-bold tracking-[-0.02em] text-on-surface sm:text-[28px]">
            Customer Reviews Moderation
          </h1>
          <p className="mt-1 font-body text-[13.5px] text-on-surface-variant">
            Review, approve, reject, or permanently delete customer product
            reviews. Approved reviews appear immediately on product pages.
          </p>
        </div>
        {loading && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container px-3 py-1 font-body text-[12px] text-on-surface-variant">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
            Syncing…
          </span>
        )}
      </div>

      {/* Feedback Toast */}
      {toast && (
        <div
          role="status"
          className={`flex items-center justify-between gap-2 rounded-lg border px-4 py-2.5 font-body text-[13px] font-medium ${
            toast.tone === "error"
              ? "border-error/25 bg-error-container text-on-error-container"
              : "border-primary/25 bg-primary-container text-on-primary-container"
          }`}
        >
          <span className="flex items-center gap-2">
            {toast.tone === "error" ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            {toast.message}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Stats Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <button
          type="button"
          onClick={() => {
            setStatusFilter(statusFilter === "pending" ? "all" : "pending");
            setPage(1);
          }}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] active:scale-[0.99] sm:p-5 ${
            statusFilter === "pending"
              ? "border-amber-500 ring-1 ring-amber-400/30"
              : "border-outline-variant/90 hover:border-amber-400"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Pending
            </span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-amber-700 sm:text-[30px]">
            {stats.pendingCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Awaiting moderation
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter(statusFilter === "approved" ? "all" : "approved");
            setPage(1);
          }}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] active:scale-[0.99] sm:p-5 ${
            statusFilter === "approved"
              ? "border-emerald-600 ring-1 ring-emerald-500/30"
              : "border-outline-variant/90 hover:border-emerald-500"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Approved
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {stats.approvedCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Publicly visible
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter(statusFilter === "rejected" ? "all" : "rejected");
            setPage(1);
          }}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] active:scale-[0.99] sm:p-5 ${
            statusFilter === "rejected"
              ? "border-error ring-1 ring-error/25"
              : "border-outline-variant/90 hover:border-error/40"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Rejected
            </span>
            <XCircle className="h-4 w-4 text-error" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {stats.rejectedCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Hidden from storefront
          </p>
        </button>

        <div className="flex flex-col justify-between rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Approved Average
            </span>
            <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {stats.averageApprovedRating !== null
              ? stats.averageApprovedRating.toFixed(1)
              : "—"}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Out of 5.0 stars
          </p>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
        {/* Row 1: Search + Status Pills */}
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search reviewer name, review text, title, or product..."
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-[13.5px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["all", "pending", "approved", "rejected"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setStatusFilter(s);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 font-body text-[12.5px] font-semibold capitalize transition-colors ${
                  statusFilter === s
                    ? "bg-charcoal text-white"
                    : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Row 2: Rating, Product, Date Range, Verified-Only */}
        <div className="grid grid-cols-1 gap-2.5 border-t border-outline-variant/60 pt-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-2">
            <label className="sr-only" htmlFor="admin-reviews-rating-filter">
              Filter by rating
            </label>
            <select
              id="admin-reviews-rating-filter"
              value={ratingFilter}
              onChange={(e) => {
                setRatingFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-1.5 pl-2.5 pr-8 font-body text-[12.5px] text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="all">All ratings</option>
              <option value="5">5 stars</option>
              <option value="4">4 stars</option>
              <option value="3">3 stars</option>
              <option value="2">2 stars</option>
              <option value="1">1 star</option>
            </select>
          </div>

          <div className="lg:col-span-3">
            <label className="sr-only" htmlFor="admin-reviews-product-filter">
              Filter by product
            </label>
            <select
              id="admin-reviews-product-filter"
              value={productFilter}
              onChange={(e) => {
                setProductFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-1.5 pl-2.5 pr-8 font-body text-[12.5px] text-on-surface focus:border-primary focus:outline-none"
            >
              <option value="all">All products</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 lg:col-span-4">
            <input
              type="date"
              aria-label="Submitted from date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1.5 font-body text-[12.5px] text-on-surface focus:border-primary focus:outline-none"
            />
            <span className="font-body text-[12px] text-muted-text">to</span>
            <input
              type="date"
              aria-label="Submitted to date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1.5 font-body text-[12.5px] text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 lg:col-span-3 lg:justify-end">
            <label className="inline-flex cursor-pointer items-center gap-2 select-none font-body text-[12.5px] font-medium text-on-surface">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => {
                  setVerifiedOnly(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary"
              />
              <span>Verified only</span>
            </label>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-lg border border-outline-variant px-2.5 py-1.5 font-body text-[12px] font-medium text-on-surface-variant hover:border-primary hover:text-primary"
              >
                <FilterX className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bulk Action Strip */}
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary-container/60 px-4 py-3">
          <span className="font-body text-[13px] font-semibold text-on-primary-container">
            {selectedIds.size}{" "}
            {selectedIds.size === 1 ? "review" : "reviews"} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() =>
                moderateBulk(Array.from(selectedIds), "approved")
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 font-body text-[12.5px] font-semibold text-on-primary hover:bg-secondary disabled:opacity-50"
            >
              {bulkBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              Approve Selected
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={openBulkReject}
              className="inline-flex items-center gap-1.5 rounded-lg border border-error/40 bg-surface px-3.5 py-1.5 font-body text-[12.5px] font-semibold text-error hover:bg-error-container disabled:opacity-50"
            >
              <X className="h-3.5 w-3.5" />
              Reject Selected
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => setSelectedIds(new Set())}
              className="rounded-lg px-2.5 py-1.5 font-body text-[12px] text-on-surface-variant hover:text-on-surface"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Reviews Table / Empty State */}
      {reviews.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-outline-variant/90 bg-surface px-6 py-16 text-center">
          <MessageSquareHeart className="h-9 w-9 text-on-surface-variant/35" />
          <p className="mt-3 font-headline text-[16px] font-semibold text-on-surface">
            {hasActiveFilters
              ? "No reviews match your filters"
              : "No customer reviews submitted yet"}
          </p>
          <p className="mt-1 max-w-sm font-body text-[13px] text-on-surface-variant">
            {hasActiveFilters
              ? "Try broadening your date range, search text, or status filters."
              : "Customer reviews submitted from product pages will appear here in pending status for approval."}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-lg border border-outline-variant px-3.5 py-1.5 font-body text-[12.5px] font-semibold text-on-surface hover:border-primary hover:text-primary"
            >
              Clear all filters
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low/80 font-label text-[11.5px] uppercase tracking-wider text-on-surface-variant">
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all reviews on this page"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAll}
                      className="h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary"
                    />
                  </th>
                  <th className="px-3 py-3">Product</th>
                  <th className="px-3 py-3">Reviewer</th>
                  <th className="px-3 py-3">Rating</th>
                  <th className="px-3 py-3">Title &amp; Excerpt</th>
                  <th className="px-3 py-3">Verified</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Submitted</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/70 font-body text-[13px]">
                {reviews.map((r) => {
                  const busy = busyId === r.id || bulkBusy;
                  const checked = selectedIds.has(r.id);

                  return (
                    <tr
                      key={r.id}
                      className={`align-top transition-colors ${
                        checked
                          ? "bg-primary-container/25"
                          : "hover:bg-surface-container-low/50"
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          aria-label={`Select review by ${r.authorName}`}
                          checked={checked}
                          onChange={() => toggleRowSelection(r.id)}
                          className="mt-0.5 h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary"
                        />
                      </td>

                      {/* Product */}
                      <td className="max-w-[190px] px-3 py-3.5">
                        {r.productSlug ? (
                          <Link
                            href={`/products/${r.productSlug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-start gap-1 font-semibold text-primary hover:underline"
                          >
                            <span className="line-clamp-2">{r.productName}</span>
                            <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" />
                          </Link>
                        ) : (
                          <span className="line-clamp-2 font-semibold text-on-surface">
                            {r.productName}
                          </span>
                        )}
                        <div className="mt-0.5 font-mono text-[11px] text-muted-text">
                          {r.productSku}
                        </div>
                      </td>

                      {/* Reviewer */}
                      <td className="max-w-[140px] px-3 py-3.5">
                        <span className="font-medium text-on-surface break-words">
                          {r.authorName}
                        </span>
                      </td>

                      {/* Rating */}
                      <td className="whitespace-nowrap px-3 py-3.5">
                        <div className="inline-flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3.5 w-3.5 ${
                                i < r.rating
                                  ? "fill-amber-400 text-amber-500"
                                  : "text-outline/30"
                              }`}
                            />
                          ))}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-muted-text">
                          {r.rating}.0 / 5
                        </div>
                      </td>

                      {/* Title & Body Excerpt */}
                      <td className="max-w-[300px] px-3 py-3.5">
                        {r.title && (
                          <p className="font-headline text-[13.5px] font-semibold text-on-surface">
                            {r.title}
                          </p>
                        )}
                        <p className="mt-0.5 text-[12.5px] leading-relaxed text-on-surface-variant">
                          {truncateExcerpt(r.body, 130)}
                        </p>
                        {r.status === "rejected" && r.rejectionReason && (
                          <p className="mt-1.5 rounded bg-error-container/70 px-2 py-1 text-[11.5px] text-on-error-container">
                            <strong>Reason:</strong> {r.rejectionReason}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => setDetailTarget(r)}
                          className="mt-1 inline-flex items-center gap-1 font-label text-[11.5px] text-primary hover:underline"
                        >
                          <Eye className="h-3 w-3" />
                          Inspect full review
                        </button>
                      </td>

                      {/* Verified */}
                      <td className="whitespace-nowrap px-3 py-3.5">
                        {r.isVerifiedPurchase ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary-container px-2 py-0.5 font-label text-[11px] text-on-primary-container">
                            <BadgeCheck className="h-3 w-3 shrink-0" />
                            Verified
                          </span>
                        ) : (
                          <span className="rounded-full bg-surface-container-low px-2 py-0.5 font-body text-[11px] text-muted-text">
                            Unverified
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="whitespace-nowrap px-3 py-3.5">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 font-body text-[11.5px] font-semibold capitalize ${
                            r.status === "approved"
                              ? "bg-emerald-50 text-emerald-800"
                              : r.status === "rejected"
                                ? "bg-error-container text-error"
                                : "bg-amber-100 text-amber-900"
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>

                      {/* Submitted Date */}
                      <td className="whitespace-nowrap px-3 py-3.5 font-mono text-[11.5px] text-on-surface-variant">
                        {formatDate(r.createdAt)}
                      </td>

                      {/* Actions */}
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {r.status !== "approved" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => moderateSingle(r, "approved")}
                              title="Approve review"
                              className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 font-body text-[12px] font-semibold text-on-primary hover:bg-secondary disabled:opacity-50"
                            >
                              {busyId === r.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Check className="h-3.5 w-3.5" />
                              )}
                              Approve
                            </button>
                          )}
                          {r.status !== "rejected" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => openSingleReject(r)}
                              title="Reject review"
                              className="inline-flex items-center gap-1 rounded-lg border border-outline-variant bg-surface px-2.5 py-1.5 font-body text-[12px] font-semibold text-on-surface hover:border-error hover:text-error disabled:opacity-50"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setDeleteTarget(r)}
                            aria-label={`Delete review by ${r.authorName}`}
                            title="Delete permanently"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:border-error/40 hover:bg-error-container hover:text-error disabled:opacity-40"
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

          {/* Mobile Card List */}
          <div className="divide-y divide-outline-variant/80 lg:hidden">
            {reviews.map((r) => {
              const busy = busyId === r.id || bulkBusy;
              const checked = selectedIds.has(r.id);

              return (
                <div
                  key={r.id}
                  className={`flex flex-col gap-3 p-4 ${
                    checked ? "bg-primary-container/25" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        aria-label={`Select review by ${r.authorName}`}
                        checked={checked}
                        onChange={() => toggleRowSelection(r.id)}
                        className="mt-1 h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-title text-[14px] font-semibold text-on-surface">
                            {r.authorName}
                          </span>
                          {r.isVerifiedPurchase && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-primary-container px-2 py-0.5 font-label text-[10.5px] text-on-primary-container">
                              <BadgeCheck className="h-3 w-3" />
                              Verified
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-[11px] text-muted-text">
                          {formatDate(r.createdAt)} · {r.productName}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 font-body text-[11px] font-semibold capitalize ${
                        r.status === "approved"
                          ? "bg-emerald-50 text-emerald-800"
                          : r.status === "rejected"
                            ? "bg-error-container text-error"
                            : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < r.rating
                            ? "fill-amber-400 text-amber-500"
                            : "text-outline/30"
                        }`}
                      />
                    ))}
                    <span className="ml-1 font-mono text-[11px] text-muted-text">
                      {r.rating}/5
                    </span>
                  </div>

                  {r.title && (
                    <h3 className="font-headline text-[14px] font-bold text-on-surface">
                      {r.title}
                    </h3>
                  )}
                  <p className="font-body text-[13px] text-on-surface-variant">
                    {truncateExcerpt(r.body, 180)}
                  </p>
                  {r.status === "rejected" && r.rejectionReason && (
                    <p className="rounded bg-error-container/70 px-2.5 py-1.5 font-body text-[12px] text-on-error-container">
                      <strong>Rejection reason:</strong> {r.rejectionReason}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setDetailTarget(r)}
                      className="inline-flex items-center gap-1 rounded-lg border border-outline-variant px-2.5 py-1.5 font-body text-[12px] text-on-surface-variant"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Full
                    </button>
                    {r.status !== "approved" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => moderateSingle(r, "approved")}
                        className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 font-body text-[12px] font-semibold text-on-primary disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve
                      </button>
                    )}
                    {r.status !== "rejected" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => openSingleReject(r)}
                        className="inline-flex items-center gap-1 rounded-lg border border-outline-variant px-3 py-1.5 font-body text-[12px] font-semibold text-on-surface disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setDeleteTarget(r)}
                      aria-label={`Delete review by ${r.authorName}`}
                      className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:border-error/40 hover:text-error disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant bg-surface-container-low/60 px-4 py-3 font-body text-[12.5px] text-on-surface-variant">
            <div className="flex items-center gap-3">
              <span>
                Showing{" "}
                <strong className="text-on-surface tabular-nums">
                  {rangeStart}–{rangeEnd}
                </strong>{" "}
                of{" "}
                <strong className="text-on-surface tabular-nums">
                  {pagination.total}
                </strong>
              </span>
              <select
                aria-label="Rows per page"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded border border-outline-variant bg-surface py-1 pl-2 pr-7 text-[12px] text-on-surface"
              >
                <option value={10}>10 / page</option>
                <option value={20}>20 / page</option>
                <option value={50}>50 / page</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={pagination.page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-outline-variant bg-surface px-2.5 py-1.5 font-medium text-on-surface hover:border-primary disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <span className="px-2 font-mono text-[12px] tabular-nums">
                Page {pagination.page} / {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages || loading}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-outline-variant bg-surface px-2.5 py-1.5 font-medium text-on-surface hover:border-primary disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Dialog (Single or Bulk) */}
      <Dialog
        open={Boolean(rejectModal)}
        onOpenChange={(open) => {
          if (!open) {
            setRejectModal(null);
            setRejectReason("");
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {rejectModal?.mode === "bulk"
                ? `Reject ${rejectModal.ids.length} Selected Reviews`
                : `Reject Review by ${rejectModal?.targetRow?.authorName ?? ""}`}
            </DialogTitle>
            <DialogDescription>
              Rejected reviews are hidden from the public storefront. Optionally
              record an internal moderation reason below.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 flex flex-col gap-3">
            <div className="flex flex-wrap gap-1.5">
              {REJECTION_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setRejectReason(preset)}
                  className="rounded-full border border-outline-variant bg-surface-container-low px-2.5 py-1 font-body text-[11.5px] text-on-surface-variant hover:border-primary hover:text-primary"
                >
                  {preset}
                </button>
              ))}
            </div>

            <div>
              <label
                htmlFor="reject-reason-textarea"
                className="mb-1 block font-label text-label-sm text-on-surface"
              >
                Rejection reason (Optional)
              </label>
              <textarea
                id="reject-reason-textarea"
                rows={3}
                maxLength={1000}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Contains profanity, spam links, or off-topic content..."
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[13px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
              />
            </div>

            <div className="mt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setRejectModal(null);
                  setRejectReason("");
                }}
                className="rounded-lg border border-outline-variant px-3.5 py-2 font-body text-[13px] font-medium text-on-surface hover:bg-surface-container-low"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(busyId) || bulkBusy}
                onClick={handleConfirmReject}
                className="inline-flex items-center gap-1.5 rounded-lg bg-error px-4 py-2 font-body text-[13px] font-semibold text-on-error hover:opacity-90 disabled:opacity-50"
              >
                {(Boolean(busyId) || bulkBusy) && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                Confirm Reject
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Permanent Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-error">
              Permanently Delete Review?
            </DialogTitle>
            <DialogDescription>
              This action cannot be undone. The review by{" "}
              <strong className="text-on-surface">
                {deleteTarget?.authorName}
              </strong>{" "}
              for{" "}
              <strong className="text-on-surface">
                {deleteTarget?.productName}
              </strong>{" "}
              will be permanently removed from the database.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="rounded-lg border border-outline-variant px-3.5 py-2 font-body text-[13px] font-medium text-on-surface hover:bg-surface-container-low"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busyId === deleteTarget?.id}
              onClick={confirmDelete}
              className="inline-flex items-center gap-1.5 rounded-lg bg-error px-4 py-2 font-body text-[13px] font-semibold text-on-error hover:opacity-90 disabled:opacity-50"
            >
              {busyId === deleteTarget?.id && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              Delete Permanently
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Full Review Inspection Dialog */}
      <Dialog
        open={Boolean(detailTarget)}
        onOpenChange={(open) => {
          if (!open) setDetailTarget(null);
        }}
      >
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          {detailTarget && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {detailTarget.title || "Customer Review"}
                </DialogTitle>
                <DialogDescription>
                  {detailTarget.productName} ({detailTarget.productSku}) ·
                  Submitted by {detailTarget.authorName} on{" "}
                  {formatDate(detailTarget.createdAt)}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < detailTarget.rating
                            ? "fill-amber-400 text-amber-500"
                            : "text-outline/30"
                        }`}
                      />
                    ))}
                  </span>
                  <span className="rounded-md bg-surface-container px-2 py-0.5 font-body text-[11.5px] font-semibold capitalize text-on-surface">
                    {detailTarget.status}
                  </span>
                  {detailTarget.isVerifiedPurchase && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary-container px-2 py-0.5 font-label text-[11px] text-on-primary-container">
                      <BadgeCheck className="h-3 w-3" />
                      Verified Purchase
                    </span>
                  )}
                  {detailTarget.experienceDate && (
                    <span className="font-mono text-[11.5px] text-muted-text">
                      Experience: {detailTarget.experienceDate}
                    </span>
                  )}
                </div>

                <div className="rounded-lg border border-outline-variant bg-surface-container-low p-4 font-body text-[13.5px] leading-relaxed whitespace-pre-line text-on-surface">
                  {detailTarget.body}
                </div>

                {detailTarget.rejectionReason && (
                  <div className="rounded-lg border border-error/25 bg-error-container p-3 font-body text-[12.5px] text-on-error-container">
                    <strong>Rejection reason:</strong>{" "}
                    {detailTarget.rejectionReason}
                  </div>
                )}

                <div className="mt-2 flex flex-wrap items-center justify-end gap-2 border-t border-outline-variant pt-3">
                  {detailTarget.status !== "approved" && (
                    <button
                      type="button"
                      disabled={busyId === detailTarget.id}
                      onClick={() => moderateSingle(detailTarget, "approved")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 font-body text-[12.5px] font-semibold text-on-primary hover:bg-secondary disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                  )}
                  {detailTarget.status !== "rejected" && (
                    <button
                      type="button"
                      disabled={busyId === detailTarget.id}
                      onClick={() => openSingleReject(detailTarget)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant px-3.5 py-2 font-body text-[12.5px] font-semibold text-on-surface hover:border-error hover:text-error disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(detailTarget)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-error/40 px-3.5 py-2 font-body text-[12.5px] font-semibold text-error hover:bg-error-container"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
