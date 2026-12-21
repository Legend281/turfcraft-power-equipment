"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Search } from "lucide-react";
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
  const [group, setGroup] = React.useState<(typeof FAQ_GROUPS)[number]>("All Topics");
  const [query, setQuery] = React.useState("");
  const [openId, setOpenId] = React.useState<string | null>(faqs[0]?.id ?? null);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return faqs.filter((f) => {
      if (group !== "All Topics" && f.group !== group) return false;
      if (!q) return true;
      return (
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q)
      );
    });
  }, [faqs, group, query]);

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Filter + Search Bar */}
      <div className="bg-surface border border-outline-variant rounded-md p-gutter-md flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-xs">
          {FAQ_GROUPS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGroup(g)}
              className={cn(
                "px-gutter-md py-2 rounded font-label text-label-md transition-colors",
                group === g
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-low text-on-surface border border-outline-variant hover:border-primary"
              )}
            >
              {g}
            </button>
          ))}
        </div>

        <label className="relative flex items-center w-full lg:w-72">
          <span className="sr-only">Search frequently asked questions</span>
          <Search
            className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search questions (freight, warranty, OEM)..."
            className="w-full pl-9 pr-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </label>
      </div>

      {/* Accordion Items */}
      <div className="flex flex-col gap-gutter-sm">
        {filtered.length === 0 ? (
          <div className="bg-surface border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <p className="font-headline text-title-lg text-on-surface">
              No answers matched &ldquo;{query}&rdquo;
            </p>
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline"
            >
              <span>Ask our parts counter directly</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          filtered.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className="bg-surface border border-outline-variant rounded-md overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  className="w-full text-left px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md hover:bg-surface-container-low transition-colors"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-label-sm text-primary uppercase">
                      {item.group}
                    </span>
                    <span className="font-title text-title-md text-on-surface">
                      {item.question}
                    </span>
                  </div>
                  <ChevronDown
                    className={cn(
                      "w-5 h-5 text-on-surface-variant shrink-0 transition-transform duration-state-change",
                      isOpen && "rotate-180 text-primary"
                    )}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-gutter-lg pb-gutter-lg pt-1 border-t border-outline-variant font-body text-body-md text-on-surface-variant leading-relaxed">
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
