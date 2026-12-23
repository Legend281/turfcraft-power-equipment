"use client";

import { useState, type FormEvent } from "react";
import { Star, CheckCircle2, Loader2 } from "lucide-react";
import { SectionContainer } from "@/components/ui";
import type { LiveProductReview } from "@/lib/data/catalog-repository";

interface ProductReviewsSectionProps {
  productId: string;
  productName: string;
  initialReviews: LiveProductReview[];
}

export function ProductReviewsSection({
  productId,
  productName,
  initialReviews,
}: ProductReviewsSectionProps) {
  const [authorName, setAuthorName] = useState("");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSubmittedMsg(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          authorName,
          rating,
          title: title.trim() || null,
          body,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Unable to submit review.");
        return;
      }
      setSubmittedMsg(
        json.message ??
          "Thank you! Your review has been submitted for approval."
      );
      setAuthorName("");
      setTitle("");
      setBody("");
      setRating(5);
    } catch {
      setError("Network error while submitting review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="reviews"
      className="border-t border-outline-variant bg-surface-container-low py-gutter-xl"
    >
      <SectionContainer>
        <div className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-12">
          {/* Approved Reviews List */}
          <div className="flex flex-col gap-gutter-md lg:col-span-7">
            <div>
              <span className="font-label text-label-sm uppercase text-primary">
                Verified Customer Feedback
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface mt-0.5">
                Customer Reviews ({initialReviews.length})
              </h2>
            </div>

            {initialReviews.length === 0 ? (
              <div className="rounded border border-outline-variant bg-surface p-6 font-body text-body-md text-on-surface-variant">
                No customer reviews have been published for{" "}
                <strong className="text-on-surface">{productName}</strong> yet.
                Be the first to share your experience!
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {initialReviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded border border-outline-variant bg-surface p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-0.5 text-amber-500">
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Star
                              key={idx}
                              className={`h-3.5 w-3.5 ${
                                idx < rev.rating
                                  ? "fill-current"
                                  : "opacity-25"
                              }`}
                            />
                          ))}
                        </span>
                        <span className="font-title text-title-sm text-on-surface">
                          {rev.authorName}
                        </span>
                        {rev.isVerifiedPurchase && (
                          <span className="rounded bg-primary-container px-2 py-0.5 font-label text-[10px] uppercase text-on-primary-container">
                            Verified Buyer
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-on-surface-variant">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    {rev.title && (
                      <h3 className="mt-2 font-title text-title-sm text-on-surface">
                        {rev.title}
                      </h3>
                    )}
                    <p className="mt-1 font-body text-body-sm text-on-surface-variant">
                      {rev.body}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Submit a Review Form */}
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-3.5 rounded border border-outline-variant bg-surface p-6 lg:col-span-5 lg:self-start"
          >
            <h3 className="font-headline text-title-lg text-on-surface">
              Write a Customer Review
            </h3>

            {error && (
              <div className="rounded bg-error-container px-3 py-2 font-body text-body-sm text-on-error-container">
                {error}
              </div>
            )}
            {submittedMsg && (
              <div className="flex items-start gap-2 rounded bg-primary-container px-3 py-2 font-body text-body-sm text-on-primary-container">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submittedMsg}</span>
              </div>
            )}

            <div>
              <span className="mb-1 block font-label text-label-sm">
                Rating
              </span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} out of 5`}
                    className="p-1 text-amber-500"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= rating ? "fill-current" : "opacity-25"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block font-label text-label-sm">
                Your Name *
              </label>
              <input
                required
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g. Mark T. — Commercial Grounds"
                className="w-full rounded border border-outline-variant bg-surface-container-low px-3 py-2 text-body-sm"
              />
            </div>

            <div>
              <label className="mb-1 block font-label text-label-sm">
                Headline (Optional)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Exact OEM fit on my 54-inch deck"
                className="w-full rounded border border-outline-variant bg-surface-container-low px-3 py-2 text-body-sm"
              />
            </div>

            <div>
              <label className="mb-1 block font-label text-label-sm">
                Review *
              </label>
              <textarea
                required
                minLength={10}
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Share fitment, quality, or delivery experience..."
                className="w-full rounded border border-outline-variant bg-surface-container-low px-3 py-2 text-body-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded bg-primary px-4 py-2.5 font-label text-label-md text-on-primary hover:bg-secondary disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Submit Review
            </button>
          </form>
        </div>
      </SectionContainer>
    </section>
  );
}
