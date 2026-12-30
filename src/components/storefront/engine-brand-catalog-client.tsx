"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  Cog,
  LayoutGrid,
  List,
  Phone,
  Recycle,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import {
  getEffectivePriceCents,
  type StorefrontBrand,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import { cn, normalizePartNumber } from "@/lib/utils";
import { PaginationBar, SectionContainer, usePagination } from "@/components/ui";
import { ProductCard } from "./product-card";
import { ProductListRow } from "./product-list-row";
import { useStorefront } from "./storefront-provider";
import {
  getEngineDisplayName,
  getEngineFamiliesLabel,
} from "@/lib/data/engine-brands";

type ConditionFilter = "all" | "new" | "used";
type SortKey = "featured" | "price-asc" | "price-desc";

interface EngineBrandCatalogClientProps {
  brand: StorefrontBrand;
  products: StorefrontProduct[];
  allEngineBrands: StorefrontBrand[];
}

/**
 * Direct Brand -> Products view for Lawn Mower Engine Brands (/engines/[brand]).
 * No intermediate model selection step: visitors immediately browse all engines
 * and engine replacement parts for the chosen engine manufacturer.
 */
export function EngineBrandCatalogClient({
  brand,
  products,
  allEngineBrands,
}: EngineBrandCatalogClientProps) {
  const { storeSettings } = useStorefront();
  const displayName = getEngineDisplayName(brand);
  const families = getEngineFamiliesLabel(brand);

  const [query, setQuery] = React.useState("");
  const [condition, setCondition] = React.useState<ConditionFilter>("all");
  const [sortBy, setSortBy] = React.useState<SortKey>("featured");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");
  const listRef = React.useRef<HTMLDivElement>(null);

  const newCount = React.useMemo(
    () => products.filter((p) => p.condition === "new").length,
    [products]
  );
  const usedCount = React.useMemo(
    () => products.filter((p) => p.condition !== "new").length,
    [products]
  );

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const normQ = normalizePartNumber(query);

    const list = products.filter((p) => {
      if (condition === "new" && p.condition !== "new") return false;
      if (condition === "used" && p.condition === "new") return false;
      if (!q) return true;
      const matchesCode =
        normQ.length > 0 &&
        (normalizePartNumber(p.mpn).includes(normQ) ||
          normalizePartNumber(p.sku).includes(normQ) ||
          p.crossReferenceMpns.some((m) =>
            normalizePartNumber(m).includes(normQ)
          ));
      return (
        matchesCode ||
        p.name.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "price-asc") {
        return getEffectivePriceCents(a) - getEffectivePriceCents(b);
      }
      if (sortBy === "price-desc") {
        return getEffectivePriceCents(b) - getEffectivePriceCents(a);
      }
      return Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
    });
  }, [products, condition, query, sortBy]);

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    paginatedItems,
  } = usePagination(filtered, 24);

  return (
    <>
      {/* Editorial Engine Brand Header */}
      <section className="relative bg-charcoal text-on-charcoal overflow-hidden border-b border-secondary min-h-[320px] flex items-center py-section-sm">
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/banners/parts-hero-vtwin-engine.jpg"
            alt={`${displayName} Engines & Parts`}
            className="w-full h-full object-cover object-center"
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1710]/94 via-[#0F2418]/78 to-[#0F2418]/22"
        />

        <div className="relative z-10">
          <SectionContainer className="flex flex-col gap-gutter-md">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-gutter-xs font-body text-body-sm text-accent"
            >
              <Link href="/" className="hover:underline">
                Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <Link href="/engines" className="hover:underline">
                Engines
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-surface font-medium">{displayName}</span>
            </nav>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md">
              <div className="max-w-2xl flex flex-col gap-gutter-xs">
                <div className="inline-flex items-center gap-gutter-xs self-start px-gutter-sm py-1 bg-primary/95 border border-secondary rounded-sm">
                  <Cog className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  <span className="font-label text-label-sm uppercase tracking-wider text-surface">
                    Engine Brand · {families}
                  </span>
                </div>
                <h1 className="font-display text-display-md-mobile md:text-display-lg text-surface text-balance mt-1">
                  {displayName} Engines &amp; Parts
                </h1>
                <p className="font-body text-body-lg text-on-charcoal/90 text-pretty">
                  Browse crate replacement engines, tune-up kits, carburetors,
                  starters, and OEM service parts for {displayName} engines.
                  Verify crankshaft and spec numbers before ordering.
                </p>
              </div>

              <Link
                href="/engines"
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 bg-surface/10 hover:bg-surface/20 border border-secondary text-surface rounded font-label text-label-md transition-colors self-start lg:self-auto shrink-0"
              >
                <ArrowLeft className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>All Engine Brands ({allEngineBrands.length})</span>
              </Link>
            </div>

            {/* Quick Engine Brand Switcher */}
            <div className="pt-gutter-sm border-t border-secondary flex flex-wrap items-center gap-1.5">
              <span className="font-label text-xs text-on-charcoal/75 uppercase mr-1">
                Engine Brands:
              </span>
              {allEngineBrands.map((eb) => {
                const active = eb.slug === brand.slug;
                return (
                  <Link
                    key={eb.slug}
                    href={`/engines/${eb.slug}`}
                    className={cn(
                      "px-2.5 py-1 rounded-sm font-label text-xs transition-colors",
                      active
                        ? "bg-accent text-on-accent font-semibold"
                        : "bg-primary/65 text-surface border border-secondary hover:border-accent"
                    )}
                  >
                    {getEngineDisplayName(eb)}
                  </Link>
                );
              })}
            </div>
          </SectionContainer>
        </div>
      </section>

      {/* Engine Brand Products Section */}
      <section ref={listRef} className="py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-gutter-lg">
          {products.length > 0 ? (
            <>
              {/* Toolbar */}
              <div className="bg-surface border border-outline-variant rounded-md p-gutter-md flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <label className="relative flex items-center flex-1 sm:flex-none sm:w-64">
                    <span className="sr-only">
                      Search {displayName} engines and parts
                    </span>
                    <Search
                      className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={`Search ${displayName} part #, spec or name...`}
                      className="w-full pl-9 pr-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <div
                    className="inline-flex items-center bg-surface-container-low border border-outline-variant rounded p-0.5"
                    role="group"
                    aria-label="Filter by condition"
                  >
                    {(
                      [
                        ["all", `All (${products.length})`],
                        ["new", `New (${newCount})`],
                        ["used", `Used (${usedCount})`],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setCondition(key)}
                        aria-pressed={condition === key}
                        className={cn(
                          "px-2.5 py-1.5 rounded-sm font-label text-xs transition-colors",
                          condition === key
                            ? "bg-primary text-on-primary"
                            : "text-on-surface-variant hover:text-on-surface"
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <span className="font-body text-body-sm text-on-surface-variant">
                    <strong className="text-on-surface">{filtered.length}</strong>{" "}
                    {filtered.length === 1 ? "listing" : "listings"}
                  </span>

                  <select
                    aria-label="Sort listings"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortKey)}
                    className="pl-3 pr-9 py-2 bg-surface-container-low border border-outline-variant rounded font-label text-label-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    <option value="featured">Sort: Featured</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                  </select>

                  <div
                    className="inline-flex items-center bg-surface-container-low border border-outline-variant rounded p-0.5"
                    role="group"
                    aria-label="Layout toggle"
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
                      title="List view"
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

              {filtered.length === 0 ? (
                <div className="bg-surface border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                  <p className="font-headline text-headline-sm text-on-surface">
                    No {displayName} items match that filter
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setCondition("all");
                    }}
                    className="inline-flex items-center gap-1.5 px-gutter-md py-2 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Show All {displayName} Listings</span>
                  </button>
                </div>
              ) : viewMode === "grid" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
                  {paginatedItems.map((item) => (
                    <div key={item.id} className="h-full">
                      <ProductCard product={item} showShortDescription />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-md">
                  {paginatedItems.map((item) => (
                    <ProductListRow key={item.id} product={item} />
                  ))}
                </div>
              )}

              <PaginationBar
                page={page}
                totalPages={totalPages}
                totalItems={filtered.length}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                pageSizeOptions={[12, 24, 48]}
                itemLabel="listings"
                scrollTargetRef={listRef}
              />
            </>
          ) : (
            /* Honest Dealer Sourcing State when 0 online units are currently posted for this engine brand */
            <div className="bg-surface border border-outline-variant rounded-md p-gutter-xl lg:p-section-sm flex flex-col items-center text-center gap-gutter-md">
              <div className="w-14 h-14 rounded-full bg-primary-container text-primary flex items-center justify-center font-headline text-headline-md">
                {brand.letter}
              </div>
              <div className="max-w-xl flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-primary uppercase">
                  Small-Engine Counter · {displayName}
                </span>
                <h2 className="font-headline text-headline-md text-on-surface">
                  Looking for {displayName} Engines or OEM Parts?
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  We source and supply {displayName} ({families}) crate engines,
                  short blocks, carburetors, and tune-up kits regularly, though
                  no online listings are posted in this slot today. Call our
                  counter at{" "}
                  <strong className="text-on-surface">
                    {storeSettings.phone}
                  </strong>{" "}
                  or send your engine model &amp; spec code for a same-day
                  match.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-xs">
                <Link
                  href={`/contact?brand=${encodeURIComponent(displayName)}`}
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                >
                  <Phone className="w-4 h-4 text-accent" aria-hidden="true" />
                  <span>Request {displayName} Engine Quote</span>
                </Link>
                <Link
                  href="/junkyard#pull-request"
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 bg-accent text-on-accent rounded font-label text-label-md hover:bg-accent-container"
                >
                  <Recycle className="w-4 h-4" aria-hidden="true" />
                  <span>Check Used Engine Pulls</span>
                </Link>
                <Link
                  href="/engines"
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 bg-surface-container-low border border-outline-variant text-on-surface rounded font-label text-label-md hover:border-primary"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>All Engine Brands</span>
                </Link>
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 bg-surface-container-low border border-outline-variant text-on-surface rounded font-label text-label-md hover:border-primary"
                >
                  <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                  <span>Shop All Catalog</span>
                </Link>
              </div>
            </div>
          )}
        </SectionContainer>
      </section>
    </>
  );
}
