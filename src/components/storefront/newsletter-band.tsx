"use client";

import * as React from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { SectionContainer } from "@/components/ui";

export function NewsletterBand() {
  const [email, setEmail] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), source: "homepage" }),
      });
      const data = (await res.json()) as { ok: boolean; message: string };
      if (!data.ok) {
        setError(data.message);
        return;
      }
      setMessage(data.message);
      setEmail("");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="py-section-sm bg-surface-container border-t border-outline-variant">
      <SectionContainer className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-gutter-lg">
        <div className="max-w-xl">
          <h2 className="font-headline text-headline-md text-on-surface">
            Get Seasonal Parts Alerts &amp; Used Fleet Arrivals
          </h2>
          <p className="font-body text-body-md text-on-surface-variant mt-gutter-xs">
            Weekly inventory updates on inspected zero-turns, tested used parts,
            and fresh mower junkyard arrivals.
          </p>
        </div>

        {message ? (
          <div className="inline-flex items-center gap-gutter-sm px-gutter-md py-3 bg-primary-container text-on-primary-container rounded font-label text-label-md">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </div>
        ) : (
          <div className="w-full lg:w-auto flex flex-col gap-1.5">
            <form
              onSubmit={handleSubmit}
              className="w-full lg:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm"
            >
              <label className="sr-only" htmlFor="newsletter-email">
                Email address
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full sm:w-80 px-gutter-md py-3 bg-surface text-on-surface font-body text-body-md border border-outline-variant rounded focus:border-primary focus:ring-1 focus:ring-primary"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-gutter-lg py-3 bg-primary text-on-primary font-label text-label-lg rounded hover:bg-secondary active:scale-[0.97] disabled:opacity-60 transition-[transform,background-color] inline-flex items-center justify-center gap-2"
              >
                {submitting && (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                )}
                <span>Subscribe</span>
              </button>
            </form>
            {error && (
              <p className="font-body text-xs text-error" role="alert">
                {error}
              </p>
            )}
          </div>
        )}
      </SectionContainer>
    </section>
  );
}
