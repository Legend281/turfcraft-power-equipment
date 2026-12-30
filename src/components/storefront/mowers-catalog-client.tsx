"use client";

import * as React from "react";
import Link from "next/link";
import { Ruler, Wrench } from "lucide-react";
import {
  getEffectivePriceCents,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import { cn } from "@/lib/utils";
import { PaginationBar, SectionContainer, usePagination } from "@/components/ui";
import { ProductCard } from "./product-card";

const MOWER_TABS = [
  { id: "all", label: "All New Mowers" },
  { id: "zero-turn", label: "Zero-Turn" },
  { id: "riding", label: "Riding Tractors" },
  { id: "walk-behind", label: "Walk-Behind" },
] as const;

type MowerTabId = (typeof MOWER_TABS)[number]["id"];
type DeckFilter = "all" | "compact" | "mid" | "commercial";
type SortKey = "featured" | "price-asc" | "price-desc";

function parseDeckInches(product: StorefrontProduct): number {
  const raw =
    product.specifications["Cutting Width"] ??
    product.specifications["Deck"] ??
    product.name;
  const match = raw.match(/(\d{2})/);
  return match ? Number(match[1]) : 0;
}

const ACREAGE_GUIDE = [
  {
    acreage: "Under 1 Acre",
    deck: '30" – 42" Deck',
    recommendation:
      'Walk-Behind Dual-Force or 42" Residential Zero-Turn (e.g., Toro TimeMaster, JD Z335E)',
    drive: "Personal Pace or EZT Hydrostatic",
  },
  {
    acreage: "1 – 3 Acres",
    deck: '46" – 54" Deck',
    recommendation:
      "Estate Zero-Turn or Heavy-Duty Riding Tractor (e.g., Cub Cadet ZT1-54, XT1 LT46)",
    drive: "Hydro-Gear ZT-2800 Serviceable",
  },
  {
    acreage: "3 – 10+ Acres / Commercial",
    deck: '52" – 61" Fabricated Deck',
    recommendation:
      'Commercial Zero-Turn Fleet (e.g., Exmark Lazer Z 60", Husqvarna MZ61, Ferris ISX800)',
    drive: "Hydro-Gear ZT-3100 / ZT-3400 Commercial",
  },
];

export function MowersCatalogClient({
  products = [],
}: {
  products?: StorefrontProduct[];
} = {}) {
  const allMowers = React.useMemo(
    () =>
      products.filter(
        (p) => p.categoryHint === "mower" && p.condition === "new"
      ),
    [products]
  );

  const [tab, setTab] = React.useState<MowerTabId>("all");
  const [deckFilter, setDeckFilter] = React.useState<DeckFilter>("all");
  const [brandSlug, setBrandSlug] = React.useState("all");
  const [sortBy, setSortBy] = React.useState<SortKey>("featured");
  const catalogRef = React.useRef<HTMLElement>(null);
  const gridRef = React.useRef<HTMLDivElement | null>(null);

  const mowerBrands = React.useMemo(
    () =>
      Array.from(
        new Map(allMowers.map((m) => [m.brandSlug, m.brandName])).entries()
      ),
    [allMowers]
  );

  const tabCounts = React.useMemo(() => {
    const counts: Record<MowerTabId, number> = {
      all: allMowers.length,
      "zero-turn": 0,
      riding: 0,
      "walk-behind": 0,
    };
    for (const m of allMowers) {
      if (m.subcategorySlug === "zero-turn-mowers") {
        counts["zero-turn"] += 1;
      }
      if (m.subcategorySlug === "riding-mowers") {
        counts.riding += 1;
      }
      if (m.subcategorySlug === "walk-behind-mowers") {
        counts["walk-behind"] += 1;
      }
    }
    return counts;
  }, [allMowers]);

  const filteredMowers = React.useMemo(() => {
    const list = allMowers.filter((m) => {
      if (tab === "zero-turn" && m.subcategorySlug !== "zero-turn-mowers") {
        return false;
      }
      if (tab === "riding" && m.subcategorySlug !== "riding-mowers") {
        return false;
      }
      if (tab === "walk-behind" && m.subcategorySlug !== "walk-behind-mowers") {
        return false;
      }
      if (brandSlug !== "all" && m.brandSlug !== brandSlug) return false;

      const deck = parseDeckInches(m);
      if (deckFilter === "compact" && (deck < 28 || deck > 46)) return false;
      if (deckFilter === "mid" && (deck < 48 || deck > 56)) return false;
      if (deckFilter === "commercial" && deck < 58) return false;
      return true;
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
  }, [allMowers, tab, deckFilter, brandSlug, sortBy]);

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
    resetPage,
  } = usePagination(filteredMowers, 24);

  React.useEffect(() => {
    resetPage();
  }, [tab, deckFilter, brandSlug, sortBy, resetPage]);

  // Snappy browser-only GSAP card ripple on filter/tab change
  const signature = `${page}|${paginatedItems.map((m) => m.id).join(",")}`;
  React.useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    let cancelled = false;
    let revert: (() => void) | null = null;

    async function runRipple() {
      const { default: gsap } = await import("gsap");
      if (cancelled || !gridRef.current) return;
      const ctx = gsap.context(() => {
        const cards = gsap.utils.toArray<HTMLElement>(
          '[data-mower-gsap="card"]'
        );
        if (cards.length === 0) return;
        gsap.fromTo(
          cards,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.38,
            stagger: 0.05,
            ease: "power2.out",
            clearProps: "transform,opacity",
          }
        );
      }, gridRef);
      revert = () => ctx.revert();
    }

    void runRipple();
    return () => {
      cancelled = true;
      revert?.();
    };
  }, [signature]);

  return (
    <>
      {/* Interactive Mower Filter Bar */}
      <div className="bg-surface border-b border-outline-variant">
        <SectionContainer className="py-gutter-md flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-xs">
            {MOWER_TABS.map((t) => {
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
                      "font-mono text-xs px-1.5 py-0.5 rounded-sm tabular-nums",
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
            <select
              aria-label="Filter by deck width"
              value={deckFilter}
              onChange={(e) => setDeckFilter(e.target.value as DeckFilter)}
              className="pl-3 pr-9 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="all">Deck Size: All</option>
              <option value="compact">30&quot; – 46&quot; (Estate / Trim)</option>
              <option value="mid">48&quot; – 54&quot; (Large Lot)</option>
              <option value="commercial">60&quot;+ (Commercial)</option>
            </select>

            <select
              aria-label="Filter by manufacturer"
              value={brandSlug}
              onChange={(e) => setBrandSlug(e.target.value)}
              className="pl-3 pr-9 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="all">All Brands</option>
              {mowerBrands.map(([slug, name]) => (
                <option key={slug} value={slug}>
                  {name}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort mowers"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="pl-3 pr-9 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>

            <Link
              href="/categories/mower-engine-parts"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-primary-container text-on-primary-container rounded font-label text-label-sm hover:bg-primary hover:text-on-primary transition-colors"
            >
              <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Need Parts?</span>
            </Link>
          </div>
        </SectionContainer>
      </div>

      {/* Complete Machines Grid + Deck Size Guide */}
      <section ref={catalogRef} className="py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-section-sm">
          <div ref={gridRef}>
            {filteredMowers.length === 0 ? (
              <div className="bg-surface border border-outline-variant rounded p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
                <p className="font-headline text-headline-sm text-on-surface">
                  No mower machines match those filters
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setTab("all");
                    setDeckFilter("all");
                    setBrandSlug("all");
                  }}
                  className="px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                >
                  Show All Complete Mowers
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
                  {paginatedItems.map((mower) => (
                    <div
                      key={mower.id}
                      data-mower-gsap="card"
                      className="h-full"
                    >
                      <ProductCard product={mower} showShortDescription />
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
                  itemLabel="mowers"
                  scrollTargetRef={catalogRef}
                />
              </div>
            )}
          </div>

          {/* Deck Size & Acreage Quick Guide */}
          <div
            id="sizing-guide"
            className="bg-surface border border-outline-variant rounded-md overflow-hidden"
          >
            <div className="px-gutter-lg py-gutter-md border-b border-outline-variant bg-surface-container-low flex flex-wrap items-center justify-between gap-gutter-sm">
              <div>
                <span className="font-label text-label-sm text-primary uppercase">
                  Dealer Buying Reference
                </span>
                <h2 className="font-headline text-headline-md text-on-surface mt-0.5">
                  Deck Size &amp; Acreage Quick Guide
                </h2>
              </div>
              <Ruler className="w-5 h-5 text-primary" aria-hidden="true" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant font-label text-label-sm text-on-surface-variant uppercase bg-surface-container-low">
                    <th className="py-3 px-gutter-lg">Property / Crew Size</th>
                    <th className="py-3 px-gutter-lg">Recommended Deck</th>
                    <th className="py-3 px-gutter-lg">Equipment Class</th>
                    <th className="py-3 px-gutter-lg">Drivetrain Spec</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant font-body text-body-md">
                  {ACREAGE_GUIDE.map((row) => (
                    <tr key={row.acreage}>
                      <td className="py-3.5 px-gutter-lg font-title text-title-sm text-on-surface">
                        {row.acreage}
                      </td>
                      <td className="py-3.5 px-gutter-lg font-mono text-mono-sm text-primary">
                        {row.deck}
                      </td>
                      <td className="py-3.5 px-gutter-lg text-on-surface-variant">
                        {row.recommendation}
                      </td>
                      <td className="py-3.5 px-gutter-lg font-mono text-mono-sm text-on-surface-variant">
                        {row.drive}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
