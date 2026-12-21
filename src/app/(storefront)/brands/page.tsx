"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Search, Wrench } from "lucide-react";
import { DEV_BRANDS, type StorefrontBrand } from "@/lib/data/dev-storefront";
import { SectionContainer } from "@/components/ui";

const LETTERS = [
  "All",
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
  "H",
  "J",
  "K",
  "R",
  "S",
  "T",
  "W",
];

export default function BrandDirectoryPage() {
  const [query, setQuery] = React.useState("");
  const [letter, setLetter] = React.useState("All");
  const [spotlight, setSpotlight] = React.useState<StorefrontBrand>(
    DEV_BRANDS[0]!
  );

  const filteredBrands = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEV_BRANDS.filter((b) => {
      if (letter !== "All" && b.letter !== letter) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.tagline.toLowerCase().includes(q) ||
        b.categories.some((c) => c.toLowerCase().includes(q))
      );
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [query, letter]);

  return (
    <>
      {/* Page Header & Search Controls */}
      <section className="bg-surface border-b border-outline-variant py-gutter-xl">
        <SectionContainer className="flex flex-col gap-gutter-lg">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-gutter-xs font-body text-body-sm text-on-surface-variant"
          >
            <Link href="/" className="hover:text-primary">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-on-surface font-medium">
              Authorized Brand Directory
            </span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md">
            <div>
              <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
                Shop by Manufacturer
              </h1>
              <p className="font-body text-body-md text-on-surface-variant mt-gutter-xs max-w-2xl">
                Authorized residential &amp; commercial equipment and genuine
                OEM replacement parts across {DEV_BRANDS.length} manufacturers.
              </p>
            </div>

            <label className="relative flex items-center w-full lg:w-80">
              <span className="sr-only">Search manufacturers</span>
              <Search
                className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search brands (e.g. Exmark, Kohler)..."
                className="w-full pl-9 pr-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </label>
          </div>

          {/* Alphabetical Jump Bar */}
          <div className="flex flex-wrap items-center gap-1 pt-gutter-sm border-t border-outline-variant">
            {LETTERS.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLetter(l)}
                className={`px-2.5 py-1 rounded-sm font-label text-label-sm transition-colors ${
                  letter === l
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-low text-on-surface hover:bg-surface-container"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </SectionContainer>
      </section>

      {/* Architectural Brand Directory Grid */}
      <section className="py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-section-sm">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">
                All Manufacturers ({filteredBrands.length})
              </h2>
              <span className="font-body text-body-sm text-on-surface-variant">
                Click any brand to preview spotlight &amp; shop parts
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 bg-surface border-t border-l border-outline-variant">
              {filteredBrands.map((brand) => {
                const isSelected = spotlight.slug === brand.slug;
                return (
                  <div
                    key={brand.slug}
                    onClick={() => setSpotlight(brand)}
                    className={`p-gutter-lg border-r border-b border-outline-variant flex flex-col justify-between gap-gutter-md cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-surface-container"
                        : "hover:bg-surface-container-low"
                    }`}
                  >
                    <div className="flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <span className="font-headline text-title-lg text-on-surface">
                          {brand.name}
                        </span>
                        <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                          {brand.productCount} SKUs
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {brand.tagline}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-gutter-xs border-t border-outline-variant">
                      <Link
                        href={`/brands/${brand.slug}`}
                        className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline"
                      >
                        <span>Brand Page</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                      <Link
                        href={`/shop?category=mower-engine-parts&brand=${brand.slug}`}
                        className="font-label text-label-sm text-on-surface-variant hover:text-primary"
                      >
                        Parts Only
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Individual Brand Landing Spotlight */}
          <div className="bg-surface border border-outline-variant rounded-md p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-md">
              <div>
                <span className="font-label text-label-sm text-primary uppercase">
                  Authorized Brand Spotlight
                </span>
                <h2 className="font-headline text-headline-lg text-on-surface mt-0.5">
                  {spotlight.name}
                </h2>
                <p className="font-body text-body-md text-on-surface-variant mt-1">
                  {spotlight.tagline} · {spotlight.productCount} active
                  equipment &amp; OEM replacement SKUs.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <Link
                  href={`/brands/${spotlight.slug}`}
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                >
                  <span>Visit {spotlight.name} Page</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  href={`/shop?category=mower-engine-parts&brand=${spotlight.slug}`}
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 border border-primary text-primary rounded font-label text-label-md hover:bg-surface-container"
                >
                  <Wrench className="w-4 h-4" aria-hidden="true" />
                  <span>{spotlight.name} Parts</span>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              {spotlight.categories.map((cat) => (
                <Link
                  key={cat}
                  href={`/shop?brand=${spotlight.slug}`}
                  className="p-gutter-md bg-surface-container-low border border-outline-variant rounded hover:border-primary flex items-center justify-between transition-colors"
                >
                  <div>
                    <h3 className="font-title text-title-md text-on-surface">
                      {spotlight.name} {cat}
                    </h3>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Factory-spec equipment &amp; OEM parts
                    </span>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-primary shrink-0"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
