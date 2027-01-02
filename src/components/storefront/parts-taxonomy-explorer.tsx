"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  Armchair,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  CircleDot,
  Cog,
  Compass,
  Disc,
  Droplets,
  Gauge,
  LayoutGrid,
  List,
  Phone,
  Recycle,
  Repeat,
  Search,
  Sliders,
  Thermometer,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  ALL_PART_TYPES,
  MOWER_PART_SYSTEMS,
  MOWER_TYPE_PARTS_SHORTCUTS,
  TOTAL_PART_TYPE_COUNT,
  computePartsTaxonomyCounts,
  productMatchesMowerType,
  productMatchesPartSystem,
  productMatchesPartType,
  type MowerTypePartsShortcut,
  type PartSystemGroup,
  type PartSystemId,
  type PartTypeEntry,
} from "@/lib/data/mower-parts-taxonomy";
import {
  getEffectivePriceCents,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import { cn } from "@/lib/utils";
import { PaginationBar, usePagination } from "@/components/ui";
import { ProductCard } from "./product-card";
import { ProductListRow } from "./product-list-row";
import { useStorefront } from "./storefront-provider";

const SYSTEM_ICONS: Record<PartSystemId, LucideIcon> = {
  "engine-parts": Cog,
  "deck-parts": Disc,
  "transmission-drivetrain": Gauge,
  "belts-pulleys-clutches": Repeat,
  "electrical-ignition": Zap,
  "hydraulic-parts": Droplets,
  "wheels-tires": CircleDot,
  "steering-parts": Compass,
  "controls-operating": Sliders,
  "seat-body": Armchair,
  "suspension-parts": Activity,
  "cooling-lubrication": Thermometer,
  "miscellaneous-hardware": Wrench,
};

type SortKey = "featured" | "price-asc" | "price-desc";

interface PartsTaxonomyExplorerProps {
  department: "new-parts" | "used-parts";
  products: StorefrontProduct[];
  brandName?: string;
  modelNumber?: string;
  equipmentType?: string;
  onShowAllProducts?: () => void;
  onSwitchToBrands?: () => void;
}

/**
 * Open, precision-retail 2-column Parts Directory (McMaster-Carr / PartsTree style).
 * Scoped to the selected Brand -> Model (Step 3 of Brand -> Model -> Select Part).
 * Left rail: flat 13-system index (no repetitive boxed cards).
 * Right canvas: live search, crisp 3-column typographic part links, and un-boxed
 * product results (or pre-filled Brand + Model + Part counter request).
 */
export function PartsTaxonomyExplorer({
  department,
  products,
  brandName,
  modelNumber,
  equipmentType,
  onShowAllProducts,
  onSwitchToBrands,
}: PartsTaxonomyExplorerProps) {
  const { storeSettings } = useStorefront();
  const isUsed = department === "used-parts";
  const conditionLabel = isUsed ? "Used OEM" : "New OEM";
  const machineLabel = [brandName, modelNumber].filter(Boolean).join(" ");

  function buildPartContactHref(partName: string): string {
    const params = new URLSearchParams();
    if (brandName) params.set("brand", brandName);
    if (modelNumber) params.set("model", modelNumber);
    params.set("part", partName);
    params.set("condition", isUsed ? "used" : "new");
    return `/contact?${params.toString()}`;
  }

  const [partQuery, setPartQuery] = React.useState("");
  const [activeSystemId, setActiveSystemId] =
    React.useState<PartSystemId>("engine-parts");
  const [selectedPartSlug, setSelectedPartSlug] = React.useState<string | null>(
    null
  );
  const [selectedMowerTypeId, setSelectedMowerTypeId] = React.useState<
    MowerTypePartsShortcut["id"] | null
  >(null);
  const [filterBySystemOnly, setFilterBySystemOnly] = React.useState(false);
  const [onlyStockedTypes, setOnlyStockedTypes] = React.useState(false);
  const [brandFilter, setBrandFilter] = React.useState("all");
  const [sortBy, setSortBy] = React.useState<SortKey>("featured");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");

  const workspaceRef = React.useRef<HTMLDivElement>(null);

  // Support deep-links from Header Search Autocomplete (?part=<slug>)
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const partParam = new URLSearchParams(window.location.search).get("part");
    if (!partParam) return;
    const match = ALL_PART_TYPES.find((p) => p.slug === partParam);
    if (match) {
      setActiveSystemId(match.systemId);
      setSelectedPartSlug(match.slug);
      setSelectedMowerTypeId(null);
      setFilterBySystemOnly(false);
    }
  }, []);

  const counts = React.useMemo(
    () => computePartsTaxonomyCounts(products),
    [products]
  );

  // Order systems so stocked systems appear first when inventory exists
  const orderedSystems = React.useMemo(() => {
    if (products.length === 0) return MOWER_PART_SYSTEMS;
    return [...MOWER_PART_SYSTEMS].sort((a, b) => {
      const ca = counts.bySystem[a.id] ?? 0;
      const cb = counts.bySystem[b.id] ?? 0;
      if ((cb > 0) !== (ca > 0)) return cb > 0 ? 1 : -1;
      if (cb !== ca) return cb - ca;
      return a.code.localeCompare(b.code);
    });
  }, [counts.bySystem, products.length]);

  const activeSystem: PartSystemGroup = React.useMemo(
    () =>
      MOWER_PART_SYSTEMS.find((s) => s.id === activeSystemId) ??
      (MOWER_PART_SYSTEMS[0] as PartSystemGroup),
    [activeSystemId]
  );

  const selectedPart: PartTypeEntry | null = React.useMemo(
    () =>
      selectedPartSlug
        ? ALL_PART_TYPES.find((p) => p.slug === selectedPartSlug) ?? null
        : null,
    [selectedPartSlug]
  );

  const selectedMowerType: MowerTypePartsShortcut | null = React.useMemo(
    () =>
      selectedMowerTypeId
        ? MOWER_TYPE_PARTS_SHORTCUTS.find(
            (m) => m.id === selectedMowerTypeId
          ) ?? null
        : null,
    [selectedMowerTypeId]
  );

  // Instant search across all 311 parts + systems
  const searchMatches = React.useMemo(() => {
    const q = partQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{
      part: PartTypeEntry;
      system: PartSystemGroup;
      count: number;
    }> = [];
    for (const system of MOWER_PART_SYSTEMS) {
      const systemMatches = system.name.toLowerCase().includes(q);
      for (const part of system.parts) {
        const hit =
          systemMatches ||
          part.name.toLowerCase().includes(q) ||
          (part.aliases ?? []).some((a) => a.toLowerCase().includes(q));
        if (hit) {
          results.push({
            part,
            system,
            count: counts.byPartSlug[part.slug] ?? 0,
          });
        }
      }
    }
    return results.sort((a, b) => {
      if ((b.count > 0) !== (a.count > 0)) return b.count > 0 ? 1 : -1;
      if (b.count !== a.count) return b.count - a.count;
      return a.part.name.localeCompare(b.part.name);
    });
  }, [partQuery, counts.byPartSlug]);

  // Parts inside the active system (sorted stocked-first)
  const activeSystemParts = React.useMemo(() => {
    let list = [...activeSystem.parts];
    if (onlyStockedTypes) {
      list = list.filter((p) => (counts.byPartSlug[p.slug] ?? 0) > 0);
    }
    return list.sort((a, b) => {
      const ca = counts.byPartSlug[a.slug] ?? 0;
      const cb = counts.byPartSlug[b.slug] ?? 0;
      if ((cb > 0) !== (ca > 0)) return cb > 0 ? 1 : -1;
      if (cb !== ca) return cb - ca;
      return 0;
    });
  }, [activeSystem, onlyStockedTypes, counts.byPartSlug]);

  const isViewingProducts =
    selectedPart !== null || selectedMowerType !== null || filterBySystemOnly;

  const baseMatchedProducts = React.useMemo(() => {
    if (selectedPart) {
      return products.filter((p) => productMatchesPartType(p, selectedPart));
    }
    if (selectedMowerType) {
      return products.filter((p) =>
        productMatchesMowerType(p, selectedMowerType)
      );
    }
    if (filterBySystemOnly) {
      return products.filter((p) => productMatchesPartSystem(p, activeSystem));
    }
    return [];
  }, [
    products,
    selectedPart,
    selectedMowerType,
    filterBySystemOnly,
    activeSystem,
  ]);

  const matchedBrands = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const p of baseMatchedProducts) {
      map.set(p.brandSlug, p.brandName);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [baseMatchedProducts]);

  const filteredResults = React.useMemo(() => {
    const list =
      brandFilter === "all"
        ? baseMatchedProducts
        : baseMatchedProducts.filter((p) => p.brandSlug === brandFilter);

    return [...list].sort((a, b) => {
      if (sortBy === "price-asc") {
        return getEffectivePriceCents(a) - getEffectivePriceCents(b);
      }
      if (sortBy === "price-desc") {
        return getEffectivePriceCents(b) - getEffectivePriceCents(a);
      }
      return Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
    });
  }, [baseMatchedProducts, brandFilter, sortBy]);

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
    resetPage,
  } = usePagination(filteredResults, 24);

  React.useEffect(() => {
    resetPage();
  }, [
    selectedPartSlug,
    selectedMowerTypeId,
    filterBySystemOnly,
    brandFilter,
    sortBy,
    resetPage,
  ]);

  const relatedSystemProducts = React.useMemo(() => {
    if (!selectedPart || baseMatchedProducts.length > 0) return [];
    const sys = MOWER_PART_SYSTEMS.find((s) => s.id === selectedPart.systemId);
    if (!sys) return [];
    return products
      .filter((p) => productMatchesPartSystem(p, sys))
      .slice(0, 6);
  }, [selectedPart, baseMatchedProducts.length, products]);

  function handleSelectSystem(systemId: PartSystemId) {
    setActiveSystemId(systemId);
    setSelectedPartSlug(null);
    setSelectedMowerTypeId(null);
    setFilterBySystemOnly(false);
    setBrandFilter("all");
    setPartQuery("");
  }

  function handleSelectPart(part: PartTypeEntry) {
    setActiveSystemId(part.systemId);
    setSelectedPartSlug(part.slug);
    setSelectedMowerTypeId(null);
    setFilterBySystemOnly(false);
    setBrandFilter("all");
    setPartQuery("");
    requestAnimationFrame(() => {
      workspaceRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  function handleBrowseWholeSystem() {
    setSelectedPartSlug(null);
    setSelectedMowerTypeId(null);
    setFilterBySystemOnly(true);
    setBrandFilter("all");
  }

  function handleSelectMowerType(shortcut: MowerTypePartsShortcut) {
    if (selectedMowerTypeId === shortcut.id) {
      setSelectedMowerTypeId(null);
      return;
    }
    setSelectedMowerTypeId(shortcut.id);
    setSelectedPartSlug(null);
    setFilterBySystemOnly(false);
    setBrandFilter("all");
    setPartQuery("");
  }

  function backToPartIndex() {
    setSelectedPartSlug(null);
    setSelectedMowerTypeId(null);
    setFilterBySystemOnly(false);
    setBrandFilter("all");
  }

  const activeSelectionTitle = selectedPart
    ? selectedPart.name
    : selectedMowerType
      ? selectedMowerType.name
      : activeSystem.name;

  const activeSystemStock = counts.bySystem[activeSystem.id] ?? 0;

  return (
    <div ref={workspaceRef} className="flex flex-col gap-6">
      {/* Clean Top Search & Machine-Type Filter Strip (No Outer Box) */}
      <div className="flex flex-col gap-4 pb-5 border-b border-outline-variant">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-2xl">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={partQuery}
              onChange={(e) => setPartQuery(e.target.value)}
              placeholder={
                machineLabel
                  ? `Search ${TOTAL_PART_TYPE_COUNT} ${machineLabel} parts (carburetor, spindle, deck belt, PTO clutch)...`
                  : `Search all ${TOTAL_PART_TYPE_COUNT} mower parts (carburetor, spindle, deck belt, PTO clutch, hydro pump)...`
              }
              aria-label={`Search ${TOTAL_PART_TYPE_COUNT} lawn mower parts`}
              className="w-full pl-10 pr-9 py-2.5 bg-surface-container-low border border-outline-variant rounded-md font-body text-body-md text-on-surface placeholder:text-muted-text focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
            />
            {partQuery && (
              <button
                type="button"
                onClick={() => setPartQuery("")}
                aria-label="Clear part search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Right Action: Show All Model Parts (when scoped to a model with stock) OR Mower Type Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {onShowAllProducts && products.length > 0 && (
              <button
                type="button"
                onClick={onShowAllProducts}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-primary/35 bg-primary-container/30 text-primary hover:bg-primary hover:text-on-primary font-label text-xs transition-colors"
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  View All {products.length}{" "}
                  {machineLabel ? `${machineLabel} ` : ""}Parts
                </span>
              </button>
            )}
            {!equipmentType && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-label text-xs text-muted-text mr-1 hidden sm:inline">
                  Mower Type:
                </span>
                {MOWER_TYPE_PARTS_SHORTCUTS.map((shortcut) => {
                  const active = selectedMowerTypeId === shortcut.id;
                  const matchCount = counts.byMowerType[shortcut.id] ?? 0;
                  return (
                    <button
                      key={shortcut.id}
                      type="button"
                      onClick={() => handleSelectMowerType(shortcut)}
                      aria-pressed={active}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label text-xs transition-colors",
                        active
                          ? "bg-primary text-on-primary"
                          : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                      )}
                    >
                      <span>{shortcut.shortLabel}</span>
                      {matchCount > 0 && (
                        <span
                          className={cn(
                            "font-mono text-[10.5px] tabular-nums",
                            active ? "text-accent" : "text-primary"
                          )}
                        >
                          {matchCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Horizontal System Strip (< lg) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden">
        {orderedSystems.map((system) => {
          const isActive =
            activeSystemId === system.id && !selectedMowerTypeId;
          const liveCount = counts.bySystem[system.id] ?? 0;
          return (
            <button
              key={system.id}
              type="button"
              onClick={() => handleSelectSystem(system.id)}
              className={cn(
                "shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-md font-label text-xs transition-colors",
                isActive
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-low text-on-surface-variant hover:text-on-surface"
              )}
            >
              <span>{system.shortName}</span>
              {liveCount > 0 && (
                <span
                  className={cn(
                    "font-mono text-[10.5px] tabular-nums px-1.5 py-0.5 rounded-sm",
                    isActive
                      ? "bg-secondary text-accent"
                      : "bg-primary-container text-on-primary-container"
                  )}
                >
                  {liveCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Open 2-Column Precision Parts Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)] gap-8 items-start">
        {/* Left Navigation Rail (Desktop — Clean Flat List, Zero Box Borders) */}
        <aside
          aria-label="Mower mechanical systems"
          className="hidden lg:flex flex-col pr-5 border-r border-outline-variant sticky top-24"
        >
          <div className="flex items-center justify-between pb-3 mb-1 border-b border-outline-variant/80">
            <span className="font-label text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
              Parts by System
            </span>
            <span className="font-mono text-[11px] text-muted-text tabular-nums">
              {MOWER_PART_SYSTEMS.length} systems
            </span>
          </div>

          <nav className="flex flex-col">
            {orderedSystems.map((system) => {
              const Icon = SYSTEM_ICONS[system.id];
              const isActive =
                activeSystemId === system.id && !selectedMowerTypeId;
              const liveCount = counts.bySystem[system.id] ?? 0;

              return (
                <button
                  key={system.id}
                  type="button"
                  onClick={() => handleSelectSystem(system.id)}
                  className={cn(
                    "group flex items-center justify-between gap-2.5 py-2.5 px-3 text-left border-l-2 transition-colors",
                    isActive
                      ? "border-primary bg-primary-container/35 text-primary font-semibold"
                      : "border-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={cn(
                        "w-4 h-4 shrink-0",
                        isActive
                          ? "text-primary"
                          : "text-muted-text group-hover:text-primary"
                      )}
                      aria-hidden="true"
                    />
                    <span className="font-body text-[13.5px] truncate">
                      {system.name}
                    </span>
                  </span>

                  {liveCount > 0 ? (
                    <span className="shrink-0 px-1.5 py-0.5 rounded-sm bg-primary-container text-on-primary-container font-mono text-[11px] font-semibold tabular-nums">
                      {liveCount}
                    </span>
                  ) : (
                    <span className="shrink-0 font-mono text-[11px] text-muted-text/75 tabular-nums">
                      {system.parts.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {onSwitchToBrands && (
            <div className="mt-5 pt-4 border-t border-outline-variant/80">
              <button
                type="button"
                onClick={onSwitchToBrands}
                className="inline-flex items-center gap-1.5 font-label text-xs text-primary hover:underline"
              >
                <span>Prefer Brand &amp; Model lookup?</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </aside>

        {/* Right Open Workspace */}
        <div className="min-w-0 flex flex-col gap-6">
          {/* Mode A: Live Search Matches Across All 311 Parts */}
          {partQuery.trim().length > 0 ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
                <h3 className="font-headline text-title-lg text-on-surface">
                  Matching Parts for &ldquo;{partQuery.trim()}&rdquo;{" "}
                  <span className="font-mono text-sm text-muted-text tabular-nums">
                    ({searchMatches.length})
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => setPartQuery("")}
                  className="font-label text-xs text-primary hover:underline"
                >
                  Clear search
                </button>
              </div>

              {searchMatches.length === 0 ? (
                <div className="py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-outline-variant">
                  <div>
                    <p className="font-title text-title-md text-on-surface">
                      No directory match for &ldquo;{partQuery.trim()}&rdquo;
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                      Our parts counter sources parts by OEM number even if they
                      aren&apos;t listed here yet.
                    </p>
                  </div>
                  <Link
                    href={
                      isUsed
                        ? "/junkyard#pull-request"
                        : buildPartContactHref(partQuery.trim())
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary shrink-0 self-start"
                  >
                    <Phone className="w-4 h-4 text-accent" aria-hidden="true" />
                    <span>Ask Parts Counter</span>
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6">
                  {searchMatches.slice(0, 45).map(({ part, system, count }) => (
                    <button
                      key={part.slug}
                      type="button"
                      onClick={() => handleSelectPart(part)}
                      className="group flex items-center justify-between gap-3 py-2.5 border-b border-outline-variant/65 text-left hover:border-primary transition-colors"
                    >
                      <div className="min-w-0">
                        <span className="font-body text-[14px] font-medium text-on-surface group-hover:text-primary block truncate">
                          {part.name}
                        </span>
                        <span className="font-body text-[11.5px] text-muted-text block truncate">
                          {system.name}
                        </span>
                      </div>
                      {count > 0 ? (
                        <span className="shrink-0 px-2 py-0.5 rounded-sm bg-primary-container text-on-primary-container font-mono text-[11px] font-semibold tabular-nums">
                          {count}
                        </span>
                      ) : (
                        <ChevronRight
                          className="w-3.5 h-3.5 shrink-0 text-outline group-hover:text-primary group-hover:translate-x-0.5 transition-all"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : isViewingProducts ? (
            /* Mode B: Open Product Results View (Clean Breadcrumb + Un-boxed Grid) */
            <div className="flex flex-col gap-5">
              {/* Breadcrumb & Back Link */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-outline-variant">
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={backToPartIndex}
                    className="inline-flex items-center gap-1.5 self-start font-label text-xs text-primary hover:underline"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      Back to{" "}
                      {selectedMowerType
                        ? "All Part Systems"
                        : `${activeSystem.name} Index`}
                    </span>
                  </button>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <h3 className="font-headline text-headline-md text-on-surface">
                      {activeSelectionTitle}
                    </h3>
                    <span className="font-mono text-sm text-on-surface-variant tabular-nums">
                      ({filteredResults.length}{" "}
                      {filteredResults.length === 1 ? "item" : "items"})
                    </span>
                  </div>
                  {selectedMowerType && (
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {selectedMowerType.subtitle} —{" "}
                      {selectedMowerType.featuredParts.join(" · ")}
                    </p>
                  )}
                </div>

                {filteredResults.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    {matchedBrands.length > 1 && (
                      <select
                        aria-label="Filter results by brand"
                        value={brandFilter}
                        onChange={(e) => setBrandFilter(e.target.value)}
                        className="pl-3 pr-9 py-2 bg-surface-container-low border border-outline-variant rounded font-label text-xs text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                      >
                        <option value="all">
                          All Brands ({matchedBrands.length})
                        </option>
                        {matchedBrands.map(([slug, name]) => (
                          <option key={slug} value={slug}>
                            {name}
                          </option>
                        ))}
                      </select>
                    )}

                    {filteredResults.length > 1 && (
                      <>
                        <select
                          aria-label="Sort matching parts"
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as SortKey)}
                          className="pl-3 pr-9 py-2 bg-surface-container-low border border-outline-variant rounded font-label text-xs text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                        >
                          <option value="featured">Sort: Featured</option>
                          <option value="price-asc">Price: Low to High</option>
                          <option value="price-desc">Price: High to Low</option>
                        </select>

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
                            <LayoutGrid
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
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
                            <List className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              {filteredResults.length === 0 ? (
                <div className="flex flex-col gap-8">
                  <div className="py-6 px-5 rounded-md bg-surface-container-low border border-outline-variant flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="max-w-xl">
                      <h4 className="font-headline text-title-lg text-on-surface">
                        No {conditionLabel} &ldquo;{activeSelectionTitle}&rdquo;
                        {machineLabel ? ` for ${machineLabel}` : ""} listed
                        online yet
                      </h4>
                      <p className="font-body text-body-sm text-on-surface-variant mt-1">
                        We stock and pull{" "}
                        {machineLabel ? `${machineLabel} ` : ""}
                        {activeSelectionTitle.toLowerCase()} through our parts
                        desk ({storeSettings.phone}). Request it below and our
                        counter will confirm fitment &amp; pricing same day.
                      </p>
                    </div>
                    <Link
                      href={
                        isUsed
                          ? "/junkyard#pull-request"
                          : buildPartContactHref(activeSelectionTitle)
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary shrink-0 self-start"
                    >
                      {isUsed ? (
                        <Recycle
                          className="w-4 h-4 text-accent"
                          aria-hidden="true"
                        />
                      ) : (
                        <Phone
                          className="w-4 h-4 text-accent"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {isUsed
                          ? `Request Used ${activeSelectionTitle}`
                          : `Request ${activeSelectionTitle}`}
                      </span>
                    </Link>
                  </div>

                  {relatedSystemProducts.length > 0 && (
                    <div className="flex flex-col gap-3">
                      <h4 className="font-headline text-title-md text-on-surface">
                        Other In-Stock {activeSystem.name}
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md items-stretch">
                        {relatedSystemProducts.map((item) => (
                          <div key={item.id} className="h-full">
                            <ProductCard product={item} showShortDescription />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : viewMode === "grid" ? (
                <div className="flex flex-col gap-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md items-stretch">
                    {paginatedItems.map((product) => (
                      <div key={product.id} className="h-full">
                        <ProductCard product={product} showShortDescription />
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
                    scrollTargetRef={workspaceRef}
                  />
                </div>
              ) : (
                <div className="flex flex-col gap-6">
                  <div className="flex flex-col gap-gutter-sm">
                    {paginatedItems.map((product) => (
                      <ProductListRow key={product.id} product={product} />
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
                    scrollTargetRef={workspaceRef}
                  />
                </div>
              )}
            </div>
          ) : (
            /* Mode C: Default Clean Typographic Part Index for the Active System */
            <div className="flex flex-col gap-5">
              {/* System Header (Open typography, clean hairline rule) */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-outline-variant">
                <div>
                  <h3 className="font-headline text-headline-md text-on-surface">
                    {activeSystem.name}
                    {machineLabel ? (
                      <span className="font-body text-title-md font-normal text-on-surface-variant">
                        {" "}
                        · {machineLabel}
                      </span>
                    ) : null}
                  </h3>
                  <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                    {activeSystem.tagline}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {activeSystemStock > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setOnlyStockedTypes((v) => !v)}
                        aria-pressed={onlyStockedTypes}
                        className={cn(
                          "px-3 py-1.5 rounded-md font-label text-xs border transition-colors",
                          onlyStockedTypes
                            ? "bg-primary text-on-primary border-primary"
                            : "bg-surface text-on-surface-variant border-outline-variant hover:border-primary hover:text-on-surface"
                        )}
                      >
                        In Stock Only
                      </button>
                      <button
                        type="button"
                        onClick={handleBrowseWholeSystem}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-primary text-on-primary hover:bg-secondary font-label text-xs transition-colors"
                      >
                        <span>
                          Browse All {activeSystemStock} {activeSystem.shortName}{" "}
                          Parts
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Clean 3-Column Hairline Link List (Zero Heavy Box Borders) */}
              {activeSystemParts.length === 0 ? (
                <div className="py-8 text-center flex flex-col items-center gap-2">
                  <p className="font-body text-body-sm text-on-surface-variant">
                    No individual part types are currently stocked in{" "}
                    {activeSystem.name}.
                  </p>
                  <button
                    type="button"
                    onClick={() => setOnlyStockedTypes(false)}
                    className="font-label text-xs text-primary hover:underline"
                  >
                    Show all {activeSystem.parts.length} {activeSystem.shortName}{" "}
                    part types
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-7">
                  {activeSystemParts.map((part) => {
                    const partCount = counts.byPartSlug[part.slug] ?? 0;
                    const hasStock = partCount > 0;
                    return (
                      <button
                        key={part.slug}
                        type="button"
                        onClick={() => handleSelectPart(part)}
                        className="group flex items-center justify-between gap-2.5 py-2.5 border-b border-outline-variant/60 text-left hover:border-primary transition-colors"
                      >
                        <span
                          className={cn(
                            "font-body text-[14px] truncate transition-colors",
                            hasStock
                              ? "font-semibold text-on-surface group-hover:text-primary"
                              : "font-normal text-on-surface-variant group-hover:text-primary"
                          )}
                        >
                          {part.name}
                        </span>

                        {hasStock ? (
                          <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-primary-container text-on-primary-container font-mono text-[11px] font-semibold tabular-nums">
                            {partCount} in stock
                          </span>
                        ) : (
                          <span className="shrink-0 font-mono text-[11px] text-muted-text/60 group-hover:text-primary tabular-nums">
                            0
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
