"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Layers,
  LayoutGrid,
  Phone,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  STOREFRONT_DEPARTMENTS,
  getEffectivePriceCents,
  type StorefrontBrand,
  type StorefrontDepartmentKey,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import type { StorefrontBrandModel } from "@/lib/data/brand-models-catalog";
import { productMatchesBrandModel } from "@/lib/data/model-matching";
import { cn, formatMoney } from "@/lib/utils";
import { PaginationBar, SectionContainer, usePagination } from "@/components/ui";
import { ProductCard } from "./product-card";
import { useStorefront } from "./storefront-provider";

const DEPARTMENT_ORDER: StorefrontDepartmentKey[] = [
  "new-mowers",
  "used-mowers",
  "new-parts",
  "used-parts",
];

interface DepartmentBrandModelsClientProps {
  department: StorefrontDepartmentKey;
  brand: StorefrontBrand;
  models: StorefrontBrandModel[];
  products: StorefrontProduct[];
  brandDepartmentCounts?: Record<StorefrontDepartmentKey, number>;
}

/**
 * Step 2 of the 4-step stress-free shopping flow:
 * Department -> Brand -> [Models of that Brand] -> Products -> Product Detail
 * Groups models cleanly by series with instant search, type pills, and live stock counts.
 */
export function DepartmentBrandModelsClient({
  department,
  brand,
  models,
  products,
  brandDepartmentCounts,
}: DepartmentBrandModelsClientProps) {
  const { storeSettings } = useStorefront();
  const config = STOREFRONT_DEPARTMENTS[department];
  const isMowerDept =
    department === "new-mowers" || department === "used-mowers";

  const [query, setQuery] = React.useState("");
  const [selectedType, setSelectedType] = React.useState<string>("all");
  const [selectedSeries, setSelectedSeries] = React.useState<string>("all");
  const [onlyWithStock, setOnlyWithStock] = React.useState(false);
  const [showAllBrandProducts, setShowAllBrandProducts] = React.useState(false);
  const allProductsRef = React.useRef<HTMLDivElement>(null);

  const unitSingular = isMowerDept ? "Mower" : "Part";
  const unitPlural = isMowerDept ? "Mowers" : "Parts";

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

  // Compute stock count, starting price, and unmatched products in a single pass
  const { productCountByModel, minPriceByModel, unmatchedProducts } =
    React.useMemo(() => {
      const countMap = new Map<string, number>();
      const priceMap = new Map<string, number>();
      if (products.length === 0) {
        return {
          productCountByModel: countMap,
          minPriceByModel: priceMap,
          unmatchedProducts: [] as StorefrontProduct[],
        };
      }

      const matchedProductIds = new Set<string>();
      for (const model of models) {
        let count = 0;
        let minPrice = Number.MAX_SAFE_INTEGER;
        for (const product of products) {
          if (productMatchesBrandModel(product, model)) {
            count += 1;
            matchedProductIds.add(product.id);
            const eff = getEffectivePriceCents(product);
            if (eff < minPrice) minPrice = eff;
          }
        }
        if (count > 0) {
          countMap.set(model.slug, count);
          if (minPrice < Number.MAX_SAFE_INTEGER) {
            priceMap.set(model.slug, minPrice);
          }
        }
      }

      const unmatched = products.filter((p) => !matchedProductIds.has(p.id));
      return {
        productCountByModel: countMap,
        minPriceByModel: priceMap,
        unmatchedProducts: unmatched,
      };
    }, [models, products]);

  const modelsWithStockCount = productCountByModel.size;

  // Ready-to-buy models sorted by highest inventory count first for the top spotlight strip
  const stockedModels = React.useMemo(() => {
    if (modelsWithStockCount === 0) return [];
    return models
      .filter((m) => (productCountByModel.get(m.slug) ?? 0) > 0)
      .sort(
        (a, b) =>
          (productCountByModel.get(b.slug) ?? 0) -
          (productCountByModel.get(a.slug) ?? 0)
      );
  }, [models, modelsWithStockCount, productCountByModel]);

  const allBrandPagination = usePagination(products, 24);

  // Distinct equipment types present for this brand
  const availableTypes = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of models) {
      counts.set(m.equipmentType, (counts.get(m.equipmentType) ?? 0) + 1);
    }
    return Array.from(counts.entries());
  }, [models]);

  // Distinct series names in clean order (filtered by selectedType if set)
  const availableSeries = React.useMemo(() => {
    const seen = new Map<string, number>();
    for (const m of models) {
      if (selectedType !== "all" && m.equipmentType !== selectedType) continue;
      seen.set(m.seriesName, (seen.get(m.seriesName) ?? 0) + 1);
    }
    return Array.from(seen.entries());
  }, [models, selectedType]);

  // Filtered models
  const filteredModels = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return models.filter((m) => {
      if (selectedType !== "all" && m.equipmentType !== selectedType) {
        return false;
      }
      if (selectedSeries !== "all" && m.seriesName !== selectedSeries) {
        return false;
      }
      if (onlyWithStock && (productCountByModel.get(m.slug) ?? 0) === 0) {
        return false;
      }
      if (!q) return true;
      return (
        m.modelNumber.toLowerCase().includes(q) ||
        m.modelName.toLowerCase().includes(q) ||
        m.seriesName.toLowerCase().includes(q) ||
        m.equipmentType.toLowerCase().includes(q)
      );
    });
  }, [
    models,
    query,
    selectedType,
    selectedSeries,
    onlyWithStock,
    productCountByModel,
  ]);

  // Group filtered models by series preserving logical order
  const groupedSeries = React.useMemo(() => {
    const map = new Map<
      string,
      {
        seriesName: string;
        equipmentType: string;
        models: StorefrontBrandModel[];
        stockCount: number;
      }
    >();

    for (const m of filteredModels) {
      let group = map.get(m.seriesName);
      if (!group) {
        group = {
          seriesName: m.seriesName,
          equipmentType: m.equipmentType,
          models: [],
          stockCount: 0,
        };
        map.set(m.seriesName, group);
      }
      group.models.push(m);
      group.stockCount += productCountByModel.get(m.slug) ?? 0;
    }

    // Sort models inside each series so stocked models always appear first,
    // and float series with live inventory to the very top of the page.
    const groups = Array.from(map.values()).map((g) => ({
      ...g,
      models: [...g.models].sort((a, b) => {
        const ca = productCountByModel.get(a.slug) ?? 0;
        const cb = productCountByModel.get(b.slug) ?? 0;
        if ((cb > 0) !== (ca > 0)) return cb > 0 ? 1 : -1;
        if (cb !== ca) return cb - ca;
        return 0;
      }),
    }));

    return groups.sort((a, b) => {
      if ((b.stockCount > 0) !== (a.stockCount > 0)) {
        return b.stockCount > 0 ? 1 : -1;
      }
      if (b.stockCount !== a.stockCount) return b.stockCount - a.stockCount;
      return 0;
    });
  }, [filteredModels, productCountByModel]);

  const hasFilters =
    query.trim().length > 0 ||
    selectedType !== "all" ||
    selectedSeries !== "all" ||
    onlyWithStock;

  const clearFilters = () => {
    setQuery("");
    setSelectedType("all");
    setSelectedSeries("all");
    setOnlyWithStock(false);
  };

  return (
    <>
      {/* Editorial Brand + Department Hero Header */}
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
            {/* 3-Step Breadcrumb */}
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
              <span className="text-surface font-medium">{brand.name} Models</span>
            </nav>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md">
              <div className="max-w-2xl flex flex-col gap-gutter-xs">
                <div className="inline-flex items-center gap-gutter-xs self-start px-gutter-sm py-1 bg-primary/95 border border-secondary rounded-sm">
                  <span className="w-2 h-2 bg-accent rounded-full" />
                  <span className="font-label text-label-sm uppercase tracking-wider text-surface">
                    Step 2 of 3 · Select Your {brand.name} Model
                  </span>
                </div>
                <h1 className="font-display text-display-md-mobile md:text-display-lg text-surface text-balance mt-1">
                  {brand.name} {config.label} Models
                </h1>
                <p className="font-body text-body-lg text-on-charcoal/90 text-pretty">
                  {isMowerDept
                    ? `Pick your exact ${brand.name} model below to view matching ${config.label.toLowerCase()} without sifting through unrelated machines.`
                    : `Pick your exact ${brand.name} model below to see only the ${config.label.toLowerCase()} that fit your mower.`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm self-start lg:self-auto shrink-0">
                <Link
                  href={config.basePath}
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 bg-surface/10 hover:bg-surface/20 border border-secondary text-surface rounded font-label text-label-md transition-colors"
                >
                  <ArrowLeft className="w-4 h-4 text-accent" aria-hidden="true" />
                  <span>All {config.label} Brands</span>
                </Link>
              </div>
            </div>

            {/* Department Switcher for This Exact Brand */}
            <div className="pt-gutter-sm border-t border-secondary flex flex-wrap items-center gap-gutter-xs">
              <span className="font-label text-xs text-on-charcoal/75 uppercase mr-1">
                Switch {brand.name} Department:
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
                return (
                  <Link
                    key={deptKey}
                    href={`${deptCfg.basePath}/${brand.slug}`}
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
            </div>
          </SectionContainer>
        </div>
      </section>

      {/* Main Model Picker Section */}
      <section className="py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-gutter-lg">
          {/* Calm, High-Clarity Search & Filter Bar */}
          <div className="bg-surface border border-outline-variant rounded-md p-gutter-md shadow-[0_1px_3px_rgba(18,59,36,0.05)] flex flex-col gap-gutter-md">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
              {/* Instant Model Search */}
              <div className="relative flex-1 max-w-xl">
                <Search
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search ${models.length} ${brand.name} models by number or series...`}
                  aria-label={`Search ${brand.name} models`}
                  className="w-full pl-10 pr-9 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface placeholder:text-muted-text focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear model search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-text hover:text-on-surface"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Right Quick Controls */}
              <div className="flex flex-wrap items-center gap-gutter-sm">
                {availableSeries.length > 1 && (
                  <select
                    aria-label="Filter by model series"
                    value={selectedSeries}
                    onChange={(e) => setSelectedSeries(e.target.value)}
                    className="pl-3 pr-9 py-2.5 bg-surface-container-low border border-outline-variant rounded font-label text-label-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary max-w-[260px]"
                  >
                    <option value="all">
                      All Series ({availableSeries.length})
                    </option>
                    {availableSeries.map(([seriesName, count]) => (
                      <option key={seriesName} value={seriesName}>
                        {seriesName} ({count})
                      </option>
                    ))}
                  </select>
                )}

                {modelsWithStockCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setOnlyWithStock((v) => !v)}
                    aria-pressed={onlyWithStock}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-2.5 rounded border font-label text-label-sm transition-colors",
                      onlyWithStock
                        ? "bg-primary text-on-primary border-primary"
                        : "bg-surface-container-low text-on-surface border-outline-variant hover:border-primary"
                    )}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>In Stock Only ({modelsWithStockCount})</span>
                  </button>
                )}

                {products.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowAllBrandProducts((v) => !v)}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-2.5 rounded border font-label text-label-sm transition-colors",
                      showAllBrandProducts
                        ? "bg-charcoal text-on-charcoal border-charcoal"
                        : "bg-surface text-primary border-primary/35 hover:bg-primary-container/50"
                    )}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {showAllBrandProducts
                        ? "Back to Model Picker"
                        : `Browse All ${products.length} ${brand.name} Listings`}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Equipment Type Filter Pills + Summary Count */}
            {!showAllBrandProducts && (
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-t border-outline-variant/70 pt-gutter-sm">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedType("all");
                      setSelectedSeries("all");
                    }}
                    className={cn(
                      "px-3 py-1 rounded-full font-label text-xs transition-colors",
                      selectedType === "all"
                        ? "bg-charcoal text-on-charcoal"
                        : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                    )}
                  >
                    All Types ({models.length})
                  </button>
                  {availableTypes.length > 1 &&
                    availableTypes.map(([typeName, count]) => (
                      <button
                        key={typeName}
                        type="button"
                        onClick={() => {
                          setSelectedType(typeName);
                          setSelectedSeries("all");
                        }}
                        className={cn(
                          "px-3 py-1 rounded-full font-label text-xs transition-colors",
                          selectedType === typeName
                            ? "bg-primary text-on-primary"
                            : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                        )}
                      >
                        {typeName} ({count})
                      </button>
                    ))}
                </div>

                <div className="flex items-center gap-2 font-body text-body-sm text-on-surface-variant">
                  <span>
                    Showing{" "}
                    <strong className="text-on-surface tabular-nums">
                      {filteredModels.length}
                    </strong>{" "}
                    of{" "}
                    <strong className="text-on-surface tabular-nums">
                      {models.length}
                    </strong>{" "}
                    models across{" "}
                    <strong className="text-on-surface tabular-nums">
                      {groupedSeries.length}
                    </strong>{" "}
                    {groupedSeries.length === 1 ? "series" : "series"}
                  </span>
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="inline-flex items-center gap-1 rounded px-2 py-0.5 font-label text-xs text-primary hover:bg-primary-container/60"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                      Clear
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* In-Stock Ready-to-Buy Spotlight Strip (Eliminates Blind Model Hunting) */}
          {!showAllBrandProducts && stockedModels.length > 0 && !hasFilters && (
            <div className="rounded-md border border-primary/35 bg-primary-container/25 p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-primary text-accent font-mono text-[11px] font-semibold uppercase tracking-wider">
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    In Stock Now
                  </span>
                  <h2 className="font-headline text-title-md text-on-surface">
                    {stockedModels.length}{" "}
                    {brand.name}{" "}
                    {stockedModels.length === 1 ? "Model" : "Models"} Ready to
                    Buy Today
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAllBrandProducts(true)}
                  className="inline-flex items-center gap-1 font-label text-xs text-primary hover:underline"
                >
                  <span>View all {products.length} listings at once</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                {stockedModels.slice(0, 10).map((model) => {
                  const stockCount = productCountByModel.get(model.slug) ?? 0;
                  const minPrice = minPriceByModel.get(model.slug);
                  return (
                    <Link
                      key={model.slug}
                      href={`${config.basePath}/${brand.slug}/${model.slug}`}
                      className="group rounded border border-primary/40 bg-surface p-3 flex flex-col justify-between gap-2 hover:border-primary hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(23,63,43,0.10)] transition-all"
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="min-w-0">
                          <span className="font-title text-[14px] font-bold text-on-surface group-hover:text-primary block truncate">
                            {model.modelNumber}
                          </span>
                          <span className="font-body text-[11px] text-on-surface-variant block truncate">
                            {model.seriesName}
                          </span>
                        </div>
                        <ArrowRight
                          className="w-3.5 h-3.5 shrink-0 text-primary group-hover:translate-x-0.5 transition-transform mt-0.5"
                          aria-hidden="true"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-outline-variant/60">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-primary-container text-on-primary-container font-mono text-[11px] font-semibold tabular-nums">
                          {stockCount}{" "}
                          {stockCount === 1 ? unitSingular : unitPlural}
                        </span>
                        {minPrice != null && (
                          <span className="font-mono text-[11px] font-semibold text-primary tabular-nums">
                            From {formatMoney(minPrice)}
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional Direct All-Brand Listings View */}
          {showAllBrandProducts ? (
            <div ref={allProductsRef} className="flex flex-col gap-gutter-lg">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-headline-md text-on-surface">
                  All {brand.name} {config.label} ({products.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAllBrandProducts(false)}
                  className="font-label text-label-sm text-primary hover:underline"
                >
                  ← Pick a specific model instead
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
                {allBrandPagination.paginatedItems.map((item) => (
                  <div key={item.id} className="h-full">
                    <ProductCard product={item} showShortDescription />
                  </div>
                ))}
              </div>
              <PaginationBar
                page={allBrandPagination.page}
                totalPages={allBrandPagination.totalPages}
                totalItems={allBrandPagination.totalItems}
                pageSize={allBrandPagination.pageSize}
                onPageChange={allBrandPagination.setPage}
                onPageSizeChange={allBrandPagination.setPageSize}
                pageSizeOptions={[12, 24, 48]}
                itemLabel={isMowerDept ? "mowers" : "parts"}
                scrollTargetRef={allProductsRef}
              />
            </div>
          ) : groupedSeries.length === 0 ? (
            /* Friendly No-Match Search State */
            <div className="bg-surface border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
              <p className="font-headline text-headline-sm text-on-surface">
                No {brand.name} models match &ldquo;{query.trim() || selectedSeries}&rdquo;
              </p>
              <p className="font-body text-body-md text-on-surface-variant max-w-lg">
                Try checking the model decal under the seat or on the rear frame,
                or contact our counter at{" "}
                <strong className="text-on-surface">{storeSettings.phone}</strong>{" "}
                and we&apos;ll look it up for you.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1.5 px-gutter-md py-2 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                  <span>Show All {models.length} {brand.name} Models</span>
                </button>
                <Link
                  href={`/contact?brand=${encodeURIComponent(brand.name)}&model=${encodeURIComponent(query.trim())}`}
                  className="inline-flex items-center gap-1.5 px-gutter-md py-2 bg-surface-container-low border border-outline-variant text-on-surface rounded font-label text-label-md hover:border-primary"
                >
                  <Phone className="w-4 h-4 text-primary" aria-hidden="true" />
                  <span>Ask Our Parts &amp; Sales Desk</span>
                </Link>
              </div>
            </div>
          ) : (
            /* Clean Series-Grouped Model Cards Grid */
            <div className="flex flex-col gap-gutter-xl">
              {groupedSeries.map((group) => (
                <div
                  key={group.seriesName}
                  className="bg-surface border border-outline-variant rounded-md p-gutter-lg shadow-[0_1px_2px_rgba(18,59,36,0.04)] flex flex-col gap-gutter-md"
                >
                  {/* Series Section Header */}
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant/80 pb-gutter-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-surface-container text-primary">
                        <Layers className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h2 className="font-headline text-headline-sm text-on-surface">
                          {group.seriesName}
                        </h2>
                        <p className="font-body text-xs text-muted-text">
                          {brand.name} · {group.equipmentType}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {group.stockCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary-container px-2.5 py-0.5 font-label text-[11px] text-on-primary-container">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          {group.stockCount} In Stock
                        </span>
                      )}
                      <span className="rounded-full bg-surface-container-low border border-outline-variant px-2.5 py-0.5 font-mono text-[11.5px] text-on-surface-variant tabular-nums">
                        {group.models.length}{" "}
                        {group.models.length === 1 ? "model" : "models"}
                      </span>
                    </div>
                  </div>

                  {/* Model Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                    {group.models.map((model) => {
                      const stockCount = productCountByModel.get(model.slug) ?? 0;
                      const minPrice = minPriceByModel.get(model.slug);
                      const hasStock = stockCount > 0;
                      return (
                        <Link
                          key={model.slug}
                          href={`${config.basePath}/${brand.slug}/${model.slug}`}
                          className={cn(
                            "group relative flex flex-col justify-between gap-2 rounded border p-3.5 transition-all duration-state-change hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(18,59,36,0.08)]",
                            hasStock
                              ? "border-primary/45 bg-surface shadow-[0_2px_8px_rgba(23,63,43,0.05)] hover:border-primary"
                              : "border-outline-variant/85 bg-surface-container-low/55 hover:border-primary/60 hover:bg-surface"
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={cn(
                                "font-title text-[14px] leading-snug break-words",
                                hasStock
                                  ? "font-bold text-on-surface group-hover:text-primary"
                                  : "font-medium text-on-surface-variant group-hover:text-primary"
                              )}
                            >
                              {model.modelNumber}
                            </span>
                            <ArrowRight
                              className={cn(
                                "h-3.5 w-3.5 shrink-0 group-hover:text-primary group-hover:translate-x-0.5 transition-all mt-0.5",
                                hasStock ? "text-primary" : "text-outline"
                              )}
                              aria-hidden="true"
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-1 pt-1.5 border-t border-outline-variant/55">
                            {hasStock ? (
                              <>
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-primary-container text-on-primary-container font-mono text-[11px] font-semibold tabular-nums">
                                  <CheckCircle2
                                    className="h-3 w-3 shrink-0 text-primary"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {stockCount}{" "}
                                    {stockCount === 1
                                      ? unitSingular
                                      : unitPlural}
                                  </span>
                                </span>
                                {minPrice != null && (
                                  <span className="font-mono text-[11px] font-semibold text-primary tabular-nums">
                                    {formatMoney(minPrice)}+
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded-sm bg-surface border border-outline-variant/80 font-mono text-[10.5px] text-muted-text tabular-nums">
                                0 in stock
                              </span>
                            )}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Safety Net: Live brand products whose model isn't in the static catalog yet */}
              {unmatchedProducts.length > 0 && !hasFilters && (
                <div className="rounded-md border border-primary/30 bg-surface p-gutter-lg flex flex-col gap-gutter-md shadow-[0_2px_10px_rgba(23,63,43,0.05)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-gutter-sm border-b border-outline-variant">
                    <div>
                      <span className="font-mono text-xs text-primary uppercase tracking-wider">
                        Additional In-Stock Inventory
                      </span>
                      <h2 className="font-headline text-headline-sm text-on-surface mt-0.5">
                        More {brand.name} {config.label} Ready to Buy (
                        {unmatchedProducts.length})
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAllBrandProducts(true)}
                      className="inline-flex items-center gap-1 font-label text-xs text-primary hover:underline"
                    >
                      <span>View all {products.length} {brand.name} listings</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
                    {unmatchedProducts.slice(0, 6).map((item) => (
                      <div key={item.id} className="h-full">
                        <ProductCard product={item} showShortDescription />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Help Footer Banner */}
          <div className="rounded-md border border-outline-variant bg-surface p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div>
              <h3 className="font-headline text-title-lg text-on-surface">
                Don&apos;t see your exact {brand.name} model number?
              </h3>
              <p className="mt-0.5 font-body text-body-sm text-on-surface-variant">
                Send us the model &amp; serial number from your mower&apos;s ID
                plate and our technicians will pull exact availability for you.
              </p>
            </div>
            <Link
              href={`/contact?brand=${encodeURIComponent(brand.name)}`}
              className="inline-flex items-center gap-2 rounded bg-primary px-4 py-2.5 font-label text-label-md text-on-primary hover:bg-secondary shrink-0 self-start sm:self-auto"
            >
              <Phone className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>Contact Counter</span>
            </Link>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
