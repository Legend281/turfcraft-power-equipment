"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Search,
  SlidersHorizontal,
  Wrench,
  X,
} from "lucide-react";
import {
  STOREFRONT_DEPARTMENTS,
  getBrandsForDepartment,
  getEffectivePriceCents,
  getProductsForDepartment,
  type StorefrontBrand,
  type StorefrontDepartmentKey,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import {
  MOWER_PART_SYSTEMS,
  TOTAL_PART_TYPE_COUNT,
} from "@/lib/data/mower-parts-taxonomy";
import { cn, formatMoney } from "@/lib/utils";
import { SectionContainer } from "@/components/ui";
import { PartsTaxonomyExplorer } from "./parts-taxonomy-explorer";
import { ProductCard } from "./product-card";

interface DepartmentBrandDirectoryProps {
  department: StorefrontDepartmentKey;
  liveBrands?: StorefrontBrand[];
  liveProducts?: StorefrontProduct[];
  brandModelCounts?: Record<string, number>;
}

/**
 * Brand-First Directory for New Mowers, Used Mowers, New Parts, and Used Parts.
 * Clicking a department first shows all supported brands; clicking any brand opens
 * /<department>/<brand-slug> showing models for that brand, then products for the selected model.
 */
export function DepartmentBrandDirectory({
  department,
  liveBrands,
  liveProducts,
  brandModelCounts,
}: DepartmentBrandDirectoryProps) {
  const config = STOREFRONT_DEPARTMENTS[department];
  const brands = React.useMemo(
    () =>
      liveBrands && liveBrands.length > 0
        ? liveBrands
        : getBrandsForDepartment(department),
    [department, liveBrands]
  );
  const departmentProducts = React.useMemo(
    () => liveProducts ?? getProductsForDepartment(department),
    [department, liveProducts]
  );

  const [brandQuery, setBrandQuery] = React.useState("");
  const [onlyWithStock, setOnlyWithStock] = React.useState(false);
  const [brandKindTab, setBrandKindTab] = React.useState<
    "all" | "mower" | "engine"
  >("all");
  const [partsBrowseMode, setPartsBrowseMode] = React.useState<
    "part-type" | "brand"
  >("part-type");
  const directoryRef = React.useRef<HTMLElement>(null);

  const isPartsDept =
    department === "new-parts" || department === "used-parts";

  const mowerBrandsCount = React.useMemo(
    () => brands.filter((b) => b.brandKind !== "engine").length,
    [brands]
  );
  const engineBrandsCount = React.useMemo(
    () => brands.filter((b) => b.brandKind === "engine").length,
    [brands]
  );

  const countByBrand = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const p of departmentProducts) {
      map.set(p.brandSlug, (map.get(p.brandSlug) ?? 0) + 1);
    }
    return map;
  }, [departmentProducts]);

  const minPriceByBrand = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const p of departmentProducts) {
      const price = getEffectivePriceCents(p);
      const prev = map.get(p.brandSlug);
      if (prev === undefined || price < prev) {
        map.set(p.brandSlug, price);
      }
    }
    return map;
  }, [departmentProducts]);

  const brandsWithStockCount = React.useMemo(
    () => brands.filter((b) => (countByBrand.get(b.slug) ?? 0) > 0).length,
    [brands, countByBrand]
  );

  const filteredBrands = React.useMemo(() => {
    const q = brandQuery.trim().toLowerCase();
    const list = brands.filter((b) => {
      if (isPartsDept && brandKindTab === "mower" && b.brandKind === "engine") {
        return false;
      }
      if (isPartsDept && brandKindTab === "engine" && b.brandKind !== "engine") {
        return false;
      }
      if (onlyWithStock && (countByBrand.get(b.slug) ?? 0) === 0) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.tagline.toLowerCase().includes(q) ||
        b.categories.some((c) => c.toLowerCase().includes(q))
      );
    });

    // Always float brands with live in-stock products to the top so buyers see ready inventory immediately
    return [...list].sort((a, b) => {
      const ca = countByBrand.get(a.slug) ?? 0;
      const cb = countByBrand.get(b.slug) ?? 0;
      if ((cb > 0) !== (ca > 0)) return cb > 0 ? 1 : -1;
      if (cb !== ca) return cb - ca;
      return a.name.localeCompare(b.name);
    });
  }, [brands, brandQuery, onlyWithStock, countByBrand, isPartsDept, brandKindTab]);

  const isMowerDept =
    department === "new-mowers" || department === "used-mowers";
  const unitSingular = isMowerDept ? "Mower" : "Part";
  const unitPlural = isMowerDept ? "Mowers" : "Parts";

  return (
    <>
      {/* Dual-Path Browse Mode Bar on New Parts & Used Parts */}
      {isPartsDept && (
        <div className="bg-surface-container-low border-b border-outline-variant">
          <SectionContainer className="py-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Choose how to browse parts"
                className="inline-flex flex-wrap items-center gap-2"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={partsBrowseMode === "part-type"}
                  onClick={() => setPartsBrowseMode("part-type")}
                  className={cn(
                    "inline-flex items-center gap-2 px-4 py-2.5 rounded-md font-label text-label-md transition-all border",
                    partsBrowseMode === "part-type"
                      ? "bg-primary text-on-primary border-primary shadow-sm"
                      : "bg-surface text-on-surface border-outline-variant hover:border-primary"
                  )}
                >
                  <Wrench
                    className={cn(
                      "w-4 h-4",
                      partsBrowseMode === "part-type"
                        ? "text-accent"
                        : "text-primary"
                    )}
                    aria-hidden="true"
                  />
                  <span>Shop by Part Type</span>
                  <span
                    className={cn(
                      "font-mono text-[11px] px-1.5 py-0.5 rounded-sm tabular-nums",
                      partsBrowseMode === "part-type"
                        ? "bg-secondary text-accent"
                        : "bg-surface-container text-on-surface-variant"
                    )}
                  >
                    {MOWER_PART_SYSTEMS.length} Systems · {TOTAL_PART_TYPE_COUNT}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={partsBrowseMode === "brand"}
                  onClick={() => setPartsBrowseMode("brand")}
                  className={cn(
                    "inline-flex items-center gap-2 px-4 py-2.5 rounded-md font-label text-label-md transition-all border",
                    partsBrowseMode === "brand"
                      ? "bg-primary text-on-primary border-primary shadow-sm"
                      : "bg-surface text-on-surface border-outline-variant hover:border-primary"
                  )}
                >
                  <Building2
                    className={cn(
                      "w-4 h-4",
                      partsBrowseMode === "brand"
                        ? "text-accent"
                        : "text-primary"
                    )}
                    aria-hidden="true"
                  />
                  <span>Shop by Brand &amp; Model</span>
                  <span
                    className={cn(
                      "font-mono text-[11px] px-1.5 py-0.5 rounded-sm tabular-nums",
                      partsBrowseMode === "brand"
                        ? "bg-secondary text-accent"
                        : "bg-surface-container text-on-surface-variant"
                    )}
                  >
                    {brands.length} Brands
                  </span>
                </button>
              </div>

              <p className="font-body text-xs text-on-surface-variant">
                {partsBrowseMode === "part-type"
                  ? "Know what broke? Pick a mechanical system or search all 311 parts."
                  : "Know your mower? Pick your manufacturer & model for fitment-safe parts."}
              </p>
            </div>
          </SectionContainer>
        </div>
      )}

      {/* Primary Interactive Directory Section */}
      <section
        ref={directoryRef}
        id="choose-brand"
        className="bg-surface border-b border-outline-variant py-gutter-xl lg:py-section-sm"
      >
        <SectionContainer className="flex flex-col gap-gutter-lg">
          {isPartsDept && partsBrowseMode === "part-type" ? (
            <PartsTaxonomyExplorer
              department={department}
              products={departmentProducts}
              onSwitchToBrands={() => {
                setPartsBrowseMode("brand");
                directoryRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                });
              }}
            />
          ) : (
            <>
          {/* Header + Filter Controls */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
            <div className="max-w-2xl">
              <span className="font-label text-label-sm text-primary uppercase tracking-wider">
                Step 1 · Select a Manufacturer
              </span>
              <h2 className="font-headline text-headline-lg text-on-surface mt-0.5">
                {config.brandGridHeading} ({brands.length})
              </h2>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                {config.brandGridSubcopy}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              <label className="relative flex items-center flex-1 sm:flex-none sm:w-64">
                <span className="sr-only">Filter brands by name</span>
                <Search
                  className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={brandQuery}
                  onChange={(e) => setBrandQuery(e.target.value)}
                  placeholder="Find a brand (John Deere, Toro...)"
                  className="w-full pl-9 pr-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>

              <div
                className="inline-flex items-center bg-surface-container-low border border-outline-variant rounded p-0.5"
                role="group"
                aria-label="Filter brands by online availability"
              >
                <button
                  type="button"
                  onClick={() => setOnlyWithStock(false)}
                  aria-pressed={!onlyWithStock}
                  className={cn(
                    "px-3 py-1.5 rounded-sm font-label text-label-sm transition-colors",
                    !onlyWithStock
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  )}
                >
                  All Brands ({brands.length})
                </button>
                <button
                  type="button"
                  onClick={() => setOnlyWithStock(true)}
                  aria-pressed={onlyWithStock}
                  className={cn(
                    "px-3 py-1.5 rounded-sm font-label text-label-sm transition-colors",
                    onlyWithStock
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  )}
                >
                  In Stock Now ({brandsWithStockCount})
                </button>
              </div>
            </div>
          </div>

          {/* Mower Brands vs Engine Brands Split Tabs (for New Parts & Used Parts) */}
          {isPartsDept && engineBrandsCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div
                role="tablist"
                aria-label="Filter by brand type"
                className="inline-flex flex-wrap items-center gap-1.5"
              >
                {(
                  [
                    ["all", `All Brands (${brands.length})`],
                    ["mower", `Mower Brands (${mowerBrandsCount})`],
                    ["engine", `Engine Brands (${engineBrandsCount})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={brandKindTab === key}
                    onClick={() => setBrandKindTab(key)}
                    className={cn(
                      "px-3 py-1.5 rounded-full font-label text-xs transition-colors",
                      brandKindTab === key
                        ? "bg-charcoal text-on-charcoal"
                        : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <Link
                href="/engines"
                className="inline-flex items-center gap-1 font-label text-xs text-primary hover:underline"
              >
                <span>Open Dedicated Engines Directory</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}

          {/* Brand Cards Grid */}
          {filteredBrands.length === 0 ? (
            <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
              <p className="font-headline text-headline-sm text-on-surface">
                No brands match &ldquo;{brandQuery.trim()}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => {
                  setBrandQuery("");
                  setOnlyWithStock(false);
                }}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Show All {brands.length} Brands</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-gutter-md">
              {filteredBrands.map((brand) => {
                const count = countByBrand.get(brand.slug) ?? 0;
                const minPrice = minPriceByBrand.get(brand.slug);
                const hasStock = count > 0;
                const totalModels = brandModelCounts?.[brand.slug] ?? 0;
                return (
                  <Link
                    key={brand.slug}
                    href={`${config.basePath}/${brand.slug}`}
                    className={cn(
                      "group rounded-md border p-gutter-md flex flex-col gap-gutter-sm transition-all duration-state-change hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(19,24,21,0.08)]",
                      hasStock
                        ? "bg-surface border-primary/35 hover:border-primary shadow-[0_2px_10px_rgba(23,63,43,0.05)]"
                        : "bg-surface-container-low/60 border-outline-variant/80 hover:bg-surface hover:border-primary"
                    )}
                  >
                    <div className="flex items-start justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm min-w-0">
                        <div
                          className={cn(
                            "w-10 h-10 rounded flex items-center justify-center font-headline text-title-md shrink-0 transition-colors",
                            hasStock
                              ? "bg-primary text-accent group-hover:bg-secondary"
                              : "bg-surface border border-outline-variant text-on-surface-variant group-hover:bg-primary-container group-hover:text-primary"
                          )}
                        >
                          {brand.letter}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-title text-title-md text-on-surface group-hover:text-primary truncate">
                            {brand.name}
                          </h3>
                          <p className="font-body text-xs text-on-surface-variant truncate">
                            {brand.tagline}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className="w-4 h-4 text-on-surface-variant group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0 mt-1"
                        aria-hidden="true"
                      />
                    </div>

                    <div className="pt-gutter-xs border-t border-outline-variant/70 mt-auto flex items-center justify-between gap-2">
                      {hasStock ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-primary-container text-on-primary-container font-label text-xs font-semibold">
                          <CheckCircle2
                            className="w-3.5 h-3.5 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span className="tabular-nums">
                            {count} {count === 1 ? unitSingular : unitPlural}
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-text tabular-nums">
                          <span className="px-1.5 py-0.5 rounded-sm bg-surface border border-outline-variant">
                            0 in stock
                          </span>
                          {totalModels > 0 && (
                            <span>· {totalModels} models</span>
                          )}
                        </span>
                      )}

                      {hasStock && minPrice != null ? (
                        <span className="font-mono text-[11.5px] font-semibold text-primary tabular-nums">
                          From {formatMoney(minPrice)}
                        </span>
                      ) : (
                        <span className="font-label text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                          {brand.brandKind === "engine"
                            ? "Parts →"
                            : totalModels > 0
                              ? "Models →"
                              : "Open →"}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Cross-link to Shop All */}
          <div className="pt-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
            <p className="font-body text-body-sm text-on-surface-variant">
              Want to compare multiple brands side by side in one catalog?
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span>Open Shop All Catalog</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
            </>
          )}
        </SectionContainer>
      </section>

      {/* Secondary Preview: Currently Featured In-Stock Items Across All Brands */}
      {departmentProducts.length > 0 && (
        <section className="py-gutter-xl lg:py-section-sm bg-surface-container-low">
          <SectionContainer className="flex flex-col gap-gutter-lg">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-sm">
              <div>
                <span className="font-label text-label-sm text-primary uppercase tracking-wider">
                  Ready to Ship or Reserve Today
                </span>
                <h2 className="font-headline text-headline-md text-on-surface mt-0.5">
                  Featured {config.label} Across All Brands (
                  {departmentProducts.length})
                </h2>
              </div>
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 px-gutter-md py-2 bg-surface border border-outline-variant rounded font-label text-label-md text-on-surface hover:border-primary hover:text-primary transition-colors self-start sm:self-auto"
              >
                <span>Filter All in Shop All</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
              {departmentProducts.slice(0, 6).map((item) => (
                <div key={item.id} className="h-full">
                  <ProductCard product={item} showShortDescription />
                </div>
              ))}
            </div>
          </SectionContainer>
        </section>
      )}
    </>
  );
}
