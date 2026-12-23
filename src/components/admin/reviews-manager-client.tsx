"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X, Trash2, Star } from "lucide-react";
import type { ReviewStatus } from "@/types/database";

export interface AdminReviewRow {
  id: string;
  productName: string;
  productSku: string;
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
  const [busyId, setBusyId] = useState<string | null>(null);

  const visible = reviews.filter((r) => filter === "all" || r.status === filter);

  const moderate = async (id: string, status: ReviewStatus) => {
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        setReviews((prev) =>
          prev.map((r) => (r.id === id ? { ...r, status } : r))
        );
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Delete this customer review permanently?")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/reviews?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setReviews((prev) => prev.filter((r) => r.id !== id));
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="font-label text-label-sm uppercase tracking-wider text-primary">
            Trust &amp; Moderation
          </span>
          <h1 className="mt-0.5 font-headline text-headline-lg text-on-surface">
            Customer Product Reviews ({visible.length})
          </h1>
        </div>
        <div className="flex items-center gap-1 rounded border border-outline-variant bg-surface p-1 self-start">
          {(["all", "pending", "approved", "rejected"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={`rounded-sm px-3 py-1.5 font-label text-label-sm capitalize ${
                filter === s
                  ? "bg-primary text-on-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded border border-outline-variant bg-surface p-12 text-center">
          <p className="font-title text-title-md text-on-surface">
            No Reviews In This Queue
          </p>
          <p className="mt-1 font-body text-body-sm text-on-surface-variant">
            New customer reviews submitted on product pages appear here for
            approval before going public.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {visible.map((r) => (
            <div
              key={r.id}
              className="flex flex-col justify-between gap-4 rounded border border-outline-variant bg-surface p-5 lg:flex-row lg:items-start"
            >
              <div className="space-y-1.5">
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
                    className={`rounded px-2 py-0.5 font-label text-[11px] uppercase ${
                      r.status === "approved"
                        ? "bg-primary-container text-on-primary-container"
                        : r.status === "rejected"
                          ? "bg-error-container text-error"
                          : "bg-accent-container text-on-accent-container"
                    }`}
                  >
                    {r.status}
                  </span>
                  {r.isVerifiedPurchase && (
                    <span className="rounded bg-charcoal px-2 py-0.5 font-label text-[10px] uppercase text-accent">
                      Verified Buyer
                    </span>
                  )}
                </div>
                <p className="font-mono text-[12px] text-primary">
                  {r.productSku} · {r.productName}
                </p>
                {r.title && (
                  <h3 className="font-title text-title-sm text-on-surface">
                    {r.title}
                  </h3>
                )}
                <p className="font-body text-body-sm text-on-surface-variant">
                  {r.body}
                </p>
                <p className="font-body text-[12px] text-on-surface-variant">
                  By <strong className="text-on-surface">{r.authorName}</strong>{" "}
                  · {new Date(r.createdAt).toLocaleString()}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {r.status !== "approved" && (
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => moderate(r.id, "approved")}
                    className="inline-flex items-center gap-1 rounded bg-primary px-3 py-1.5 font-label text-label-sm text-on-primary hover:bg-secondary disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Approve
                  </button>
                )}
                {r.status !== "rejected" && (
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => moderate(r.id, "rejected")}
                    className="inline-flex items-center gap-1 rounded border border-outline-variant px-3 py-1.5 font-label text-label-sm hover:border-error hover:text-error disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" />
                    Reject
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => remove(r.id)}
                  aria-label="Delete review"
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant hover:border-error hover:text-error disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
