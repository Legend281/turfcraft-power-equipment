"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Cog,
  Disc,
  Gauge,
  LayoutGrid,
  List,
  QrCode,
  RotateCcw,
  Wrench,
  X,
} from "lucide-react";
import type { StorefrontProduct } from "@/lib/data/dev-storefront";
import { cn, normalizePartNumber } from "@/lib/utils";
import { PaginationBar, SectionContainer, usePagination } from "@/components/ui";
import { PartsHeroSlider } from "@/components/storefront/parts-hero-slider";
import { ProductCard } from "@/components/storefront/product-card";
import { ProductListRow } from "@/components/storefront/product-list-row";

type PartGroupTab =
  | "All Parts & Engines"
  | "Deck & Blades"
  | "Engine & Tune-Up"
  | "Drivetrain & Tires";

type SortMode = "featured" | "price-asc" | "price-desc" | "rating";

const SUBSYSTEM_CARDS: {
  id: Exclude<PartGroupTab, "All Parts & Engines">;
  title: string;
  subtitle: string;
  examples: string;
  icon: typeof Disc;
}[] = [
  {
    id: "Deck & Blades",
    title: "Deck, Spindles & Blades",
    subtitle: "Fix deck vibration & restore a sharp cut",
    examples: "Deck rebuild kits · Spindles · High-lift blades · Kevlar belts",
    icon: Disc,
  },
  {
    id: "Engine & Tune-Up",
    title: "Crate Engines & Tune-Up",
    subtitle: "Repower worn mowers or service annually",
    examples: "Kohler & Vanguard V-Twins · Oil/air filters · Spark plugs",
    icon: Cog,
  },
  {
    id: "Drivetrain & Tires",
    title: "Hydrostatic & Drivetrain",
    subtitle: "Restore drive power & smooth tracking",
    examples: "Hydro-Gear transaxles · Hydraulic filters · Pulleys & casters",
    icon: Gauge,
  },
];

interface PartsCatalogClientProps {
  products: StorefrontProduct[];
}

