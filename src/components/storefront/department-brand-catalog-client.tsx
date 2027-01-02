"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  LayoutGrid,
  List,
  Phone,
  Recycle,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import {
  STOREFRONT_DEPARTMENTS,
  getEffectivePriceCents,
  type StorefrontBrand,
  type StorefrontDepartmentKey,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import type { StorefrontBrandModel } from "@/lib/data/brand-models-catalog";
import { cn, normalizePartNumber } from "@/lib/utils";
import { PaginationBar, SectionContainer, usePagination } from "@/components/ui";
import { PartsTaxonomyExplorer } from "./parts-taxonomy-explorer";
import { ProductCard } from "./product-card";
import { ProductListRow } from "./product-list-row";
import { useStorefront } from "./storefront-provider";

type SortKey = "featured" | "price-asc" | "price-desc";

interface DepartmentBrandCatalogClientProps {
  department: StorefrontDepartmentKey;
  brand: StorefrontBrand;
  model?: StorefrontBrandModel;
  products: StorefrontProduct[];
  brandDepartmentCounts?: Record<StorefrontDepartmentKey, number>;
}

const DEPARTMENT_ORDER: StorefrontDepartmentKey[] = [
  "new-mowers",
  "used-mowers",
  "new-parts",
  "used-parts",
];

/**
 * Step 3 of the Brand -> Model -> Product shopping flow (also handles Step 2 directly
 * for brands without sub-models such as standalone engine makers):
 * Shows ONLY products matching the selected department, brand, and (when provided) model.
 */
export function DepartmentBrandCatalogClient({
  department,
  brand,
  model,
  products,
  brandDepartmentCounts,
}: DepartmentBrandCatalogClientProps) {
  const { storeSettings } = useStorefront();
  const config = STOREFRONT_DEPARTMENTS[department];
  const isMowerDept =
    department === "new-mowers" || department === "used-mowers";
  const isPartsDept =
    department === "new-parts" || department === "used-parts";

  const [query, setQuery] = React.useState("");
  const [subFilter, setSubFilter] = React.useState("all");
  const [sortBy, setSortBy] = React.useState<SortKey>("featured");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");
  const [showAllModelParts, setShowAllModelParts] = React.useState(false);
  const listRef = React.useRef<HTMLDivElement>(null);

  // Counts for switching across departments for this same brand (live Supabase counts)
  const otherDeptCounts = React.useMemo<Record<StorefrontDepartmentKey, number>>(
    () =>
      brandDepartmentCounts ?? {
        "new-mowers": department === "new-mowers" ? products.length : 0,
        "used-mowers": department === "used-mowers" ? products.length : 0,
        "new-parts": department === "new-parts" ? products.length : 0,
        "used-parts": department === "used-parts" ? products.length : 0,
      },
    [brandDepartmentCounts, department, products.length]
  );

  // Distinct model types / part categories available inside this brand+department
  const subFilterOptions = React.useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      if (isMowerDept) {
        if (p.categoryName) set.add(p.categoryName);
      } else if (p.partGroup) {
        set.add(p.partGroup);
      } else if (p.categoryName) {
        set.add(p.categoryName);
      }
    }
    return Array.from(set);
  }, [products, isMowerDept]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const normQ = normalizePartNumber(query);

    const list = products.filter((p) => {
      if (subFilter !== "all") {
        const key = isMowerDept ? p.categoryName : (p.partGroup ?? p.categoryName);
        if (key !== subFilter) return false;
      }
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
  }, [products, subFilter, isMowerDept, query, sortBy]);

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
      {/* Editorial Brand + Department Header */}
      <section className="relative bg-charcoal text-on-charcoal overflow-hidden border-b border-secondary py-section-sm">
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={config.bannerImage}
            alt={`${brand.name} ${config.label}`}
            className="w-full h-full object-cover object-center opacity-35"
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1710]/95 via-[#0F2418]/88 to-[#0F2418]/55"
        />

        <div className="relative z-10">
          <SectionContainer className="flex flex-col gap-gutter-md">
            {/* Breadcrumb */}
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-gutter-xs font-body text-body-sm text-accent"
            >
              <Link href="/" className="hover:underline">
                Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <Link href={config.basePath} className="hover:underline">
                {config.label}
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              {model ? (
                <>
                  <Link
                    href={`${config.basePath}/${brand.slug}`}
                    className="hover:underline"
                  >
                    {brand.name}
                  </Link>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="text-surface font-medium">
                    {model.modelNumber}
                  </span>
                </>
              ) : (
                <span className="text-surface">{brand.name}</span>
              )}
            </nav>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md">
              <div className="max-w-2xl flex flex-col gap-gutter-xs">
                <div className="inline-flex items-center gap-gutter-xs self-start px-gutter-sm py-1 bg-primary/95 border border-secondary rounded-sm">
                  <span className="w-2 h-2 bg-accent rounded-full" />
                  <span className="font-label text-label-sm uppercase tracking-wider text-surface">
                    {model
                      ? `Step 3 of 3 · ${model.seriesName}`
                      : `${config.label} · ${brand.name}`}
                  </span>
                </div>
                <h1 className="font-display text-display-md-mobile md:text-display-lg text-surface text-balance mt-1">
                  {model
                    ? `${brand.name} ${model.modelNumber} ${config.label}`
                    : `${brand.name} ${config.label}`}
                </h1>
                <p className="font-body text-body-lg text-on-charcoal/90 text-pretty">
                  {model
                    ? isMowerDept
                      ? `Showing ${config.label.toLowerCase()} specifically for the ${brand.name} ${model.modelNumber} (${model.seriesName}).`
                      : `Showing genuine ${config.label.toLowerCase()} compatible with the ${brand.name} ${model.modelNumber} (${model.seriesName}).`
                    : isMowerDept
                      ? `Browse available ${brand.name} ${config.label.toLowerCase()} across different models and cutting deck sizes.`
                      : `Browse genuine ${brand.name} ${config.label.toLowerCase()} by model number, SKU, or OEM part number.`}
                </p>
              </div>

              <Link
                href={model ? `${config.basePath}/${brand.slug}` : config.basePath}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 bg-surface/10 hover:bg-surface/20 border border-secondary text-surface rounded font-label text-label-md transition-colors self-start lg:self-auto shrink-0"
              >
                <ArrowLeft className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>
                  {model
                    ? `All ${brand.name} Models`
                    : `All ${config.label} Brands`}
                </span>
              </Link>
            </div>

            {/* Department Switcher for This Exact Brand (or Exact Model) */}
            <div className="pt-gutter-sm border-t border-secondary flex flex-wrap items-center gap-gutter-xs">
              <span className="font-label text-xs text-on-charcoal/75 uppercase mr-1">
                Switch {model ? `${brand.name} ${model.modelNumber}` : brand.name}{" "}
                Department:
              </span>
              {DEPARTMENT_ORDER.filter((d) => {
                if (
                  brand.brandKind === "engine" &&
                  (d === "new-mowers" || d === "used-mowers")
                ) {
                  return false;
                }
                return true;
              }).map((deptKey) => {
                const deptCfg = STOREFRONT_DEPARTMENTS[deptKey];
                const isCurrent = deptKey === department;
                const count = otherDeptCounts[deptKey];
                const href = model
                  ? `${deptCfg.basePath}/${brand.slug}/${model.slug}`
                  : `${deptCfg.basePath}/${brand.slug}`;
                return (
                  <Link
                    key={deptKey}
                    href={href}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-label text-xs transition-colors",
                      isCurrent
                        ? "bg-accent text-on-accent font-semibold"
                        : "bg-primary/70 text-surface border border-secondary hover:border-accent"
                    )}
                  >
                    <span>{deptCfg.label}</span>
                    <span
                      className={cn(
                        "font-mono px-1.5 py-0.5 rounded-sm text-[11px] tabular-nums",
                        isCurrent
                          ? "bg-charcoal/15 text-on-accent"
                          : "bg-charcoal/50 text-accent"
                      )}
                    >
                      {count}
                    </span>
                  </Link>
                );
              })}
              <Link
                href={`/brands/${brand.slug}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm font-label text-xs text-accent hover:underline"
              >
                <span>All {brand.name}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </SectionContainer>
        </div>
      </section>

      {/* Brand + Department Filtered Catalog */}
      <section ref={listRef} className="py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-gutter-lg">
          {isPartsDept && !showAllModelParts ? (
            <PartsTaxonomyExplorer
              department={department}
              products={products}
              brandName={brand.name}
              modelNumber={model?.modelNumber}
              equipmentType={model?.equipmentType}
              onShowAllProducts={
                products.length > 0
                  ? () => setShowAllModelParts(true)
                  : undefined
              }
            />
          ) : products.length > 0 ? (
            <>
              {isPartsDept && (
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant">
                  <button
                    type="button"
                    onClick={() => setShowAllModelParts(false)}
                    className="inline-flex items-center gap-1.5 font-label text-xs text-primary hover:underline"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      Back to{" "}
                      {model
                        ? `${brand.name} ${model.modelNumber}`
                        : brand.name}{" "}
                      Parts by System
                    </span>
                  </button>
                  <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                    Showing all {products.length} listings
                  </span>
                </div>
              )}
              {/* Toolbar */}
              <div className="bg-surface border border-outline-variant rounded-md p-gutter-md flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <label className="relative flex items-center flex-1 sm:flex-none sm:w-64">
                    <span className="sr-only">
                      Search {brand.name} {config.label}
                    </span>
                    <Search
                      className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={
                        isMowerDept
                          ? `Search ${brand.name} models or deck size...`
                          : `Search ${brand.name} part # or name...`
                      }
                      className="w-full pl-9 pr-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  {subFilterOptions.length > 1 && (
                    <select
                      aria-label="Filter by type"
                      value={subFilter}
                      onChange={(e) => setSubFilter(e.target.value)}
                      className="pl-3 pr-9 py-2 bg-surface-container-low border border-outline-variant rounded font-label text-label-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    >
                      <option value="all">All Types</option>
                      {subFilterOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  )}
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
                    No {brand.name} {config.label.toLowerCase()} match that
                    search
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setSubFilter("all");
                    }}
                    className="inline-flex items-center gap-1.5 px-gutter-md py-2 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>Show All {brand.name} {config.label}</span>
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
            /* Honest Dealer Sourcing & Cross-Department State when 0 online units are currently listed for this brand+department */
            <div className="bg-surface border border-outline-variant rounded-md p-gutter-xl lg:p-section-sm flex flex-col items-center text-center gap-gutter-md">
              <div className="w-14 h-14 rounded-full bg-primary-container text-primary flex items-center justify-center font-headline text-headline-md">
                {brand.letter}
              </div>
              <div className="max-w-xl flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-primary uppercase">
                  Dealer Inventory Desk · {brand.name}
                  {model ? ` · ${model.modelNumber}` : ""}
                </span>
                <h2 className="font-headline text-headline-md text-on-surface">
                  Looking for {brand.name}{" "}
                  {model ? `${model.modelNumber} ` : ""}
                  {config.label}?
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  We source and stock {brand.name}{" "}
                  {model ? `${model.modelNumber} ` : ""}
                  {config.label.toLowerCase()} regularly, though no online units
                  are posted in this slot today. Call our counter at{" "}
                  <strong className="text-on-surface">
                    {storeSettings.phone}
                  </strong>{" "}
                  or send your model / part number for a same-day check.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-xs">
                <Link
                  href={
                    model
                      ? `/contact?brand=${encodeURIComponent(brand.name)}&model=${encodeURIComponent(model.modelNumber)}`
                      : `/contact?brand=${encodeURIComponent(brand.name)}`
                  }
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                >
                  <Phone className="w-4 h-4 text-accent" aria-hidden="true" />
                  <span>
                    Request {brand.name} {model ? model.modelNumber : ""} Quote
                  </span>
                </Link>
                {(department === "used-parts" ||
                  department === "used-mowers") && (
                  <Link
                    href="/junkyard#pull-request"
                    className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 bg-accent text-on-accent rounded font-label text-label-md hover:bg-accent-container"
                  >
                    <Recycle className="w-4 h-4" aria-hidden="true" />
                    <span>Check Mower Junkyard</span>
                  </Link>
                )}
                {model ? (
                  <Link
                    href={`${config.basePath}/${brand.slug}`}
                    className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 bg-surface-container-low border border-outline-variant text-on-surface rounded font-label text-label-md hover:border-primary"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Pick Another {brand.name} Model</span>
                  </Link>
                ) : (
                  <Link
                    href={config.basePath}
                    className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 bg-surface-container-low border border-outline-variant text-on-surface rounded font-label text-label-md hover:border-primary"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Pick Another Brand</span>
                  </Link>
                )}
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
