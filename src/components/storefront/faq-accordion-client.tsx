"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, HelpCircle, Search, X } from "lucide-react";
import type { StorefrontFaq } from "@/lib/data/dev-content";
import { cn } from "@/lib/utils";

const FAQ_GROUPS = [
  "All Topics",
  "Parts & Fitment",
  "Mowers & Freight",
  "Used Fleet & Warranty",
  "Orders & Returns",
] as const;

export function FaqAccordionClient({ faqs }: { faqs: StorefrontFaq[] }) {
  const [group, setGroup] =
    React.useState<(typeof FAQ_GROUPS)[number]>("All Topics");
  const [query, setQuery] = React.useState("");
  const [openId, setOpenId] = React.useState<string | null>(faqs[0]?.id ?? null);

  const countByGroup = React.useMemo(() => {
    const counts: Record<string, number> = { "All Topics": faqs.length };
    for (const f of faqs) {
      counts[f.group] = (counts[f.group] ?? 0) + 1;
    }
    return counts;
  }, [faqs]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return faqs.filter((f) => {
      if (group !== "All Topics" && f.group !== group) return false;
      if (!q) return true;
      return (
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        f.group.toLowerCase().includes(q)
      );
    });
  }, [faqs, group, query]);

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Elevated Search & Topic Filter Console */}
      <div className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface p-gutter-md shadow-[0_8px_28px_rgba(12,26,18,0.06)] sm:p-gutter-lg">
        <label className="relative flex items-center">
          <span className="sr-only">Search frequently asked questions</span>
          <Search
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-on-surface-variant"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search answers (e.g. LTL liftgate, 90-day warranty, OEM fitment, returns)..."
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-3 pl-10 pr-10 font-body text-[14.5px] text-on-surface placeholder:text-on-surface-variant/65 transition-colors focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-3 rounded p-1 text-on-surface-variant hover:text-on-surface"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </label>

        <div className="flex flex-wrap items-center gap-2">
          {FAQ_GROUPS.map((g) => {
            const count = countByGroup[g] ?? 0;
            const active = group === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => setGroup(g)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-label text-[12.5px] font-semibold transition-[transform,background-color,color,border-color] duration-150 active:scale-[0.97]",
                  active
                    ? "bg-primary text-on-primary shadow-xs"
                    : "border border-outline-variant bg-surface-container-low text-on-surface hover:border-primary/45 hover:text-primary"
                )}
              >
                <span>{g}</span>
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 font-mono text-[10.5px] tabular-nums",
                    active
                      ? "bg-white/15 text-accent"
                      : "bg-surface text-on-surface-variant"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Accordion Cards */}
      <div className="flex flex-col gap-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-outline-variant bg-surface p-gutter-xl text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-container text-primary">
              <HelpCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="font-headline text-title-lg text-on-surface">
              No answers matched &ldquo;{query.trim()}&rdquo;
            </p>
            <p className="max-w-md font-body text-body-sm text-on-surface-variant">
              Try a different keyword or reach out directly to our small-engine
              parts counter.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setGroup("All Topics");
                }}
                className="rounded-lg border border-outline-variant px-4 py-2 font-label text-label-sm font-semibold text-on-surface hover:border-primary hover:text-primary"
              >
                Show All Questions
              </button>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-label text-label-sm font-semibold text-on-primary hover:bg-secondary"
              >
                <span>Ask Our Counter</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          filtered.map((item, idx) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className={cn(
                  "overflow-hidden rounded-xl border bg-surface transition-[border-color,box-shadow] duration-150",
                  isOpen
                    ? "border-primary/45 shadow-[0_10px_28px_rgba(12,26,18,0.07)]"
                    : "border-outline-variant hover:border-primary/30"
                )}
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start justify-between gap-gutter-md px-gutter-lg py-gutter-md text-left transition-colors hover:bg-surface-container-low/60"
                >
                  <div className="flex items-start gap-3.5">
                    <span
                      className={cn(
                        "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold tabular-nums transition-colors",
                        isOpen
                          ? "bg-primary text-accent"
                          : "bg-surface-container text-on-surface-variant"
                      )}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div className="flex flex-col gap-1">
                      <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-primary">
                        {item.group}
                      </span>
                      <span className="font-title text-[15.5px] font-semibold leading-snug text-on-surface">
                        {item.question}
                      </span>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-[transform,border-color,color] duration-200",
                      isOpen
                        ? "rotate-180 border-primary/30 bg-primary-container text-primary"
                        : "border-outline-variant text-on-surface-variant"
                    )}
                  >
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  </span>
                </button>
                {isOpen && (
                  <div className="border-t border-outline-variant/75 bg-surface-container-low/35 px-gutter-lg py-gutter-md pl-[4.25rem] font-body text-body-md leading-relaxed text-on-surface-variant">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