export function PartsCatalogClient({ products }: PartsCatalogClientProps) {
  const [mpnQuery, setMpnQuery] = React.useState("");
  const [activeTab, setActiveTab] =
    React.useState<PartGroupTab>("All Parts & Engines");
  const [selectedBrand, setSelectedBrand] = React.useState<string>("all");
  const [sortBy, setSortBy] = React.useState<SortMode>("featured");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");

  const catalogRef = React.useRef<HTMLElement>(null);
  const gridRef = React.useRef<HTMLDivElement>(null);

  const brands = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      map.set(p.brandSlug, p.brandName);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [products]);

  const groupCounts = React.useMemo(() => {
    const counts: Record<PartGroupTab, number> = {
      "All Parts & Engines": products.length,
      "Deck & Blades": 0,
      "Engine & Tune-Up": 0,
      "Drivetrain & Tires": 0,
    };
    for (const p of products) {
      if (p.partGroup && p.partGroup in counts) {
        counts[p.partGroup] += 1;
      }
    }
    return counts;
  }, [products]);

  const filteredParts = React.useMemo(() => {
    const norm = normalizePartNumber(mpnQuery);
    const low = mpnQuery.trim().toLowerCase();

    const list = products.filter((p) => {
      if (activeTab !== "All Parts & Engines" && p.partGroup !== activeTab) {
        return false;
      }
      if (selectedBrand !== "all" && p.brandSlug !== selectedBrand) {
        return false;
      }
      if (!low) return true;
      return (
        p.name.toLowerCase().includes(low) ||
        p.shortDescription.toLowerCase().includes(low) ||
        p.brandName.toLowerCase().includes(low) ||
        normalizePartNumber(p.mpn).includes(norm) ||
        normalizePartNumber(p.sku).includes(norm) ||
        p.crossReferenceMpns.some((x) => normalizePartNumber(x).includes(norm))
      );
    });

    return [...list].sort((a, b) => {
      const priceA = a.salePriceCents ?? a.priceCents;
      const priceB = b.salePriceCents ?? b.priceCents;
      if (sortBy === "price-asc") return priceA - priceB;
      if (sortBy === "price-desc") return priceB - priceA;
      if (sortBy === "rating") return b.rating - a.rating;
      return (b.isBestseller ? 1 : 0) - (a.isBestseller ? 1 : 0);
    });
  }, [products, activeTab, selectedBrand, mpnQuery, sortBy]);

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
    resetPage,
  } = usePagination(filteredParts, 24);

  React.useEffect(() => {
    resetPage();
  }, [activeTab, selectedBrand, mpnQuery, sortBy, resetPage]);

  // Client-only GSAP card reveal ripple when filters or view mode change
  React.useEffect(() => {
    let active = true;
    const container = gridRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    (async () => {
      const gsapModule = await import("gsap");
      if (!active || !gridRef.current) return;
      const gsap = gsapModule.gsap ?? gsapModule.default;
      const cards = gridRef.current.querySelectorAll("[data-part-card]");
      if (!cards.length) return;
      gsap.fromTo(
        cards,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.34,
          stagger: 0.04,
          ease: "power2.out",
          clearProps: "transform,opacity",
        }
      );
    })();

    return () => {
      active = false;
    };
  }, [activeTab, selectedBrand, mpnQuery, sortBy, viewMode, page]);

  const hasActiveFilters =
    activeTab !== "All Parts & Engines" ||
    selectedBrand !== "all" ||
    mpnQuery.trim().length > 0;

  function resetAllFilters() {
    setActiveTab("All Parts & Engines");
    setSelectedBrand("all");
    setMpnQuery("");
  }

  function handleHeroSearchSubmit() {
    catalogRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      {/* Automatic 3-Slide Hero matching Homepage Hero architecture */}
      <PartsHeroSlider
        query={mpnQuery}
        onQueryChange={setMpnQuery}
        onSearchSubmit={handleHeroSearchSubmit}
      />

      {/* Plain-English Subsystem Guide — Instantly Clarifies What This Page Sells */}
      <section className="bg-surface border-b border-outline-variant py-gutter-xl">
        <SectionContainer className="flex flex-col gap-gutter-md">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-sm">
            <div>
              <span className="font-label text-label-sm text-primary uppercase tracking-wider">
                Browse by Repair Area
              </span>
              <h2 className="font-headline text-headline-md text-on-surface mt-0.5">
                What Part or Engine Are You Replacing?
              </h2>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant max-w-md">
              Select a subsystem below to filter OEM parts and replacement
              engines—or search by your exact manufacturer part number (MPN).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            {SUBSYSTEM_CARDS.map((card) => {
              const Icon = card.icon;
              const isSelected = activeTab === card.id;
              const count = groupCounts[card.id];
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(isSelected ? "All Parts & Engines" : card.id);
                    catalogRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }}
                  className={cn(
                    "group text-left rounded-md border p-gutter-lg transition-all duration-state-change flex flex-col gap-gutter-sm",
                    isSelected
                      ? "bg-primary text-on-primary border-primary shadow-md"
                      : "bg-surface-container-low hover:bg-surface border-outline-variant hover:border-primary"
                  )}
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <div
                      className={cn(
                        "w-10 h-10 rounded flex items-center justify-center shrink-0 transition-colors",
                        isSelected
                          ? "bg-secondary text-accent"
                          : "bg-primary-container text-primary group-hover:bg-primary group-hover:text-accent"
                      )}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span
                      className={cn(
                        "px-2.5 py-0.5 rounded-sm font-mono text-mono-sm",
                        isSelected
                          ? "bg-accent text-on-accent font-semibold"
                          : "bg-surface border border-outline-variant text-on-surface-variant"
                      )}
                    >
                      {count} {count === 1 ? "item" : "items"}
                    </span>
                  </div>

                  <div>
                    <h3
                      className={cn(
                        "font-title text-title-md",
                        isSelected ? "text-surface" : "text-on-surface"
                      )}
                    >
                      {card.title}
                    </h3>
                    <p
                      className={cn(
                        "font-body text-body-sm mt-0.5",
                        isSelected
                          ? "text-on-charcoal"
                          : "text-on-surface-variant"
                      )}
                    >
                      {card.subtitle}
                    </p>
                  </div>

                  <p
                    className={cn(
                      "font-body text-xs pt-gutter-xs border-t mt-auto",
                      isSelected
                        ? "border-secondary text-accent"
                        : "border-outline-variant text-on-surface-variant"
                    )}
                  >
                    {card.examples}
                  </p>
                </button>
              );
            })}
          </div>
        </SectionContainer>
      </section>

      {/* Filter Toolbar & Catalog Results */}
      <section ref={catalogRef} className="py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-gutter-xl">
          {/* Interactive Filter Bar */}
          <div className="bg-surface border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
              {/* Part Group Pills */}
              <div className="flex flex-wrap items-center gap-gutter-xs">
                {(
                  [
                    "All Parts & Engines",
                    "Deck & Blades",
                    "Engine & Tune-Up",
                    "Drivetrain & Tires",
                  ] as const
                ).map((tab) => {
                  const isActive = activeTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveTab(tab)}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-gutter-md py-2 rounded font-label text-label-md transition-colors",
                        isActive
                          ? "bg-primary text-on-primary"
                          : "bg-surface-container-low text-on-surface border border-outline-variant hover:border-primary"
                      )}
                    >
                      <span>{tab}</span>
                      <span
                        className={cn(
                          "font-mono text-xs px-1.5 py-0.5 rounded-sm",
                          isActive
                            ? "bg-secondary text-accent"
                            : "bg-surface text-on-surface-variant"
                        )}
                      >
                        {groupCounts[tab]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Quick MPN Input + Brand + Sort + Grid/List */}
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <label className="relative flex items-center flex-1 sm:flex-none sm:w-64">
                  <span className="sr-only">Filter by OEM part number</span>
                  <QrCode
                    className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={mpnQuery}
                    onChange={(e) => setMpnQuery(e.target.value)}
                    placeholder="MPN (918-04822B, KT735)..."
                    className="w-full pl-9 pr-3 py-2 bg-surface-container-low border border-outline-variant rounded font-mono text-mono-sm text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>

                <label className="inline-flex items-center">
                  <span className="sr-only">Filter by brand</span>
                  <select
                    value={selectedBrand}
                    onChange={(e) => setSelectedBrand(e.target.value)}
                    className="pl-3 pr-9 py-2 bg-surface-container-low border border-outline-variant rounded font-label text-label-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    <option value="all">All Brands</option>
                    {brands.map(([slug, name]) => (
                      <option key={slug} value={slug}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="inline-flex items-center">
                  <span className="sr-only">Sort parts</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortMode)}
                    className="pl-3 pr-9 py-2 bg-surface-container-low border border-outline-variant rounded font-label text-label-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    <option value="featured">Sort: Best Sellers</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="rating">Highest Rated</option>
                  </select>
                </label>

                {/* Grid / Technical List Toggle */}
                <div
                  className="inline-flex items-center bg-surface-container-low border border-outline-variant rounded p-0.5"
                  role="group"
                  aria-label="Product view layout"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    aria-pressed={viewMode === "grid"}
                    title="Grid view"
                    className={cn(
                      "p-1.5 rounded-sm transition-colors",
                      viewMode === "grid"
                        ? "bg-primary text-on-primary"
                        : "text-on-surface-variant hover:text-on-surface"
                    )}
                  >
                    <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    aria-pressed={viewMode === "list"}
                    title="Technical list view"
                    className={cn(
                      "p-1.5 rounded-sm transition-colors",
                      viewMode === "list"
                        ? "bg-primary text-on-primary"
                        : "text-on-surface-variant hover:text-on-surface"
                    )}
                  >
                    <List className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Active Filter Summary Row */}
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
              <p className="font-body text-body-sm text-on-surface-variant">
                Showing{" "}
                <strong className="text-on-surface">
                  {filteredParts.length}
                </strong>{" "}
                of {products.length} genuine OEM parts &amp; crate engines
              </p>

              {hasActiveFilters && (
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  {activeTab !== "All Parts & Engines" && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("All Parts & Engines")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-container text-on-primary-container rounded-sm font-label text-label-sm"
                    >
                      <span>{activeTab}</span>
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                  {selectedBrand !== "all" && (
                    <button
                      type="button"
                      onClick={() => setSelectedBrand("all")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-container text-on-primary-container rounded-sm font-label text-label-sm"
                    >
                      <span>
                        {brands.find(([s]) => s === selectedBrand)?.[1] ??
                          selectedBrand}
                      </span>
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                  {mpnQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => setMpnQuery("")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-container text-on-primary-container rounded-sm font-mono text-xs"
                    >
                      <span>MPN: {mpnQuery.trim()}</span>
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex items-center gap-1 px-2 py-1 text-primary hover:underline font-label text-label-sm"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Clear All</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Parts Results Grid or Technical List */}
          {filteredParts.length === 0 ? (
            <div className="bg-surface border border-outline-variant rounded-md p-section-sm text-center flex flex-col items-center gap-gutter-md">
              <div className="w-12 h-12 rounded-full bg-surface-container-low border border-outline-variant flex items-center justify-center text-primary">
                <Wrench className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="max-w-md flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-headline-sm text-on-surface">
                  No OEM Parts Matched Your Filter
                </h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Try clearing your search or browse parts organized directly by
                  mower and engine manufacturer.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Reset Filters</span>
                </button>
                <Link
                  href="/brands"
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 bg-surface-container-low border border-outline-variant text-on-surface rounded font-label text-label-md hover:border-primary"
                >
                  <span>Browse All Brands</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : viewMode === "grid" ? (
            <div className="flex flex-col gap-gutter-lg">
              <div
                ref={gridRef}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch"
              >
                {paginatedItems.map((part) => (
                  <div key={part.id} data-part-card className="h-full">
                    <ProductCard product={part} showShortDescription />
                  </div>
                ))}
              </div>
              <PaginationBar
                page={page}
                totalPages={totalPages}
                totalItems={totalItems}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                pageSizeOptions={[12, 24, 48]}
                itemLabel="parts"
                scrollTargetRef={catalogRef}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-lg">
              <div ref={gridRef} className="flex flex-col gap-gutter-md">
                {paginatedItems.map((part) => (
                  <div key={part.id} data-part-card>
                    <ProductListRow product={part} />
                  </div>
                ))}
              </div>
              <PaginationBar
                page={page}
                totalPages={totalPages}
                totalItems={totalItems}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                pageSizeOptions={[12, 24, 48]}
                itemLabel="parts"
                scrollTargetRef={catalogRef}
              />
            </div>
          )}

          {/* Helpful Brand Directory Callout */}
          <div className="bg-primary text-on-primary rounded-md border border-secondary p-gutter-lg lg:p-gutter-xl flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs max-w-2xl">
              <span className="font-label text-label-sm text-accent uppercase tracking-wider">
                Looking for a Specific Manufacturer?
              </span>
              <h2 className="font-headline text-headline-md text-surface">
                Browse Parts &amp; Engines Across 45 Authorized Brands
              </h2>
              <p className="font-body text-body-md text-on-charcoal">
                Jump straight into John Deere, Cub Cadet, Toro, Husqvarna,
                Exmark, Kohler, or Briggs &amp; Stratton inventory—or filter the
                full catalog by part number, condition, and shipping method.
              </p>
            </div>
            <Link
              href="/brands"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3 bg-accent text-on-accent rounded font-label text-label-lg hover:bg-accent-container transition-colors shrink-0"
            >
              <Wrench className="w-4 h-4" aria-hidden="true" />
              <span>Browse by Brand</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Replacement Engine Crankshaft Fitment Checklist */}
          <div
            id="crankshaft-guide"
            className="bg-surface border border-outline-variant rounded-md p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg"
          >
            <div className="border-b border-outline-variant pb-gutter-md">
              <span className="font-label text-label-sm text-primary uppercase">
                Small-Engine Technical Verification
              </span>
              <h2 className="font-headline text-headline-md text-on-surface mt-0.5">
                Replacement Engine Crankshaft Fitment Checklist
              </h2>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                Verify these four measurements on your old engine before
                ordering a crate Kohler or Briggs &amp; Stratton replacement.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
              {[
                {
                  title: "1. Shaft Orientation",
                  desc: "Confirm Vertical Shaft (riding & zero-turn mowers) vs. Horizontal Shaft (log splitters, pumps, commercial walk-behinds).",
                },
                {
                  title: "2. Diameter & Length",
                  desc: 'Measure crankshaft diameter (typically 1" or 1-1/8") and exact length from oil seal to shaft tip (e.g. 3.16").',
                },
                {
                  title: "3. Charging & Wiring Plug",
                  desc: "Check amperage (15A vs. 20A regulated) and PTO clutch / voltage regulator harness connector style.",
                },
                {
                  title: "4. Exhaust & Muffler Bolt",
                  desc: "Confirm starter side exhaust orientation and bolt-pattern spacing for your mower's existing muffler shield.",
                },
              ].map((step) => (
                <div
                  key={step.title}
                  className="bg-surface-container-low border border-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs"
                >
                  <div className="flex items-center gap-gutter-xs font-title text-title-sm text-on-surface">
                    <CheckCircle2
                      className="w-4 h-4 text-primary shrink-0"
                      aria-hidden="true"
                    />
                    <span>{step.title}</span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
