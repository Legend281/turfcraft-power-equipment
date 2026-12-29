"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Star,
  BadgeCheck,
  CheckCircle2,
  Loader2,
  SlidersHorizontal,
  MessageSquarePlus,
  Calendar,
  ShieldCheck,
  X,
} from "lucide-react";
import { SectionContainer } from "@/components/ui";
import type { LiveProductReview } from "@/lib/data/catalog-repository";

const MAX_BODY_CHARS = 4000;
const MIN_BODY_CHARS = 15;
const MAX_TITLE_CHARS = 140;
const COLLAPSE_BODY_THRESHOLD = 520;

const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Average",
  4: "Great",
  5: "Excellent",
};

function getOverallLabel(avg: number, count: number): string {
  if (count === 0) return "No ratings yet";
  if (avg >= 4.5) return "Excellent";
  if (avg >= 3.8) return "Great";
  if (avg >= 2.8) return "Average";
  if (avg >= 1.8) return "Poor";
  return "Bad";
}

function getStarBoxTone(rating: number): string {
  if (rating >= 4) return "bg-primary text-white";
  if (rating === 3) return "bg-amber-600 text-white";
  return "bg-error text-white";
}

function formatExperienceDate(
  experienceDate: string | null | undefined,
  createdAt: string
): string {
  const raw = experienceDate || createdAt;
  // Parse YYYY-MM-DD safely without timezone off-by-one shift
  const isoDateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  const dateObj = isoDateMatch
    ? new Date(
        Number(isoDateMatch[1]),
        Number(isoDateMatch[2]) - 1,
        Number(isoDateMatch[3])
      )
    : new Date(raw);

  if (Number.isNaN(dateObj.getTime())) return "";
  return dateObj.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  const last = parts[parts.length - 1];
  if (!first) return "C";
  if (parts.length === 1 || !last) return first.slice(0, 2).toUpperCase();
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

function TrustStarRow({
  rating,
  size = "sm",
}: {
  rating: number;
  size?: "sm" | "md" | "lg";
}) {
  const rounded = Math.round(rating);
  const activeTone = getStarBoxTone(Math.max(1, rounded));
  const boxSize =
    size === "lg"
      ? "h-7 w-7 rounded-sm"
      : size === "md"
        ? "h-6 w-6 rounded-sm"
        : "h-5 w-5 rounded-[3px]";
  const iconSize =
    size === "lg" ? "h-4 w-4" : size === "md" ? "h-3.5 w-3.5" : "h-3 w-3";

  return (
    <span
      className="inline-flex items-center gap-1"
      aria-label={`Rated ${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= rounded;
        return (
          <span
            key={star}
            className={`inline-flex items-center justify-center ${boxSize} ${
              filled
                ? activeTone
                : "bg-surface-container-high text-outline/60"
            }`}
          >
            <Star className={`${iconSize} fill-current`} aria-hidden="true" />
          </span>
        );
      })}
    </span>
  );
}

interface ProductReviewsSectionProps {
  productId?: string | null;
  productName?: string;
  initialReviews: LiveProductReview[];
  isLoggedIn?: boolean;
  initialAuthorName?: string | null;
}

type SortOption = "newest" | "oldest" | "highest" | "lowest";

export function ProductReviewsSection({
  productId = null,
  productName = "TurfCraft Power Equipment",
  initialReviews,
  isLoggedIn = false,
  initialAuthorName = null,
}: ProductReviewsSectionProps) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // Filter & sort state
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // Form state
  const [authorName, setAuthorName] = useState(initialAuthorName ?? "");
  const [rating, setRating] = useState(5);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [experienceDate, setExperienceDate] = useState(todayIso);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);

  // Summary statistics computed strictly from approved reviews
  const summary = useMemo(() => {
    const counts: Record<1 | 2 | 3 | 4 | 5, number> = {
      5: 0,
      4: 0,
      3: 0,
      2: 0,
      1: 0,
    };
    let sum = 0;
    let verifiedCount = 0;

    for (const r of initialReviews) {
      const clamped = Math.min(5, Math.max(1, Math.round(r.rating))) as
        | 1
        | 2
        | 3
        | 4
        | 5;
      counts[clamped] += 1;
      sum += clamped;
      if (r.isVerifiedPurchase) verifiedCount += 1;
    }

    const total = initialReviews.length;
    const avg = total > 0 ? Number((sum / total).toFixed(1)) : 0;

    return {
      total,
      avg,
      verifiedCount,
      counts,
      label: getOverallLabel(avg, total),
    };
  }, [initialReviews]);

  const filteredReviews = useMemo(() => {
    const list = initialReviews.filter((rev) => {
      if (starFilter !== null && rev.rating !== starFilter) return false;
      if (verifiedOnly && !rev.isVerifiedPurchase) return false;
      return true;
    });

    const sorted = [...list];
    if (sortBy === "oldest") {
      sorted.sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    } else if (sortBy === "highest") {
      sorted.sort(
        (a, b) =>
          b.rating - a.rating ||
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } else if (sortBy === "lowest") {
      sorted.sort(
        (a, b) =>
          a.rating - b.rating ||
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } else {
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    return sorted;
  }, [initialReviews, starFilter, verifiedOnly, sortBy]);

  const hasActiveFilters = starFilter !== null || verifiedOnly;

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittedMsg(null);

    const trimmedBody = body.trim();
    if (trimmedBody.length < MIN_BODY_CHARS) {
      setError(
        `Please write at least ${MIN_BODY_CHARS} characters describing your experience.`
      );
      return;
    }
    if (trimmedBody.length > MAX_BODY_CHARS) {
      setError(
        `Review body cannot exceed ${MAX_BODY_CHARS.toLocaleString()} characters.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(productId ? { productId } : {}),
          authorName: authorName.trim() || null,
          rating,
          title: title.trim() || null,
          body: trimmedBody,
          experienceDate: experienceDate || null,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };

      if (!res.ok) {
        setError(json.error ?? "Unable to submit review. Please try again.");
        return;
      }

      setSubmittedMsg(
        json.message ?? "Thanks — your review is pending approval."
      );
      setTitle("");
      setBody("");
      setRating(5);
      setExperienceDate(todayIso);
      if (!isLoggedIn) {
        setAuthorName("");
      }
    } catch {
      setError("Network error while submitting review. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const activeStarPreview = hoveredRating ?? rating;
  const remainingChars = MAX_BODY_CHARS - body.length;

  return (
    <section
      id="reviews"
      aria-labelledby="customer-reviews-heading"
      className="border-t border-outline-variant bg-surface-container-low py-section-sm"
    >
      <SectionContainer>
        {/* Header Bar */}
        <div className="mb-gutter-lg flex flex-wrap items-end justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-sm uppercase tracking-wider text-primary">
              Customer Feedback
            </span>
            <h2
              id="customer-reviews-heading"
              className="mt-1 font-headline text-headline-md text-on-surface sm:text-headline-lg"
            >
              Customer Reviews
            </h2>
          </div>

          <button
            type="button"
            onClick={scrollToForm}
            className="inline-flex items-center gap-2 rounded bg-primary px-4 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
          >
            <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
            <span>Write a review</span>
          </button>
        </div>

        {/* Trustpilot-Style Summary Card + Distribution Bars */}
        <div className="mb-gutter-xl rounded-md border border-outline-variant bg-surface p-gutter-lg shadow-[0_1px_3px_rgba(18,59,36,0.05)]">
          <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-12 md:items-center">
            {/* Overall Rating Column */}
            <div className="flex flex-col items-start gap-2 border-b border-outline-variant pb-gutter-md md:col-span-4 md:border-b-0 md:border-r md:pb-0 md:pr-gutter-lg">
              <div className="flex items-baseline gap-3">
                <span className="font-display text-[44px] font-bold leading-none tabular-nums text-on-surface">
                  {summary.total > 0 ? summary.avg.toFixed(1) : "—"}
                </span>
                <div className="flex flex-col">
                  <span className="font-headline text-title-md text-on-surface">
                    {summary.label}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {summary.total === 0
                      ? "No approved reviews yet"
                      : `Based on ${summary.total.toLocaleString()} ${
                          summary.total === 1 ? "review" : "reviews"
                        }`}
                  </span>
                </div>
              </div>

              <div className="mt-1">
                <TrustStarRow
                  rating={summary.total > 0 ? summary.avg : 0}
                  size="lg"
                />
              </div>

              {summary.verifiedCount > 0 && (
                <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-primary-container px-2.5 py-1 font-label text-[11px] text-on-primary-container">
                  <BadgeCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {summary.verifiedCount} Verified{" "}
                    {summary.verifiedCount === 1 ? "Purchase" : "Purchases"}
                  </span>
                </div>
              )}
            </div>

            {/* 5★ through 1★ Distribution Bars */}
            <div className="flex flex-col gap-2 md:col-span-8">
              {([5, 4, 3, 2, 1] as const).map((stars) => {
                const count = summary.counts[stars];
                const pct =
                  summary.total > 0
                    ? Math.round((count / summary.total) * 100)
                    : 0;
                const isSelected = starFilter === stars;

                return (
                  <button
                    key={stars}
                    type="button"
                    disabled={summary.total === 0}
                    onClick={() =>
                      setStarFilter((curr) => (curr === stars ? null : stars))
                    }
                    className={`group flex w-full items-center gap-3 rounded px-2 py-1 text-left transition-colors ${
                      isSelected
                        ? "bg-primary-container/60 ring-1 ring-primary/30"
                        : summary.total > 0
                          ? "hover:bg-surface-container-low"
                          : "cursor-default opacity-75"
                    }`}
                    aria-pressed={isSelected}
                  >
                    <span className="w-14 shrink-0 font-label text-label-sm text-on-surface tabular-nums">
                      {stars}-star
                    </span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-container-high">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          stars >= 4
                            ? "bg-primary"
                            : stars === 3
                              ? "bg-amber-500"
                              : "bg-error"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-10 shrink-0 text-right font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {pct}%
                    </span>
                    <span className="w-10 shrink-0 text-right font-body text-body-sm text-muted-text tabular-nums">
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Main Content Split: Reviews Feed (7 cols) + Write a Review Form (5 cols) */}
        <div className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-12">
          {/* Reviews Feed Column */}
          <div className="flex flex-col gap-gutter-md lg:col-span-7">
            {/* Filters & Sort Strip */}
            {summary.total > 0 && (
              <div className="flex flex-col gap-3 rounded-md border border-outline-variant bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 inline-flex items-center gap-1 font-label text-label-sm text-on-surface-variant">
                      <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                      Filter:
                    </span>
                    <button
                      type="button"
                      onClick={() => setStarFilter(null)}
                      className={`rounded-full px-2.5 py-1 font-label text-[12px] transition-colors ${
                        starFilter === null
                          ? "bg-charcoal text-on-charcoal"
                          : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                      }`}
                    >
                      All
                    </button>
                    {[5, 4, 3, 2, 1].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() =>
                          setStarFilter((curr) => (curr === star ? null : star))
                        }
                        className={`rounded-full px-2.5 py-1 font-label text-[12px] tabular-nums transition-colors ${
                          starFilter === star
                            ? "bg-primary text-on-primary"
                            : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                        }`}
                      >
                        {star}★
                      </button>
                    ))}
                  </div>

                  {/* Sort Select */}
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="reviews-sort-select"
                      className="font-label text-label-sm text-on-surface-variant"
                    >
                      Sort:
                    </label>
                    <select
                      id="reviews-sort-select"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="rounded border border-outline-variant bg-surface-container-low py-1.5 pl-2.5 pr-8 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none"
                    >
                      <option value="newest">Newest first</option>
                      <option value="oldest">Oldest first</option>
                      <option value="highest">Highest rated</option>
                      <option value="lowest">Lowest rated</option>
                    </select>
                  </div>
                </div>

                {/* Verified Only Toggle + Active Filter Summary */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/70 pt-3">
                  <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={verifiedOnly}
                      onClick={() => setVerifiedOnly((v) => !v)}
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                        verifiedOnly ? "bg-primary" : "bg-outline/40"
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                          verifiedOnly ? "translate-x-[18px]" : "translate-x-1"
                        }`}
                      />
                    </button>
                    <span className="inline-flex items-center gap-1 font-label text-label-sm text-on-surface">
                      <BadgeCheck
                        className="h-3.5 w-3.5 text-primary"
                        aria-hidden="true"
                      />
                      Verified purchases only
                    </span>
                  </label>

                  <div className="flex items-center gap-2 font-body text-body-sm text-on-surface-variant">
                    <span>
                      Showing{" "}
                      <strong className="text-on-surface tabular-nums">
                        {filteredReviews.length}
                      </strong>{" "}
                      of{" "}
                      <strong className="text-on-surface tabular-nums">
                        {summary.total}
                      </strong>
                    </span>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={() => {
                          setStarFilter(null);
                          setVerifiedOnly(false);
                        }}
                        className="inline-flex items-center gap-1 rounded px-2 py-0.5 font-label text-[11px] text-primary hover:bg-primary-container/60"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                        Clear
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Empty State (Zero Approved Reviews Yet) */}
            {summary.total === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-md border border-outline-variant bg-surface px-6 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-container text-primary">
                  <Star className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-headline text-title-lg text-on-surface">
                  No customer reviews yet
                </h3>
                <p className="mt-1.5 max-w-md font-body text-body-md text-on-surface-variant">
                  Be the first to share your real-world experience with{" "}
                  <strong className="text-on-surface">{productName}</strong>.
                  All submitted reviews are checked by our team before publishing.
                </p>
                <button
                  type="button"
                  onClick={scrollToForm}
                  className="mt-5 inline-flex items-center gap-2 rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
                >
                  <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                  Write the first review
                </button>
              </div>
            ) : filteredReviews.length === 0 ? (
              <div className="rounded-md border border-outline-variant bg-surface p-8 text-center">
                <p className="font-headline text-title-md text-on-surface">
                  No reviews match your current filters
                </p>
                <p className="mt-1 font-body text-body-sm text-on-surface-variant">
                  Try selecting a different star rating or turning off the
                  Verified Purchases filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStarFilter(null);
                    setVerifiedOnly(false);
                  }}
                  className="mt-4 rounded border border-outline-variant px-3.5 py-1.5 font-label text-label-sm text-on-surface hover:border-primary hover:text-primary"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              /* Approved Review Cards (Trustpilot Format) */
              <div className="flex flex-col gap-3.5">
                {filteredReviews.map((rev) => {
                  const isLong = rev.body.length > COLLAPSE_BODY_THRESHOLD;
                  const isExpanded = Boolean(expandedIds[rev.id]);
                  const displayedBody =
                    isLong && !isExpanded
                      ? `${rev.body.slice(0, COLLAPSE_BODY_THRESHOLD).trimEnd()}…`
                      : rev.body;
                  const expDateStr = formatExperienceDate(
                    rev.experienceDate,
                    rev.createdAt
                  );

                  return (
                    <article
                      key={rev.id}
                      className="rounded-md border border-outline-variant bg-surface p-5 shadow-[0_1px_2px_rgba(18,59,36,0.04)]"
                    >
                      {/* Reviewer Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant/70 pb-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            aria-hidden="true"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-container font-headline text-[13px] font-bold text-primary"
                          >
                            {getInitials(rev.authorName)}
                          </div>
                          <div className="flex flex-col">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-title text-title-sm text-on-surface">
                                {rev.authorName}
                              </span>
                              {rev.isVerifiedPurchase && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-primary-container px-2 py-0.5 font-label text-[11px] text-on-primary-container">
                                  <BadgeCheck
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                  />
                                  Verified Purchase
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-[11px] text-muted-text">
                              Reviewed {formatShortDate(rev.createdAt)}
                            </span>
                          </div>
                        </div>

                        <TrustStarRow rating={rev.rating} size="sm" />
                      </div>

                      {/* Review Title & Body */}
                      <div className="mt-3.5">
                        {rev.title && (
                          <h3 className="font-headline text-title-md text-on-surface">
                            {rev.title}
                          </h3>
                        )}
                        <p className="mt-1.5 whitespace-pre-line font-body text-body-md leading-relaxed text-on-surface-variant">
                          {displayedBody}
                        </p>
                        {isLong && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedIds((prev) => ({
                                ...prev,
                                [rev.id]: !prev[rev.id],
                              }))
                            }
                            className="mt-2 font-label text-label-sm text-primary hover:underline"
                          >
                            {isExpanded ? "Show less" : "Read full review"}
                          </button>
                        )}
                      </div>

                      {/* Date of Experience Footer */}
                      {expDateStr && (
                        <div className="mt-4 flex items-center gap-1.5 font-body text-body-sm text-muted-text">
                          <Calendar
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            <strong className="font-medium text-on-surface">
                              Date of experience:
                            </strong>{" "}
                            {expDateStr}
                          </span>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Write a Review Form Column */}
          <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="flex flex-col gap-4 rounded-md border border-outline-variant bg-surface p-6 shadow-[0_1px_3px_rgba(18,59,36,0.05)] lg:col-span-5 lg:sticky lg:top-24 lg:self-start"
          >
            <div>
              <h3 className="font-headline text-headline-sm text-on-surface">
                Write a review
              </h3>
              <p className="mt-1 font-body text-body-sm text-on-surface-variant">
                Share your honest feedback on fitment, build quality, or
                delivery for{" "}
                <span className="font-medium text-on-surface">{productName}</span>.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded border border-error/25 bg-error-container px-3.5 py-2.5 font-body text-body-sm text-on-error-container"
              >
                {error}
              </div>
            )}

            {submittedMsg && (
              <div
                role="status"
                className="flex items-start gap-2 rounded border border-primary/25 bg-primary-container px-3.5 py-3 font-body text-body-sm font-medium text-on-primary-container"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{submittedMsg}</span>
              </div>
            )}

            {/* Star Selector */}
            <div>
              <span className="mb-1.5 block font-label text-label-sm text-on-surface">
                Overall rating *
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="inline-flex items-center gap-1"
                  onMouseLeave={() => setHoveredRating(null)}
                >
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = star <= activeStarPreview;
                    const tone = getStarBoxTone(activeStarPreview);
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoveredRating(star)}
                        aria-label={`Rate ${star} out of 5 — ${RATING_LABELS[star]}`}
                        aria-pressed={rating === star}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-sm transition-transform active:scale-95 ${
                          filled
                            ? tone
                            : "bg-surface-container-high text-outline/60 hover:bg-surface-container"
                        }`}
                      >
                        <Star
                          className="h-5 w-5 fill-current"
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
                <span className="font-label text-label-sm text-on-surface-variant">
                  {activeStarPreview}/5 — {RATING_LABELS[activeStarPreview]}
                </span>
              </div>
            </div>

            {/* Review Title */}
            <div>
              <label
                htmlFor="review-title-input"
                className="mb-1 block font-label text-label-sm text-on-surface"
              >
                Review title
              </label>
              <input
                id="review-title-input"
                type="text"
                maxLength={MAX_TITLE_CHARS}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Summarize your experience in a few words"
                className="w-full rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-body-md text-on-surface placeholder:text-muted-text focus:border-primary focus:bg-surface focus:outline-none"
              />
            </div>

            {/* Review Body with 4,000-Char Counter */}
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label
                  htmlFor="review-body-input"
                  className="font-label text-label-sm text-on-surface"
                >
                  Your review *
                </label>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    remainingChars < 200
                      ? "text-warning font-semibold"
                      : "text-muted-text"
                  }`}
                >
                  {body.length.toLocaleString()} /{" "}
                  {MAX_BODY_CHARS.toLocaleString()}
                </span>
              </div>
              <textarea
                id="review-body-input"
                required
                minLength={MIN_BODY_CHARS}
                maxLength={MAX_BODY_CHARS}
                rows={5}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="What stood out about the equipment, part fitment, or shipping? (Minimum 15 characters)"
                className="w-full rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-body-md text-on-surface placeholder:text-muted-text focus:border-primary focus:bg-surface focus:outline-none"
              />
            </div>

            {/* Date of Experience & Optional Display Name */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="review-author-input"
                  className="mb-1 block font-label text-label-sm text-on-surface"
                >
                  Display name{" "}
                  <span className="font-normal text-muted-text">(Optional)</span>
                </label>
                <input
                  id="review-author-input"
                  type="text"
                  maxLength={100}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder={
                    isLoggedIn ? "Your name" : "Anonymous Customer"
                  }
                  className="w-full rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-body-sm text-on-surface placeholder:text-muted-text focus:border-primary focus:bg-surface focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="review-experience-date"
                  className="mb-1 block font-label text-label-sm text-on-surface"
                >
                  Date of experience
                </label>
                <input
                  id="review-experience-date"
                  type="date"
                  max={todayIso}
                  value={experienceDate}
                  onChange={(e) => setExperienceDate(e.target.value)}
                  className="w-full rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-body-sm text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
                />
              </div>
            </div>

            {/* Verification Info Notice */}
            <div className="flex items-start gap-2 rounded bg-surface-container-low px-3 py-2.5 font-body text-[12px] text-on-surface-variant">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              {isLoggedIn ? (
                <span>
                  Signed in. If your account has a delivered order for this
                  item, your review will automatically receive a{" "}
                  <strong className="text-on-surface">Verified Purchase</strong>{" "}
                  badge once approved.
                </span>
              ) : (
                <span>
                  Guest reviews are marked as unverified.{" "}
                  <Link
                    href="/login"
                    className="font-medium text-primary underline hover:text-secondary"
                  >
                    Sign in
                  </Link>{" "}
                  with the account used to order this item for a Verified
                  Purchase badge.
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded bg-primary px-4 py-3 font-label text-label-md text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>{submitting ? "Submitting..." : "Submit Review"}</span>
            </button>
          </form>
        </div>
      </SectionContainer>
    </section>
  );
}
