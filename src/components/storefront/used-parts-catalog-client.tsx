"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Clock,
  Cog,
  Disc,
  Gauge,
  LayoutGrid,
  List,
  Recycle,
  RotateCcw,
  Search,
  ShieldCheck,
  Tag,
  X,
} from "lucide-react";
import type { StorefrontProduct } from "@/lib/data/dev-storefront";
import { cn, formatMoney, normalizePartNumber } from "@/lib/utils";
import { PaginationBar, SectionContainer, usePagination } from "@/components/ui";
import { ProductCard } from "./product-card";
import { ProductListRow } from "./product-list-row";

type UsedPartGroup =
  | "all"
  | "Engine & Tune-Up"
  | "Drivetrain & Tires"
  | "Deck & Blades";

type SortMode = "savings" | "price-asc" | "price-desc";

const USED_PART_CARDS: {
  id: Exclude<UsedPartGroup, "all">;
  title: string;
  subtitle: string;
  examples: string;
  icon: typeof Cog;
}[] = [
  {
    id: "Engine & Tune-Up",
    title: "Used Engines & PTO Clutches",
    subtitle: "Compression-tested runners & verified electric PTOs",
    examples: "Kohler Command V-Twins · Ogura clutches · Starters & carbs",
    icon: Cog,
  },
  {
    id: "Drivetrain & Tires",
    title: "Used Transaxles & Wheels",
    subtitle: "Bench-tested hydrostatic drives & matched wheel sets",
    examples: "Hydro-Gear ZT-3100 · Tuff Torq drives · 80%-tread rear tires",
    icon: Gauge,
  },
  {
    id: "Deck & Blades",
    title: "Used Decks, Spindles & Hardware",
    subtitle: "Straight fabricated deck shells & quiet-bearing spindles",
    examples: '61" Velocity Plus decks · Cast spindles · Idler arms & pulleys',
    icon: Disc,
  },
];

const USED_PARTS_PROOF = [
  {
    icon: ShieldCheck,
    value: "Bench-Tested OEM",
    detail: "Compression, coil & load checked",
  },
  {
    icon: Tag,
    value: "Save 40%–65%",
    detail: "Genuine OEM pulls vs. new list",
  },
  {
    icon: Clock,
    value: "30-Day Guarantee",
    detail: "Verified fitment & function backing",
  },
  {
    icon: Recycle,
    value: "Direct Yard Pulls",
    detail: "Disassembled in our service shop",
  },
];

interface UsedPartsCatalogClientProps {
  products: StorefrontProduct[];
}

