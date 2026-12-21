"use client";

import * as React from "react";
import { CheckCircle2 } from "lucide-react";
import { SectionContainer } from "@/components/ui";

export function NewsletterBand() {
  const [email, setEmail] = React.useState("");
  const [subscribed, setSubscribed] = React.useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) return;
    setSubscribed(true);
    setEmail("");
  }

  return (
    <section className="py-section-sm bg-surface-container border-t border-outline-variant">
      <SectionContainer className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-gutter-lg">
        <div className="max-w-xl">
          <h2 className="font-headline text-headline-md text-on-surface">
            Get Seasonal Parts Alerts &amp; Used Fleet Arrivals
          </h2>
          <p className="font-body text-body-md text-on-surface-variant mt-gutter-xs">
            Weekly inventory updates on inspected zero-turns, replacement
            engines, and spring maintenance discounts.
          </p>
        </div>

        {subscribed ? (
          <div className="inline-flex items-center gap-gutter-sm px-gutter-md py-3 bg-primary-container text-on-primary-container rounded font-label text-label-md">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Subscribed to TurfCraft Power Equipment inventory alerts.</span>
          </div>
        ) : (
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
              className="px-gutter-lg py-3 bg-primary text-on-primary font-label text-label-lg rounded hover:bg-secondary transition-colors duration-state-change ease-state-change"
            >
              Subscribe
            </button>
          </form>
        )}
      </SectionContainer>
    </section>
  );
}
