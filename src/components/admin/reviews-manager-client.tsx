"use client";

import { useMemo, useState } from "react";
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
} from "lucide-react";
import type { ReviewStatus } from "@/types/database";

export interface AdminReviewRow {
  id: string;
  productName: string;
  productSku: string;
  productSlug: string | null;
  authorName: string;
  rating: number;
  title: string | null;
  body: string;
  isVerifiedPurchase: boolean;
  status: ReviewStatus;
  createdAt: string;
}

export function ReviewsManagerClient({
  initialReviews,
}: {
  initialReviews: AdminReviewRow[];
}) {
  const router = useRouter();
  const [reviews, setReviews] = useState(initialReviews);
  const [filter, setFilter] = useState<"all" | ReviewStatus>("all");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3000);
  };

  // KPI metrics
  const pendingCount = reviews.filter((r) => r.status === "pending").length;
  const approvedList = reviews.filter((r) => r.status === "approved");
  const rejectedCount = reviews.filter((r) => r.status === "rejected").length;
  const avgRating =
    approvedList.length > 0
      ? (
          approvedList.reduce((s, r) => s + r.rating, 0) / approvedList.length
        ).toFixed(1)
      : "—";

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reviews.filter((r) => {
      if (filter !== "all" && r.status !== filter) return false;
      if (!q) return true;
      return (
        r.productName.toLowerCase().includes(q) ||
        r.productSku.toLowerCase().includes(q) ||
        r.authorName.toLowerCase().includes(q) ||
        (r.title?.toLowerCase().includes(q) ?? false) ||
        r.body.toLowerCase().includes(q)
      );
    });
  }, [reviews, filter, query]);

  const moderate = async (r: AdminReviewRow, status: ReviewStatus) => {
    setBusyId(r.id);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: r.id, status }),
      });
      if (res.ok) {
        setReviews((prev) =>
          prev.map((row) => (row.id === r.id ? { ...row, status } : row))
        );
        showToast(
          status === "approved"
            ? `Review by ${r.authorName} approved and live on the product page.`
            : `Review by ${r.authorName} marked as rejected.`
        );
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (r: AdminReviewRow) => {
    if (!window.confirm(`Delete review by ${r.authorName} permanently?`)) return;
    setBusyId(r.id);
    try {
      const res = await fetch(
        `/api/admin/reviews?id=${encodeURIComponent(r.id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setReviews((prev) => prev.filter((row) => row.id !== r.id));
        showToast("Review deleted.");
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Clean Page Header */}
      <div>
        <h1 className="font-headline text-[24px] font-bold tracking-[-0.02em] text-on-surface sm:text-[28px]">
          Reviews
        </h1>
        <p className="mt-1 font-body text-[13.5px] text-on-surface-variant">
          Approve or reject customer product reviews before they appear publicly on product pages.
        </p>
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
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Band 1: 4 Actionable KPI Tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <button
          type="button"
          onClick={() => setFilter(filter === "pending" ? "all" : "pending")}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] active:scale-[0.99] sm:p-5 ${
            filter === "pending"
              ? "border-amber-500 ring-1 ring-amber-400/30"
              : "border-outline-variant/90 hover:border-amber-400"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Pending Approval
            </span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-amber-700 sm:text-[30px]">
            {pendingCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Waiting for moderation
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "approved" ? "all" : "approved")}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] active:scale-[0.99] sm:p-5 ${
            filter === "approved"
              ? "border-emerald-500 ring-1 ring-emerald-400/30"
              : "border-outline-variant/90 hover:border-emerald-400"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Approved Live
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {approvedList.length}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Visible to shoppers
          </p>
        </button>

        <div className="flex flex-col justify-between rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Average Rating
            </span>
            <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {avgRating}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Out of 5.0 stars
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFilter(filter === "rejected" ? "all" : "rejected")}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] active:scale-[0.99] sm:p-5 ${
            filter === "rejected"
              ? "border-error ring-1 ring-error/25"
              : "border-outline-variant/90 hover:border-error/40"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Rejected
            </span>
            <XCircle className="h-4 w-4 text-on-surface-variant" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {rejectedCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Hidden from storefront
          </p>
        </button>
      </div>

      {/* Band 2: Search & Filter Strip */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-outline-variant/90 bg-surface p-3.5 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:flex-row sm:items-center">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by product, SKU, reviewer, or comment..."
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-[13.5px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "pending", "approved", "rejected"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={`rounded-lg px-3 py-1.5 font-body text-[12.5px] font-semibold capitalize transition-colors ${
                filter === s
                  ? "bg-charcoal text-white"
                  : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Band 3: Reviews Moderation Feed */}
      {visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-outline-variant/90 bg-surface px-6 py-16 text-center">
          <MessageSquareHeart className="h-9 w-9 text-on-surface-variant/35" />
          <p className="mt-3 font-headline text-[16px] font-semibold text-on-surface">
            No reviews in this queue
          </p>
          <p className="mt-1 max-w-sm font-body text-[13px] text-on-surface-variant">
            Customer reviews submitted on product pages appear here for approval before going live.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3.5">
          {visible.map((r) => {
            const busy = busyId === r.id;
            return (
              <article
                key={r.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)] lg:flex-row lg:items-start"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-0.5 text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < r.rating ? "fill-current" : "opacity-25"
                          }`}
                        />
                      ))}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 font-body text-[11px] font-semibold capitalize ${
                        r.status === "approved"
                          ? "bg-emerald-50 text-emerald-800"
                          : r.status === "rejected"
                            ? "bg-error-container text-error"
                            : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {r.status}
                    </span>
                    {r.isVerifiedPurchase && (
                      <span className="rounded-md bg-charcoal px-2 py-0.5 font-body text-[10.5px] font-semibold text-accent">
                        Verified Buyer
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {r.productSlug ? (
                      <Link
                        href={`/products/${r.productSlug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-body text-[13px] font-semibold text-primary hover:underline"
                      >
                        <span>{r.productName}</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    ) : (
                      <span className="font-body text-[13px] font-semibold text-primary">
                        {r.productName}
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      {r.productSku}
                    </span>
                  </div>

                  {r.title && (
                    <h3 className="font-headline text-[15px] font-bold text-on-surface">
                      {r.title}
                    </h3>
                  )}
                  <p className="rounded-lg bg-surface-container-low/70 p-3 font-body text-[13.5px] leading-relaxed text-on-surface">
                    {r.body}
                  </p>
                  <p className="font-body text-[12px] text-on-surface-variant">
                    Submitted by{" "}
                    <strong className="text-on-surface">{r.authorName}</strong>
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-outline-variant/70 pt-3 lg:border-t-0 lg:pt-0">
                  {r.status !== "approved" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => moderate(r, "approved")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 font-body text-[12.5px] font-semibold text-on-primary shadow-xs hover:bg-secondary disabled:opacity-50"
                    >
                      {busy ? (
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
                      onClick={() => moderate(r, "rejected")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3.5 py-2 font-body text-[12.5px] font-semibold text-on-surface hover:border-error hover:text-error disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => remove(r)}
                    aria-label="Delete review"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:border-error/40 hover:bg-error-container hover:text-error disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