export function UsedPartsCatalogClient({
  products,
}: UsedPartsCatalogClientProps) {
  const [query, setQuery] = React.useState("");
  const [group, setGroup] = React.useState<UsedPartGroup>("all");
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

  const groupCounts = React.useMemo(() => {
    const counts: Record<UsedPartGroup, number> = {
      all: products.length,
      "Engine & Tune-Up": 0,
      "Drivetrain & Tires": 0,
      "Deck & Blades": 0,
    };
    for (const p of products) {
      if (p.partGroup && p.partGroup in counts) {
        counts[p.partGroup] += 1;
      }
    }
    return counts;
  }, [products]);

  const totalSavingsCents = React.useMemo(
    () =>
      products.reduce((sum, p) => {
        if (p.salePriceCents != null && p.salePriceCents < p.priceCents) {
          return sum + (p.priceCents - p.salePriceCents);
        }
        return sum;
      }, 0),
    [products]
  );

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const normQ = normalizePartNumber(query);

    const list = products.filter((p) => {
      if (group !== "all" && p.partGroup !== group) return false;
      if (selectedBrand !== "all" && p.brandSlug !== selectedBrand) return false;
      if (!q) return true;
      const matchesMpn =
        normQ.length > 0 &&
        (normalizePartNumber(p.mpn).includes(normQ) ||
          normalizePartNumber(p.sku).includes(normQ) ||
          p.crossReferenceMpns.some((m) =>
            normalizePartNumber(m).includes(normQ)
          ));
      return (
        matchesMpn ||
        p.name.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const priceA = a.salePriceCents ?? a.priceCents;
      const priceB = b.salePriceCents ?? b.priceCents;
      const saveA = Math.max(0, a.priceCents - priceA);
      const saveB = Math.max(0, b.priceCents - priceB);
      if (sortBy === "price-asc") return priceA - priceB;
      if (sortBy === "price-desc") return priceB - priceA;
      return saveB - saveA;
    });
  }, [products, group, selectedBrand, query, sortBy]);

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
    resetPage,
  } = usePagination(filtered, 24);

  React.useEffect(() => {
    resetPage();
  }, [group, selectedBrand, query, sortBy, resetPage]);

  React.useEffect(() => {
    let active = true;
    if (
      !gridRef.current ||
      (typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    ) {
      return;
    }
    (async () => {
      const gsapModule = await import("gsap");
      if (!active || !gridRef.current) return;
      const gsap = gsapModule.gsap ?? gsapModule.default;
      const cards = gridRef.current.querySelectorAll("[data-used-part-card]");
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
  }, [group, selectedBrand, query, sortBy, viewMode, page]);

  const hasActiveFilters =
    group !== "all" || selectedBrand !== "all" || query.trim().length > 0;

  function resetAll() {
    setGroup("all");
    setSelectedBrand("all");
    setQuery("");
  }

  return (
    <>
      {/* Editorial Workshop Hero */}
      <div className="border-b border-secondary bg-charcoal">
        <section
          aria-label="Shop-Tested Used OEM Mower Parts"
          className="relative bg-charcoal text-on-charcoal overflow-hidden min-h-[460px] lg:min-h-[520px] flex items-center py-section-sm"
        >
          <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/banners/used-parts-hero-bench.jpg"
              alt="Tested used OEM mower components, cast pulleys, spindles, and hydrostatic assemblies on a steel shop bench"
              className="w-full h-full object-cover object-center"
            />
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0B1710]/95 via-[#0F2418]/82 to-[#0F2418]/30"
          />

          <div className="relative z-10 w-full">
            <SectionContainer>
              <div className="max-w-2xl flex flex-col gap-gutter-md lg:gap-gutter-lg">
                <nav
                  aria-label="Breadcrumb"
                  className="flex items-center gap-gutter-xs font-body text-body-sm text-accent"
                >
                  <Link href="/" className="hover:underline">
                    Home
                  </Link>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="text-surface">Used Parts</span>
                </nav>

                <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-sm py-1 bg-primary/95 text-on-primary rounded-sm border border-secondary">
                  <span className="w-2 h-2 bg-accent rounded-full" />
                  <span className="font-label text-label-sm uppercase tracking-wider">
                    Bench-Tested Salvage &amp; OEM Pulls · Save 40%–65%
                  </span>
                </div>

                <div className="flex flex-col gap-gutter-sm">
                  <h1 className="font-display text-display-lg-mobile md:text-display-lg text-surface text-balance">
                    Shop-Tested Used OEM Parts.
                  </h1>
                  <p className="font-body text-body-lg text-on-charcoal/95 max-w-xl text-pretty">
                    Keep your commercial or residential mower running for half
                    the price of new. Every transaxle, running engine, PTO
                    clutch, and deck shell is pulled and tested by our
                    technicians before shipping.
                  </p>
                </div>

                {/* Integrated Search Bar */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    catalogRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }}
                  className="w-full max-w-xl bg-surface p-1.5 rounded border border-outline-variant shadow-[0_14px_36px_rgba(0,0,0,0.32)] flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5"
                >
                  <label className="relative flex items-center flex-1">
                    <span className="sr-only">
                      Search used OEM parts by MPN, brand, or component
                    </span>
                    <Search
                      className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search used parts (ZT-3100, PTO clutch, Scag deck, AM144608)..."
                      className="w-full pl-9 pr-3 py-2.5 bg-transparent text-on-surface font-body text-body-md placeholder:text-on-surface-variant border-0 focus:ring-0"
                    />
                  </label>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 px-gutter-lg py-2.5 bg-accent text-on-accent font-label text-label-lg rounded-sm hover:bg-accent-container active:scale-[0.98] transition-all duration-state-change shrink-0"
                  >
                    <span>Search Used Parts</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-gutter-md">
                  <Link
                    href="/junkyard"
                    className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 bg-primary text-on-primary border border-secondary font-label text-label-lg rounded hover:bg-secondary active:scale-[0.98] transition-all duration-state-change"
                  >
                    <Recycle className="w-4 h-4 text-accent" aria-hidden="true" />
                    <span>Request a Junkyard Part Pull</span>
                  </Link>
                  <Link
                    href="/categories/mower-engine-parts"
                    className="inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-2 text-surface hover:text-accent font-label text-label-md transition-colors duration-state-change"
                  >
                    <span>Prefer brand-new OEM parts?</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </SectionContainer>
          </div>
        </section>

        {/* Docked Proof Strip */}
        <div className="bg-charcoal text-on-charcoal border-t border-secondary">
          <SectionContainer className="py-gutter-md">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg">
              {USED_PARTS_PROOF.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.value} className="flex items-center gap-gutter-sm">
                    <div className="w-8 h-8 rounded bg-primary/70 border border-secondary text-accent flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-label text-label-md text-surface leading-tight truncate">
                        {item.value}
                      </p>
                      <p className="font-body text-body-sm text-on-charcoal/80 leading-tight truncate">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionContainer>
        </div>
      </div>

      {/* 3 Used-Part Subsystem Filter Cards */}
      <section className="bg-surface border-b border-outline-variant py-gutter-xl">
        <SectionContainer className="flex flex-col gap-gutter-md">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-sm">
            <div>
              <span className="font-label text-label-sm text-primary uppercase tracking-wider">
                Pulled, Cleaned &amp; Bench-Checked
              </span>
              <h2 className="font-headline text-headline-md text-on-surface mt-0.5">
                Browse Tested Used Parts by System
              </h2>
            </div>
            {totalSavingsCents > 0 && (
              <span className="inline-flex items-center gap-gutter-xs self-start md:self-auto px-gutter-md py-1.5 bg-primary-container text-on-primary-container rounded font-mono text-mono-sm">
                <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {formatMoney(totalSavingsCents)} saved vs. new OEM retail
                </span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            {USED_PART_CARDS.map((card) => {
              const Icon = card.icon;
              const isSelected = group === card.id;
              const count = groupCounts[card.id];
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    setGroup(isSelected ? "all" : card.id);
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
                        "px-2.5 py-0.5 rounded-sm font-mono text-mono-sm tabular-nums",
                        isSelected
                          ? "bg-accent text-on-accent font-semibold"
                          : "bg-surface border border-outline-variant text-on-surface-variant"
                      )}
                    >
                      {count} {count === 1 ? "part" : "parts"}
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

      {/* Toolbar & Product Listing */}
      <section ref={catalogRef} className="py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-gutter-xl">
          <div className="bg-surface border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
              <div className="flex flex-wrap items-center gap-gutter-xs">
                {(
                  [
                    { id: "all", label: "All Used Parts" },
                    { id: "Engine & Tune-Up", label: "Engines & PTOs" },
                    { id: "Drivetrain & Tires", label: "Transaxles & Wheels" },
                    { id: "Deck & Blades", label: "Decks & Spindles" },
                  ] as const
                ).map((t) => {
                  const isActive = group === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setGroup(t.id)}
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
                          "font-mono text-xs px-1.5 py-0.5 rounded-sm tabular-nums",
                          isActive
                            ? "bg-secondary text-accent"
                            : "bg-surface text-on-surface-variant"
                        )}
                      >
                        {groupCounts[t.id]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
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
                  <span className="sr-only">Sort used parts</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortMode)}
                    className="pl-3 pr-9 py-2 bg-surface-container-low border border-outline-variant rounded font-label text-label-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    <option value="savings">Sort: Biggest Savings</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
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

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
              <p className="font-body text-body-sm text-on-surface-variant">
                Showing{" "}
                <strong className="text-on-surface">{filtered.length}</strong>{" "}
                of {products.length} shop-tested used OEM parts ready to ship
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex items-center gap-1 px-2 py-1 text-primary hover:underline font-label text-label-sm"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="bg-surface border border-outline-variant rounded-md p-section-sm text-center flex flex-col items-center gap-gutter-md">
              <h3 className="font-headline text-headline-sm text-on-surface">
                No Listed Used Parts Match That Search
              </h3>
              <p className="font-body text-body-md text-on-surface-variant max-w-md">
                Hundreds of unlisted parts sit on donor machines in our outdoor
                salvage yard. Request a custom pull and our yard techs will
                check availability the same day.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex items-center gap-1.5 px-gutter-lg py-2.5 bg-surface-container-low border border-outline-variant text-on-surface rounded font-label text-label-md hover:border-primary"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                  <span>Show All Used Parts</span>
                </button>
                <Link
                  href="/junkyard#pull-request"
                  className="inline-flex items-center gap-1.5 px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                >
                  <span>Request Junkyard Pull</span>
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
                  <div key={item.id} data-used-part-card className="h-full">
                    <ProductCard product={item} showShortDescription />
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
                itemLabel="used parts"
                scrollTargetRef={catalogRef}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-lg">
              <div ref={gridRef} className="flex flex-col gap-gutter-md">
                {paginatedItems.map((item) => (
                  <div key={item.id} data-used-part-card>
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
                itemLabel="used parts"
                scrollTargetRef={catalogRef}
              />
            </div>
          )}

          {/* Custom Yard Pull Callout */}
          <div className="bg-primary text-on-primary border border-secondary rounded-md p-gutter-lg lg:p-gutter-xl flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-lg">
            <div className="max-w-2xl flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-accent uppercase tracking-wider">
                Can&apos;t Find Your Used Part Online?
              </span>
              <h2 className="font-headline text-headline-md text-surface">
                We Pull Parts Direct From Our Mower Junkyard
              </h2>
              <p className="font-body text-body-md text-on-charcoal">
                Tell us your mower brand, model number, and the housing, deck,
                linkage, or transaxle you need. Our salvage techs pull, inspect,
                and quote it within 1 business day.
              </p>
            </div>
            <Link
              href="/junkyard#pull-request"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 bg-accent text-on-accent font-label text-label-lg rounded hover:bg-accent-container transition-colors shrink-0 self-start lg:self-auto"
            >
              <span>Browse Mower Junkyard</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
