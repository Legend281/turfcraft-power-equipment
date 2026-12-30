"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Droplets,
  Gauge,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Wrench,
  X,
} from "lucide-react";
import type { StorefrontProduct } from "@/lib/data/dev-storefront";
import { cn, formatMoney } from "@/lib/utils";
import { PaginationBar, SectionContainer, usePagination } from "@/components/ui";
import { UsedFleetHeroSlider } from "@/components/storefront/used-fleet-hero-slider";
import { ProductCard } from "@/components/storefront/product-card";
import { ProductListRow } from "@/components/storefront/product-list-row";

type DealTabId = "all" | "used" | "refurbished" | "clearance";
type SortMode = "savings" | "price-asc" | "price-desc" | "hours-asc";

const DEAL_TABS: { id: DealTabId; label: string }[] = [
  { id: "all", label: "All Used & Deals" },
  { id: "used", label: "Certified Used Fleet" },
  { id: "refurbished", label: "Reconditioned & Demo" },
  { id: "clearance", label: "Seasonal New & Part Deals" },
];

const DEAL_CATEGORY_CARDS: {
  id: Exclude<DealTabId, "all">;
  title: string;
  subtitle: string;
  guarantee: string;
  icon: typeof Award;
}[] = [
  {
    id: "used",
    title: "Certified Used Commercial Fleet",
    subtitle: "Low-hour commercial trade-ins with verified engine hours",
    guarantee: "42-point shop certified · 90-day powertrain guarantee",
    icon: Award,
  },
  {
    id: "refurbished",
    title: "Reconditioned & Dealer Demo",
    subtitle: "Refreshed estate tractors & lightly run showroom units",
    guarantee: "New belts, fresh OEM oil, balanced blades & tested battery",
    icon: Sparkles,
  },
  {
    id: "clearance",
    title: "Seasonal New & Part Markdowns",
    subtitle: "Limited-time savings on brand-new mowers, engines & kits",
    guarantee: "Full factory warranty · Same-day dispatch on in-stock kits",
    icon: Tag,
  },
];

interface UsedFleetCatalogClientProps {
  products: StorefrontProduct[];
}

