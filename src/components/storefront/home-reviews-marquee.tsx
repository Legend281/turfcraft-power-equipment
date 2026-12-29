"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Calendar,
  MessageSquarePlus,
  Star,
} from "lucide-react";
import { SectionContainer } from "@/components/ui";
import type { LiveProductReview } from "@/lib/data/catalog-repository";

function getStarBoxTone(rating: number): string {
  if (rating >= 4) return "bg-primary text-white";
  if (rating === 3) return "bg-amber-600 text-white";
  return "bg-error text-white";
}

function getOverallLabel(avg: number, count: number): string {
  if (count === 0) return "No ratings yet";
  if (avg >= 4.5) return "Excellent";
  if (avg >= 3.8) return "Great";
  if (avg >= 2.8) return "Average";
  if (avg >= 1.8) return "Poor";
  return "Bad";
}

function formatExperienceDate(
  experienceDate: string | null | undefined,
  createdAt: string
): string {
  const raw = experienceDate || createdAt;
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  const dateObj = isoMatch
    ? new Date(
        Number(isoMatch[1]),
        Number(isoMatch[2]) - 1,
        Number(isoMatch[3])
      )
    : new Date(raw);

  if (Number.isNaN(dateObj.getTime())) return "";
  return dateObj.toLocaleDateString("en-US", {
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

function StarStrip({ rating }: { rating: number }) {
  const rounded = Math.round(rating);
  const tone = getStarBoxTone(rounded);
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={`inline-flex h-5 w-5 items-center justify-center rounded-[2px] ${
            n <= rounded ? tone : "bg-surface-container-high text-outline/60"
          }`}
        >
          <Star className="h-3 w-3 fill-current" aria-hidden="true" />
        </span>
      ))}
    </span>
  );
}

function ReviewMarqueeCard({ review }: { review: LiveProductReview }) {
  const formattedDate = formatExperienceDate(
    review.experienceDate,
    review.createdAt
  );

  return (
    <article className="w-[310px] sm:w-[360px] shrink-0 rounded-md border border-outline-variant bg-surface p-gutter-lg flex flex-col justify-between gap-gutter-md shadow-sm hover:border-primary/60 transition-colors">
      <div className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-2">
          <StarStrip rating={review.rating} />
          {review.isVerifiedPurchase && (
            <span className="inline-flex items-center gap-1 rounded-sm bg-primary/10 px-2 py-0.5 font-label text-[11px] text-primary">
              <BadgeCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Verified Purchase</span>
            </span>
          )}
        </div>

        {review.title && (
          <h3 className="font-title text-title-sm text-on-surface line-clamp-1">
            {review.title}
          </h3>
        )}

        <p className="font-body text-body-sm text-on-surface-variant leading-relaxed line-clamp-4">
          {review.body}
        </p>
      </div>

      <div className="pt-gutter-sm border-t border-outline-variant flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            aria-hidden="true"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-container-high font-label text-label-sm text-primary"
          >
            {getInitials(review.authorName)}
          </span>
          <span className="font-label text-label-md text-on-surface truncate">
            {review.authorName}
          </span>
        </div>

        {formattedDate && (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-on-surface-variant shrink-0">
            <Calendar className="h-3 w-3" aria-hidden="true" />
            <span>{formattedDate}</span>
          </span>
        )}
      </div>
    </article>
  );
}

export function HomeReviewsMarquee({
  reviews,
}: {
  reviews: LiveProductReview[];
}) {
  const total = reviews.length;
  const avg =
    total > 0
      ? Number(
          (
            reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / total
          ).toFixed(1)
        )
      : 0;
  const ratingLabel = getOverallLabel(avg, total);

  // Build one base set large enough to fill wide desktops seamlessly, then duplicate
  // once so the -50% -> 0% left-to-right translation loops with zero visual seam.
  const baseBatch: LiveProductReview[] = [];
  if (total > 0) {
    const repeats = Math.max(1, Math.ceil(6 / total));
    for (let i = 0; i < repeats; i++) {
      baseBatch.push(...reviews);
    }
  }

  const durationSeconds = Math.max(24, baseBatch.length * 6);

  return (
    <section
      id="reviews"
      aria-labelledby="home-customer-reviews-heading"
      className="py-section-sm lg:py-section-lg bg-surface-container-low border-t border-outline-variant overflow-hidden"
    >
      <SectionContainer>
        <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-xl">
          <div className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm uppercase tracking-wider text-primary">
              Customer Feedback
            </span>
            <h2
              id="home-customer-reviews-heading"
              className="font-headline text-headline-md lg:text-headline-lg text-on-surface"
            >
              Customer Reviews
            </h2>
            {total > 0 ? (
              <div className="flex flex-wrap items-center gap-gutter-sm mt-1">
                <StarStrip rating={avg} />
                <span className="font-title text-title-sm text-on-surface">
                  {ratingLabel}
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  {avg.toFixed(1)} / 5 · Based on {total}{" "}
                  {total === 1 ? "review" : "reviews"}
                </span>
              </div>
            ) : (
              <p className="font-body text-body-md text-on-surface-variant">
                Verified feedback from lawn care crews, mechanics, and
                homeowners nationwide.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Link
              href="/reviews"
              className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary transition-colors"
            >
              <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
              <span>Write a Review</span>
            </Link>
            {total > 0 && (
              <Link
                href="/reviews"
                className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 bg-surface border border-outline-variant rounded font-label text-label-md text-on-surface hover:border-primary hover:text-primary transition-colors"
              >
                <span>View All Reviews</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </SectionContainer>

      {total > 0 ? (
        <div className="reviews-marquee-viewport relative w-full overflow-hidden py-1">
          {/* Subtle Edge Fade Masks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 sm:w-24 bg-gradient-to-r from-surface-container-low to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 sm:w-24 bg-gradient-to-l from-surface-container-low to-transparent"
          />

          <div
            className="reviews-marquee-track"
            style={
              {
                "--marquee-duration": `${durationSeconds}s`,
              } as CSSProperties
            }
          >
            {/* First half */}
            <div className="flex shrink-0 items-stretch gap-gutter-md pr-gutter-md">
              {baseBatch.map((rev, idx) => (
                <ReviewMarqueeCard key={`a-${rev.id}-${idx}`} review={rev} />
              ))}
            </div>
            {/* Duplicate second half for seamless infinite left-to-right loop */}
            <div
              aria-hidden="true"
              className="flex shrink-0 items-stretch gap-gutter-md pr-gutter-md"
            >
              {baseBatch.map((rev, idx) => (
                <ReviewMarqueeCard key={`b-${rev.id}-${idx}`} review={rev} />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <SectionContainer>
          <div className="rounded-md border border-dashed border-outline-variant bg-surface p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface-container-low text-primary">
              <Star className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="font-headline text-title-lg text-on-surface">
              No customer reviews yet
            </h3>
            <p className="font-body text-body-md text-on-surface-variant max-w-md">
              Ordered a mower, replacement engine, or OEM parts from TurfCraft?
              Share your experience and help fellow equipment owners shop with
              confidence.
            </p>
            <Link
              href="/reviews"
              className="mt-gutter-xs inline-flex items-center gap-1.5 px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary transition-colors"
            >
              <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
              <span>Be the First to Review</span>
            </Link>
          </div>
        </SectionContainer>
      )}
    </section>
  );
}
