"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  Armchair,
  ArrowRight,
  CheckCircle2,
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
  RotateCcw,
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
  onSwitchToBrands?: () => void;
}

export function PartsTaxonomyExplorer({
  department,
  products,
  onSwitchToBrands,
}: PartsTaxonomyExplorerProps) {
  const { storeSettings } = useStorefront();
  const isUsed = department === "used-parts";
  const conditionLabel = isUsed ? "Used OEM" : "New OEM";

  const [partQuery, setPartQuery] = React.useState("");
  const [activeSystemId, setActiveSystemId] = React.useState<PartSystemId>("engine-parts");
  const [selectedPartSlug, setSelectedPartSlug] = React.useState<string | null>(null);
  const [selectedMowerTypeId, setSelectedMowerTypeId] = React.useState<
    MowerTypePartsShortcut["id"] | null
  >(null);
  const [filterBySystemOnly, setFilterBySystemOnly] = React.useState(false);
  const [onlyStockedTypes, setOnlyStockedTypes] = React.useState(false);
  const [brandFilter, setBrandFilter] = React.useState("all");
  const [sortBy, setSortBy] = React.useState<SortKey>("featured");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");

  const trayRef = React.useRef<HTMLDivElement>(null);
  const resultsRef = React.useRef<HTMLDivElement>(null);

  const counts = React.useMemo(
    () => computePartsTaxonomyCounts(products),
    [products]
  );

  // Order systems so stocked systems float gracefully to the front when inventory exists
  const orderedSystems = React.useMemo(() => {
    const hasAnyStock = products.length > 0;
    if (!hasAnyStock) return MOWER_PART_SYSTEMS;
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
        ? MOWER_TYPE_PARTS_SHORTCUTS.find((m) => m.id === selectedMowerTypeId) ??
          null
        : null,
    [selectedMowerTypeId]
  );

  // Live instant search across all 311 parts + systems
  const searchMatches = React.useMemo(() => {
    const q = partQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ part: PartTypeEntry; system: PartSystemGroup; count: number }> = [];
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

  // Parts inside the currently active system (sorted stocked-first)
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

  // Matching products for the Results Stage (when a part, system, or mower type is active)
  const hasResultsSelection =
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

  // Available brands within matched results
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
  }, [selectedPartSlug, selectedMowerTypeId, filterBySystemOnly, brandFilter, sortBy, resetPage]);

  // Related products from same mechanical system when a specific part has 0 exact listings
  const relatedSystemProducts = React.useMemo(() => {
    if (!selectedPart || baseMatchedProducts.length > 0) return [];
    const sys = MOWER_PART_SYSTEMS.find((s) => s.id === selectedPart.systemId);
    if (!sys) return [];
    return products
      .filter((p) => productMatchesPartSystem(p, sys))
      .slice(0, 6);
  }, [selectedPart, baseMatchedProducts.length, products]);

  const stockedSystemsCount = React.useMemo(
    () =>
      MOWER_PART_SYSTEMS.filter((s) => (counts.bySystem[s.id] ?? 0) > 0).length,
    [counts.bySystem]
  );

  function handleSelectSystem(systemId: PartSystemId) {
    setActiveSystemId(systemId);
    setSelectedPartSlug(null);
    setSelectedMowerTypeId(null);
    setFilterBySystemOnly(false);
    setBrandFilter("all");
    requestAnimationFrame(() => {
      trayRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  function handleSelectPart(part: PartTypeEntry) {
    setActiveSystemId(part.systemId);
    setSelectedPartSlug(part.slug);
    setSelectedMowerTypeId(null);
    setFilterBySystemOnly(false);
    setBrandFilter("all");
    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function handleBrowseWholeSystem() {
    setSelectedPartSlug(null);
    setSelectedMowerTypeId(null);
    setFilterBySystemOnly(true);
    setBrandFilter("all");
    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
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
    if (shortcut.relatedSystemIds[0]) {
      setActiveSystemId(shortcut.relatedSystemIds[0]);
    }
    requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function clearSelection() {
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

  const ActiveSystemIcon = SYSTEM_ICONS[activeSystem.id];

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Top Workbench Header & Instant 311-Part Finder */}
      <div className="flex flex-col gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 font-label text-label-sm text-primary uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-accent" />
              <span>
                Complete {conditionLabel} Parts Schematic ·{" "}
                {MOWER_PART_SYSTEMS.length} Systems · {TOTAL_PART_TYPE_COUNT}{" "}
                Part Types
              </span>
            </div>
            <h2 className="font-headline text-headline-lg text-on-surface mt-1">
              Find Your Exact {conditionLabel} Mower Part
            </h2>
            <p className="font-body text-body-md text-on-surface-variant mt-1">
              Search all {TOTAL_PART_TYPE_COUNT} lawn mower components instantly
              or pick a mechanical system below to inspect every sub-part.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            {products.length > 0 && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-primary-container/70 border border-primary/20 font-mono text-xs text-on-primary-container tabular-nums">
                <CheckCircle2 className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                <span>
                  {products.length} {isUsed ? "used" : "new"} listings across{" "}
                  {stockedSystemsCount} systems
                </span>
              </div>
            )}
            {onSwitchToBrands && (
              <button
                type="button"
                onClick={onSwitchToBrands}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant bg-surface-container-low hover:border-primary hover:text-primary font-label text-xs text-on-surface transition-colors"
              >
                <span>Know your brand &amp; model?</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Instant Live Part Search Bar */}
        <div className="relative">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm bg-surface-container-low border border-outline-variant rounded-md p-1.5 focus-within:border-primary focus-within:bg-surface focus-within:ring-1 focus-within:ring-primary transition-all">
            <label className="relative flex items-center flex-1">
              <span className="sr-only">
                Search {TOTAL_PART_TYPE_COUNT} lawn mower parts
              </span>
              <Search
                className="w-4 h-4 absolute left-3 text-primary pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={partQuery}
                onChange={(e) => setPartQuery(e.target.value)}
                placeholder="Search any part (carburetor, spindle assembly, PTO clutch, hydro pump, mulching blades...)"
                className="w-full pl-9 pr-9 py-2 bg-transparent font-body text-body-md text-on-surface placeholder:text-muted-text border-0 focus:ring-0"
              />
              {partQuery && (
                <button
                  type="button"
                  onClick={() => setPartQuery("")}
                  aria-label="Clear part search"
                  className="absolute right-2.5 text-on-surface-variant hover:text-on-surface"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </label>

            {/* Quick popular search chips on desktop */}
            {!partQuery && (
              <div className="hidden xl:flex items-center gap-1.5 pr-1.5">
                <span className="font-label text-[11px] text-muted-text uppercase mr-0.5">
                  Quick:
                </span>
                {[
                  "Deck belt",
                  "Carburetor",
                  "Spindle",
                  "PTO clutch",
                  "Hydrostatic",
                ].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setPartQuery(term)}
                    className="px-2.5 py-1 rounded-sm bg-surface border border-outline-variant hover:border-primary hover:text-primary font-label text-xs text-on-surface-variant transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Instant Search Results Panel (Appears only while searching) */}
          {partQuery.trim().length > 0 && (
            <div className="mt-2 bg-surface border border-primary/40 rounded-md p-gutter-md shadow-[0_12px_32px_rgba(23,63,43,0.10)] flex flex-col gap-gutter-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline-variant">
                <span className="font-label text-xs text-primary uppercase tracking-wider">
                  {searchMatches.length}{" "}
                  {searchMatches.length === 1 ? "part type" : "part types"}{" "}
                  matching &ldquo;{partQuery.trim()}&rdquo;
                </span>
                <button
                  type="button"
                  onClick={() => setPartQuery("")}
                  className="font-label text-xs text-on-surface-variant hover:text-primary"
                >
                  Close search
                </button>
              </div>

              {searchMatches.length === 0 ? (
                <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Didn&apos;t find &ldquo;{partQuery.trim()}&rdquo; in our
                    directory? Send us the part name or OEM number and our
                    counter will source it.
                  </p>
                  <Link
                    href={`/contact?part=${encodeURIComponent(partQuery.trim())}&condition=${isUsed ? "used" : "new"}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary text-on-primary rounded font-label text-xs hover:bg-secondary shrink-0 self-start sm:self-auto"
                  >
                    <Phone className="w-3.5 h-3.5 text-accent" />
                    <span>Request This Part</span>
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
                  {searchMatches.slice(0, 30).map(({ part, system, count }) => {
                    const isSelected = selectedPartSlug === part.slug;
                    return (
                      <button
                        key={part.slug}
                        type="button"
                        onClick={() => {
                          handleSelectPart(part);
                          setPartQuery("");
                        }}
                        className={cn(
                          "group text-left rounded border px-3 py-2 flex items-center justify-between gap-2 transition-colors",
                          isSelected
                            ? "bg-primary text-on-primary border-primary"
                            : count > 0
                              ? "bg-primary-container/25 border-primary/30 hover:border-primary hover:bg-surface"
                              : "bg-surface-container-low border-outline-variant hover:border-primary hover:bg-surface"
                        )}
                      >
                        <div className="min-w-0">
                          <p
                            className={cn(
                              "font-title text-[13.5px] font-semibold truncate",
                              isSelected
                                ? "text-surface"
                                : "text-on-surface group-hover:text-primary"
                            )}
                          >
                            {part.name}
                          </p>
                          <p
                            className={cn(
                              "font-mono text-[11px] truncate",
                              isSelected
                                ? "text-accent"
                                : "text-on-surface-variant"
                            )}
                          >
                            {system.code} · {system.shortName}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 px-2 py-0.5 rounded-sm font-mono text-[11px] tabular-nums",
                            isSelected
                              ? "bg-accent text-on-accent font-semibold"
                              : count > 0
                                ? "bg-primary-container text-on-primary-container font-semibold"
                                : "bg-surface border border-outline-variant text-muted-text"
                          )}
                        >
                          {count > 0 ? `${count} in stock` : "0"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 13 Mechanical System Cards Grid */}
      <div className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs px-2 py-0.5 rounded-sm bg-charcoal text-accent font-semibold">
              STEP 1
            </span>
            <h3 className="font-headline text-title-lg text-on-surface">
              Select a Mechanical System ({MOWER_PART_SYSTEMS.length})
            </h3>
          </div>
          <span className="font-body text-xs text-on-surface-variant">
            Click any system card to inspect its exact parts below
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {orderedSystems.map((system) => {
            const Icon = SYSTEM_ICONS[system.id];
            const isActive = activeSystemId === system.id && !selectedMowerTypeId;
            const liveCount = counts.bySystem[system.id] ?? 0;
            const isRelatedToMowerType =
              selectedMowerType?.relatedSystemIds.includes(system.id) ?? false;

            return (
              <button
                key={system.id}
                type="button"
                onClick={() => handleSelectSystem(system.id)}
                aria-pressed={isActive}
                className={cn(
                  "group relative text-left rounded-md border p-4 flex flex-col gap-2.5 transition-all duration-150",
                  isActive
                    ? "bg-primary text-on-primary border-primary shadow-[0_10px_24px_rgba(23,63,43,0.18)]"
                    : liveCount > 0
                      ? "bg-surface border-primary/35 hover:border-primary hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(23,63,43,0.08)]"
                      : isRelatedToMowerType
                        ? "bg-primary-container/20 border-primary/40 hover:bg-surface hover:border-primary"
                        : "bg-surface-container-low/75 border-outline-variant hover:bg-surface hover:border-primary"
                )}
              >
                {/* Top row: Icon + System Number + Arrow */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={cn(
                        "w-9 h-9 rounded flex items-center justify-center shrink-0 transition-colors",
                        isActive
                          ? "bg-secondary text-accent border border-accent/30"
                          : liveCount > 0
                            ? "bg-primary-container text-primary group-hover:bg-primary group-hover:text-accent"
                            : "bg-surface border border-outline-variant text-on-surface-variant group-hover:bg-primary-container group-hover:text-primary"
                      )}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <span
                        className={cn(
                          "font-mono text-[10.5px] uppercase tracking-wider block leading-none",
                          isActive ? "text-accent" : "text-muted-text"
                        )}
                      >
                        SYS {system.code}
                      </span>
                      <h4
                        className={cn(
                          "font-title text-[15px] font-semibold leading-snug mt-0.5 truncate",
                          isActive
                            ? "text-surface"
                            : "text-on-surface group-hover:text-primary"
                        )}
                      >
                        {system.name}
                      </h4>
                    </div>
                  </div>
                  <ChevronRight
                    className={cn(
                      "w-4 h-4 shrink-0 mt-1 transition-transform",
                      isActive
                        ? "text-accent rotate-90"
                        : "text-outline group-hover:text-primary group-hover:translate-x-0.5"
                    )}
                    aria-hidden="true"
                  />
                </div>

                {/* Short 1-2 line description */}
                <p
                  className={cn(
                    "font-body text-xs line-clamp-2 leading-relaxed",
                    isActive ? "text-on-charcoal/90" : "text-on-surface-variant"
                  )}
                >
                  {system.tagline}
                </p>

                {/* Bottom telemetry strip */}
                <div
                  className={cn(
                    "mt-auto pt-2 border-t flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums",
                    isActive ? "border-secondary" : "border-outline-variant/80"
                  )}
                >
                  <span
                    className={
                      isActive ? "text-on-charcoal/80" : "text-on-surface-variant"
                    }
                  >
                    {system.parts.length} part types
                  </span>
                  {liveCount > 0 ? (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 px-2 py-0.5 rounded-sm font-semibold",
                        isActive
                          ? "bg-accent text-on-accent"
                          : "bg-primary-container text-on-primary-container"
                      )}
                    >
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      {liveCount} in stock
                    </span>
                  ) : (
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded-sm",
                        isActive
                          ? "bg-secondary text-on-charcoal/75"
                          : "bg-surface text-muted-text border border-outline-variant/70"
                      )}
                    >
                      0 listed
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 2: Active System Expandable Component Tray (Clean, Compact, Never All 311 At Once) */}
      <div
        ref={trayRef}
        className="rounded-md border border-primary/30 bg-surface overflow-hidden shadow-[0_6px_24px_rgba(23,63,43,0.06)]"
      >
        {/* Tray Header */}
        <div className="bg-charcoal text-on-charcoal px-gutter-lg py-gutter-md flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm border-b border-secondary">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded bg-primary border border-secondary text-accent flex items-center justify-center shrink-0">
              <ActiveSystemIcon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] text-accent uppercase tracking-wider">
                  STEP 2 · SYSTEM {activeSystem.code}
                </span>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-primary/80 text-surface border border-secondary tabular-nums">
                  {activeSystem.parts.length} components
                </span>
                {(counts.bySystem[activeSystem.id] ?? 0) > 0 && (
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-accent text-on-accent font-semibold tabular-nums">
                    {counts.bySystem[activeSystem.id]} in stock
                  </span>
                )}
              </div>
              <h3 className="font-headline text-headline-sm text-surface mt-0.5">
                {activeSystem.name}
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {(counts.bySystem[activeSystem.id] ?? 0) > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setOnlyStockedTypes((v) => !v)}
                  aria-pressed={onlyStockedTypes}
                  className={cn(
                    "px-3 py-1.5 rounded-sm font-label text-xs transition-colors border",
                    onlyStockedTypes
                      ? "bg-accent text-on-accent border-accent font-semibold"
                      : "bg-primary/60 text-surface border-secondary hover:border-accent"
                  )}
                >
                  In Stock Types Only
                </button>
                <button
                  type="button"
                  onClick={handleBrowseWholeSystem}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm bg-accent text-on-accent hover:bg-accent-container font-label text-xs font-semibold transition-colors"
                >
                  <span>
                    View All {counts.bySystem[activeSystem.id]}{" "}
                    {activeSystem.shortName} Parts
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Component Pills Grid */}
        <div className="p-gutter-lg bg-surface-container-low/45">
          {activeSystemParts.length === 0 ? (
            <div className="py-6 text-center flex flex-col items-center gap-2">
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
            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {activeSystemParts.map((part, idx) => {
                const partCount = counts.byPartSlug[part.slug] ?? 0;
                const isSelected = selectedPartSlug === part.slug;
                return (
                  <button
                    key={part.slug}
                    type="button"
                    onClick={() => handleSelectPart(part)}
                    className={cn(
                      "group text-left rounded border px-3 py-2.5 flex items-center justify-between gap-2 transition-all duration-150",
                      isSelected
                        ? "bg-primary text-on-primary border-primary shadow-sm"
                        : partCount > 0
                          ? "bg-surface border-primary/40 hover:border-primary hover:bg-primary-container/20"
                          : "bg-surface border-outline-variant/85 hover:border-primary hover:bg-surface"
                    )}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          "font-mono text-[10.5px] tabular-nums shrink-0 w-5",
                          isSelected ? "text-accent" : "text-muted-text"
                        )}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={cn(
                          "font-body text-[13.5px] font-medium truncate",
                          isSelected
                            ? "text-surface font-semibold"
                            : "text-on-surface group-hover:text-primary"
                        )}
                      >
                        {part.name}
                      </span>
                    </div>

                    {partCount > 0 ? (
                      <span
                        className={cn(
                          "shrink-0 px-2 py-0.5 rounded-sm font-mono text-[11px] font-semibold tabular-nums",
                          isSelected
                            ? "bg-accent text-on-accent"
                            : "bg-primary-container text-on-primary-container"
                        )}
                      >
                        {partCount}
                      </span>
                    ) : (
                      <span
                        className={cn(
                          "shrink-0 font-mono text-[10.5px] tabular-nums",
                          isSelected
                            ? "text-on-charcoal/70"
                            : "text-muted-text/70 group-hover:text-primary"
                        )}
                      >
                        0
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Live Filtered Products Stage (Shown When Any Part, System, or Mower Type Is Clicked) */}
      {hasResultsSelection && (
        <div
          ref={resultsRef}
          className="rounded-md border border-outline-variant bg-surface p-gutter-lg flex flex-col gap-gutter-lg shadow-[0_4px_20px_rgba(23,63,43,0.06)]"
        >
          {/* Results Stage Header */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-primary">
                <span>{conditionLabel} Parts</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                {selectedPart ? (
                  <>
                    <span>{activeSystem.name}</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="font-semibold text-on-surface">
                      {selectedPart.name}
                    </span>
                  </>
                ) : (
                  <span className="font-semibold text-on-surface">
                    {activeSelectionTitle}
                  </span>
                )}
              </div>
              <h3 className="font-headline text-headline-md text-on-surface">
                {activeSelectionTitle}{" "}
                <span className="font-mono text-title-md text-primary tabular-nums">
                  ({filteredResults.length})
                </span>
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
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
                      <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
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

              <button
                type="button"
                onClick={clearSelection}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded border border-outline-variant bg-surface-container-low hover:border-primary font-label text-xs text-on-surface-variant hover:text-on-surface"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          {/* Results Grid or Counter Request Card */}
          {filteredResults.length === 0 ? (
            <div className="flex flex-col gap-gutter-lg">
              <div className="rounded-md bg-surface-container-low border border-outline-variant p-gutter-lg flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
                <div className="max-w-xl flex flex-col gap-1.5">
                  <span className="font-mono text-xs text-primary uppercase tracking-wider">
                    Counter &amp; Warehouse Sourcing · {conditionLabel}
                  </span>
                  <h4 className="font-headline text-headline-sm text-on-surface">
                    No {conditionLabel} &ldquo;{activeSelectionTitle}&rdquo;
                    Listed Online Yet
                  </h4>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    We stock and pull thousands of {activeSelectionTitle.toLowerCase()}{" "}
                    items through our dealership parts desk and salvage yard.
                    Send us your mower brand and model number and we&apos;ll
                    quote availability same day ({storeSettings.phone}).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    href={
                      isUsed
                        ? `/junkyard#pull-request`
                        : `/contact?part=${encodeURIComponent(activeSelectionTitle)}&condition=new`
                    }
                    className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary transition-colors"
                  >
                    {isUsed ? (
                      <Recycle className="w-4 h-4 text-accent" aria-hidden="true" />
                    ) : (
                      <Phone className="w-4 h-4 text-accent" aria-hidden="true" />
                    )}
                    <span>
                      {isUsed
                        ? `Request Used ${activeSelectionTitle}`
                        : `Request ${activeSelectionTitle}`}
                    </span>
                  </Link>
                  {onSwitchToBrands && (
                    <button
                      type="button"
                      onClick={onSwitchToBrands}
                      className="px-gutter-md py-2.5 bg-surface border border-outline-variant rounded font-label text-label-md text-on-surface hover:border-primary"
                    >
                      Browse by Brand
                    </button>
                  )}
                </div>
              </div>

              {/* Helpful fallback: Related in-stock parts in the same mechanical system */}
              {relatedSystemProducts.length > 0 && (
                <div className="flex flex-col gap-gutter-sm">
                  <h4 className="font-headline text-title-md text-on-surface">
                    Other In-Stock {activeSystem.name} Ready to Ship
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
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
            <div className="flex flex-col gap-gutter-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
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
                scrollTargetRef={resultsRef}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-gutter-md">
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
                scrollTargetRef={resultsRef}
              />
            </div>
          )}
        </div>
      )}

      {/* Section 14: Parts by Mower Type (3 Clean Visual Quick-Paths) */}
      <div className="pt-gutter-md border-t border-outline-variant flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="font-mono text-xs text-primary uppercase tracking-wider">
              Section 14 · Shop by Machine Style
            </span>
            <h3 className="font-headline text-headline-sm text-on-surface mt-0.5">
              Parts Specific to Your Mower Type
            </h3>
          </div>
          <span className="font-body text-xs text-on-surface-variant">
            Click a machine class to filter common assemblies for that style
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          {MOWER_TYPE_PARTS_SHORTCUTS.map((shortcut) => {
            const isSelected = selectedMowerTypeId === shortcut.id;
            const matchCount = counts.byMowerType[shortcut.id] ?? 0;
            return (
              <button
                key={shortcut.id}
                type="button"
                onClick={() => handleSelectMowerType(shortcut)}
                aria-pressed={isSelected}
                className={cn(
                  "group text-left rounded-md border p-gutter-md flex flex-col gap-gutter-sm transition-all duration-150",
                  isSelected
                    ? "bg-primary text-on-primary border-primary shadow-md"
                    : "bg-surface-container-low border-outline-variant hover:bg-surface hover:border-primary"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4
                      className={cn(
                        "font-headline text-title-md",
                        isSelected
                          ? "text-surface"
                          : "text-on-surface group-hover:text-primary"
                      )}
                    >
                      {shortcut.name}
                    </h4>
                    <p
                      className={cn(
                        "font-body text-xs mt-0.5",
                        isSelected
                          ? "text-on-charcoal/85"
                          : "text-on-surface-variant"
                      )}
                    >
                      {shortcut.subtitle}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 px-2 py-0.5 rounded-sm font-mono text-[11px] tabular-nums",
                      isSelected
                        ? "bg-accent text-on-accent font-semibold"
                        : matchCount > 0
                          ? "bg-primary-container text-on-primary-container font-semibold"
                          : "bg-surface border border-outline-variant text-muted-text"
                    )}
                  >
                    {matchCount} {matchCount === 1 ? "item" : "items"}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1 mt-auto">
                  {shortcut.featuredParts.map((label) => (
                    <span
                      key={label}
                      className={cn(
                        "px-2 py-0.5 rounded-sm font-body text-[11.5px]",
                        isSelected
                          ? "bg-secondary text-on-charcoal"
                          : "bg-surface border border-outline-variant/80 text-on-surface-variant"
                      )}
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