export function UsedFleetCatalogClient({
  products,
}: UsedFleetCatalogClientProps) {
  const [tab, setTab] = React.useState<DealTabId>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedBrand, setSelectedBrand] = React.useState("all");
  const [sortBy, setSortBy] = React.useState<SortMode>("savings");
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

  const tabCounts = React.useMemo(() => {
    const counts: Record<DealTabId, number> = {
      all: products.length,
      used: 0,
      refurbished: 0,
      clearance: 0,
    };
    for (const p of products) {
      if (p.condition === "used") counts.used += 1;
      else if (p.condition === "refurbished") counts.refurbished += 1;
      else counts.clearance += 1;
    }
    return counts;
  }, [products]);

  const totalSavingsCents = React.useMemo(() => {
    return products.reduce((sum, p) => {
      if (p.salePriceCents != null && p.salePriceCents < p.priceCents) {
        return sum + (p.priceCents - p.salePriceCents);
      }
      return sum;
    }, 0);
  }, [products]);

  const filteredDeals = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = products.filter((p) => {
      if (tab === "used" && p.condition !== "used") return false;
      if (tab === "refurbished" && p.condition !== "refurbished") return false;
      if (tab === "clearance" && p.condition !== "new") return false;
      if (selectedBrand !== "all" && p.brandSlug !== selectedBrand) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.mpn.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const priceA = a.salePriceCents ?? a.priceCents;
      const priceB = b.salePriceCents ?? b.priceCents;
      const saveA = Math.max(0, a.priceCents - priceA);
      const saveB = Math.max(0, b.priceCents - priceB);

      if (sortBy === "price-asc") return priceA - priceB;
      if (sortBy === "price-desc") return priceB - priceA;
      if (sortBy === "hours-asc") {
        const hrsA = a.usedHours ?? Number.MAX_SAFE_INTEGER;
        const hrsB = b.usedHours ?? Number.MAX_SAFE_INTEGER;
        return hrsA - hrsB;
      }
      return saveB - saveA;
    });
  }, [products, tab, selectedBrand, searchQuery, sortBy]);

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
    resetPage,
  } = usePagination(filteredDeals, 24);

  React.useEffect(() => {
    resetPage();
  }, [tab, selectedBrand, searchQuery, sortBy, resetPage]);

  // Client-only GSAP card reveal ripple on filter/view change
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
      const cards = gridRef.current.querySelectorAll("[data-deal-card]");
      if (!cards.length) return;
      gsap.fromTo(
        cards,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.34,
          stagger: 0.045,
          ease: "power2.out",
          clearProps: "transform,opacity",
        }
      );
    })();

    return () => {
      active = false;
    };
  }, [tab, selectedBrand, searchQuery, sortBy, viewMode, page]);

  const hasActiveFilters =
    tab !== "all" ||
    selectedBrand !== "all" ||
    searchQuery.trim().length > 0;

  function resetAllFilters() {
    setTab("all");
    setSelectedBrand("all");
    setSearchQuery("");
  }

  function handleHeroSearchSubmit() {
    catalogRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      {/* Automatic 3-Slide Hero matching Homepage Hero architecture */}
      <UsedFleetHeroSlider
        query={searchQuery}
        onQueryChange={setSearchQuery}
        onSearchSubmit={handleHeroSearchSubmit}
      />

      {/* Plain-English 3-Bucket Savings Guide */}
      <section className="bg-surface border-b border-outline-variant py-gutter-xl">
        <SectionContainer className="flex flex-col gap-gutter-md">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-sm">
            <div>
              <span className="font-label text-label-sm text-primary uppercase tracking-wider">
                3 Ways to Save at TurfCraft Power Equipment
              </span>
              <h2 className="font-headline text-headline-md text-on-surface mt-0.5">
                Choose Used Fleet, Reconditioned, or Seasonal Markdowns
              </h2>
            </div>
            {totalSavingsCents > 0 && (
              <span className="inline-flex items-center gap-gutter-xs self-start md:self-auto px-gutter-md py-1.5 bg-primary-container text-on-primary-container rounded font-mono text-mono-sm">
                <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {formatMoney(totalSavingsCents)} in combined active markdowns
                </span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            {DEAL_CATEGORY_CARDS.map((card) => {
              const Icon = card.icon;
              const isSelected = tab === card.id;
              const count = tabCounts[card.id];
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    setTab(isSelected ? "all" : card.id);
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
                      {count} {count === 1 ? "offer" : "offers"}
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
                    {card.guarantee}
                  </p>
                </button>
              );
            })}
          </div>
        </SectionContainer>
      </section>

      {/* Filter Toolbar + Deals Grid */}
      <section ref={catalogRef} className="py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-gutter-xl">
          {/* Interactive Filter & Sort Bar */}
          <div className="bg-surface border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
              <div className="flex flex-wrap items-center gap-gutter-xs">
                {DEAL_TABS.map((t) => {
                  const isActive = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-gutter-md py-2 rounded font-label text-label-md transition-colors",
                        isActive
                          ? "bg-primary text-on-primary"
                          : "bg-surface-container-low text-on-surface border border-outline-variant hover:border-primary"
                      )}
                    >
                      <span>{t.label}</span>
                      <span
                        className={cn(
                          "font-mono text-xs px-1.5 py-0.5 rounded-sm",
                          isActive
                            ? "bg-secondary text-accent"
                            : "bg-surface text-on-surface-variant"
                        )}
                      >
                        {tabCounts[t.id]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <label className="relative flex items-center flex-1 sm:flex-none sm:w-56">
                  <span className="sr-only">Filter used fleet and deals</span>
                  <Search
                    className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter brand or model..."
                    className="w-full pl-9 pr-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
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
                  <span className="sr-only">Sort deals</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortMode)}
                    className="pl-3 pr-9 py-2 bg-surface-container-low border border-outline-variant rounded font-label text-label-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    <option value="savings">Sort: Biggest Savings</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="hours-asc">Lowest Engine Hours</option>
                  </select>
                </label>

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

            {/* Active Filter Summary */}
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
              <p className="font-body text-body-sm text-on-surface-variant">
                Showing{" "}
                <strong className="text-on-surface">
                  {filteredDeals.length}
                </strong>{" "}
                of {products.length} active certified units &amp; seasonal
                offers
              </p>

              {hasActiveFilters && (
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  {tab !== "all" && (
                    <button
                      type="button"
                      onClick={() => setTab("all")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-container text-on-primary-container rounded-sm font-label text-label-sm"
                    >
                      <span>
                        {DEAL_TABS.find((t) => t.id === tab)?.label ?? tab}
                      </span>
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
                  {searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-container text-on-primary-container rounded-sm font-body text-xs"
                    >
                      <span>&ldquo;{searchQuery.trim()}&rdquo;</span>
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

          {/* Results Grid / List */}
          {filteredDeals.length === 0 ? (
            <div className="bg-surface border border-outline-variant rounded-md p-section-sm text-center flex flex-col items-center gap-gutter-md">
              <div className="w-12 h-12 rounded-full bg-surface-container-low border border-outline-variant flex items-center justify-center text-primary">
                <Tag className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="max-w-md flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-headline-sm text-on-surface">
                  No Used Units or Deals Match That Filter
                </h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Used trade-ins turn over quickly. Reset your filters to see
                  every unit currently certified on our lot or browse brand-new
                  equipment.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Show All Deals</span>
                </button>
                <Link
                  href="/categories/zero-turn-riding"
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 bg-surface-container-low border border-outline-variant text-on-surface rounded font-label text-label-md hover:border-primary"
                >
                  <span>Browse New Mowers</span>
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
                {paginatedItems.map((item) => (
                  <div key={item.id} data-deal-card className="h-full">
                    <ProductCard
                      product={item}
                      ctaLabel={item.condition === "new" ? "Add" : "Reserve"}
                      showShortDescription
                    />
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
                itemLabel="units"
                scrollTargetRef={catalogRef}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-lg">
              <div ref={gridRef} className="flex flex-col gap-gutter-md">
                {paginatedItems.map((item) => (
                  <div key={item.id} data-deal-card>
                    <ProductListRow product={item} />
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
                itemLabel="units"
                scrollTargetRef={catalogRef}
              />
            </div>
          )}

          {/* 4-Point Shop Inspection Standard Card */}
          <div
            id="inspection"
            className="bg-surface border border-outline-variant rounded-md p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg"
          >
            <div className="border-b border-outline-variant pb-gutter-md flex flex-col md:flex-row md:items-end justify-between gap-gutter-sm">
              <div>
                <span className="font-label text-label-sm text-primary uppercase">
                  TurfCraft Power Equipment Certification
                </span>
                <h2 className="font-headline text-headline-md text-on-surface mt-0.5">
                  What Every Certified Used Unit Passes Before Listing
                </h2>
              </div>
              <span className="font-label text-label-sm text-primary bg-primary-container px-gutter-sm py-1 rounded self-start md:self-auto">
                Backed by 90-Day Powertrain Guarantee
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
              {[
                {
                  icon: Gauge,
                  title: "1. Compression & Leak-Down",
                  desc: "Every cylinder compression-tested to verify factory-spec ring and valve seal.",
                },
                {
                  icon: ShieldCheck,
                  title: "2. Hydrostatic Pressure Test",
                  desc: "Dual pumps and wheel motors load-tested at operating temperature under load.",
                },
                {
                  icon: Droplets,
                  title: "3. Fresh OEM Fluids & Filters",
                  desc: "New engine oil, hydro oil, air/fuel filters, and OEM spark plugs installed.",
                },
                {
                  icon: Wrench,
                  title: "4. Deck & Spindle Rebuild",
                  desc: "Spindles checked for runout, blades sharpened/balanced, belts replaced as needed.",
                },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.title}
                    className="bg-surface-container-low border border-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs"
                  >
                    <div className="flex items-center gap-gutter-xs font-title text-title-sm text-on-surface">
                      <Icon
                        className="w-4 h-4 text-primary shrink-0"
                        aria-hidden="true"
                      />
                      <span>{step.title}</span>
                    </div>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {step.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Commercial Fleet Trade-In & Buyout Band */}
          <div className="bg-primary text-on-primary border border-secondary rounded-md p-gutter-lg lg:p-gutter-xl flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-lg">
            <div className="max-w-2xl flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-accent uppercase tracking-wider">
                Commercial Fleet Trade-In Desk
              </span>
              <h2 className="font-headline text-headline-md text-surface">
                Upgrading Your Commercial Mowing Crew?
              </h2>
              <p className="font-body text-body-md text-on-charcoal">
                Trade in your current Exmark, Ferris, Scag, or Husqvarna
                zero-turn toward a new commercial unit. Fast 24-hour fleet
                valuations based on model year and verified engine hours.
              </p>
            </div>
            <Link
              href="/account"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 bg-accent text-on-accent font-label text-label-lg rounded hover:bg-accent-container transition-colors shrink-0 self-start lg:self-auto"
            >
              <span>Manage Fleet Account</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
