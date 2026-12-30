"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  LayoutGrid,
  List,
  Phone,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import type {
  StorefrontBrand,
  StorefrontProduct,
} from "@/lib/data/dev-storefront";
import { getEffectivePriceCents } from "@/lib/data/dev-storefront";
import { cn, normalizePartNumber } from "@/lib/utils";
import { PaginationBar, SectionContainer, usePagination } from "@/components/ui";
import { ProductCard } from "./product-card";
import { ProductListRow } from "./product-list-row";

const ACCESSORY_SLUGS = new Set([
  "accessories",
  "attachments",
  "batteries",
  "tires-wheels",
]);

function isAccessoryProduct(p: StorefrontProduct): boolean {
  return (
    ACCESSORY_SLUGS.has(p.categorySlug) ||
    (p.subcategorySlug ? ACCESSORY_SLUGS.has(p.subcategorySlug) : false)
  );
}

type DeptTab = "all" | "mowers" | "parts" | "accessories";
type SortMode = "featured" | "price-asc" | "price-desc" | "rating";

interface BrandLandingClientProps {
  brand: StorefrontBrand;
  products: StorefrontProduct[];
  relatedBrands: StorefrontBrand[];
}

export function BrandLandingClient({
  brand,
  products,
  relatedBrands,
}: BrandLandingClientProps) {
  const [dept, setDept] = React.useState<DeptTab>("all");
  const [query, setQuery] = React.useState("");
  const [sortBy, setSortBy] = React.useState<SortMode>("featured");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");
  const catalogRef = React.useRef<HTMLElement>(null);
  const gridRef = React.useRef<HTMLDivElement>(null);

  const deptCounts = React.useMemo(() => {
    const counts: Record<DeptTab, number> = {
      all: products.length,
      mowers: 0,
      parts: 0,
      accessories: 0,
    };
    for (const p of products) {
      if (p.categoryHint === "mower") counts.mowers += 1;
      else if (isAccessoryProduct(p)) counts.accessories += 1;
      else counts.parts += 1;
    }
    return counts;
  }, [products]);

  const filtered = React.useMemo(() => {
    const qLow = query.trim().toLowerCase();
    const qNorm = normalizePartNumber(query);

    const list = products.filter((p) => {
      if (dept === "mowers" && p.categoryHint !== "mower") return false;
      if (
        dept === "parts" &&
        (p.categoryHint === "mower" || isAccessoryProduct(p))
      ) {
        return false;
      }
      if (dept === "accessories" && !isAccessoryProduct(p)) {
        return false;
      }
      if (!qLow) return true;
      return (
        p.name.toLowerCase().includes(qLow) ||
        p.categoryName.toLowerCase().includes(qLow) ||
        p.shortDescription.toLowerCase().includes(qLow) ||
        normalizePartNumber(p.mpn).includes(qNorm) ||
        normalizePartNumber(p.sku).includes(qNorm) ||
        p.crossReferenceMpns.some((x) => normalizePartNumber(x).includes(qNorm))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "price-asc") {
        return getEffectivePriceCents(a) - getEffectivePriceCents(b);
      }
      if (sortBy === "price-desc") {
        return getEffectivePriceCents(b) - getEffectivePriceCents(a);
      }
      if (sortBy === "rating") return b.rating - a.rating;
      return Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
    });
  }, [products, dept, query, sortBy]);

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
  }, [dept, query, sortBy, resetPage]);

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
      const cards = gridRef.current.querySelectorAll("[data-brand-card]");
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
  }, [dept, query, sortBy, viewMode, page]);

  const hasFilters = dept !== "all" || query.trim().length > 0;

  return (
    <>
      {/* Brand-Specific Architectural Dark-Emerald Header */}
      <section className="relative overflow-hidden bg-[#08120C] text-on-charcoal border-b border-secondary">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_25%,rgba(165,199,106,0.17),transparent_48%),linear-gradient(135deg,#07100B_0%,#112C1D_55%,#09150E_100%)]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-6 -bottom-10 select-none font-display text-[220px] font-extrabold leading-none text-white/[0.04] lg:text-[280px]"
        >
          {brand.letter}
        </span>
        <SectionContainer className="relative z-10 py-gutter-xl lg:py-section-sm flex flex-col gap-gutter-md">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-gutter-xs font-body text-body-sm text-accent"
          >
            <Link href="/" className="hover:underline">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <Link href="/brands" className="hover:underline">
              Brands
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-surface">{brand.name}</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg">
            <div className="flex items-start gap-gutter-md max-w-2xl">
              <div className="w-16 h-16 rounded-md bg-primary border border-secondary text-accent font-display text-headline-lg flex items-center justify-center shrink-0">
                {brand.letter}
              </div>
              <div className="flex flex-col gap-1">
                <div className="inline-flex items-center gap-1.5 font-label text-label-sm text-accent uppercase tracking-wider">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Authorized {brand.name} Equipment &amp; OEM Parts</span>
                </div>
                <h1 className="font-display text-display-md-mobile md:text-display-md text-surface">
                  {brand.name}
                </h1>
                <p className="font-body text-body-md text-on-charcoal/90">
                  {brand.tagline} — Shop genuine {brand.name} mowers, factory
                  replacement parts, and compatible maintenance kits stocked by
                  TurfCraft Power Equipment.
                </p>
              </div>
            </div>

            <Link
              href={`/contact?brand=${encodeURIComponent(brand.name)}`}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 bg-accent text-on-accent rounded font-label text-label-md hover:bg-accent-container transition-colors shrink-0 self-start md:self-auto"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span>Request {brand.name} Part</span>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-xs pt-gutter-xs">
            {brand.categories.map((cat) => (
              <span
                key={cat}
                className="px-2.5 py-1 bg-primary/70 border border-secondary rounded-sm font-label text-label-sm text-surface"
              >
                {cat}
              </span>
            ))}
          </div>
        </SectionContainer>
      </section>

      {/* Brand Catalog Workspace */}
      <section ref={catalogRef} className="py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-gutter-xl">
          {products.length > 0 && (
            <div className="bg-surface border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  {(
                    [
                      { id: "all", label: `All ${brand.name}` },
                      { id: "mowers", label: "Complete Mowers" },
                      { id: "parts", label: "Parts & Engines" },
                      { id: "accessories", label: "Accessories" },
                    ] as const
                  )
                    .filter((t) => t.id === "all" || deptCounts[t.id] > 0)
                    .map((t) => {
                      const active = dept === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setDept(t.id)}
                          className={cn(
                            "inline-flex items-center gap-1.5 px-gutter-md py-2 rounded font-label text-label-md transition-colors",
                            active
                              ? "bg-primary text-on-primary"
                              : "bg-surface-container-low text-on-surface border border-outline-variant hover:border-primary"
                          )}
                        >
                          <span>{t.label}</span>
                          <span
                            className={cn(
                              "font-mono text-xs px-1.5 py-0.5 rounded-sm tabular-nums",
                              active
                                ? "bg-secondary text-accent"
                                : "bg-surface text-on-surface-variant"
                            )}
                          >
                            {deptCounts[t.id]}
                          </span>
                        </button>
                      );
                    })}
                </div>

                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <label className="relative flex items-center flex-1 sm:flex-none sm:w-64">
                    <span className="sr-only">
                      Search {brand.name} products by MPN or keyword
                    </span>
                    <Search
                      className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={`Search ${brand.name} MPN or model...`}
                      className="w-full pl-9 pr-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <select
                    aria-label="Sort products"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortMode)}
                    className="pl-3 pr-9 py-2 bg-surface-container-low border border-outline-variant rounded font-label text-label-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    <option value="featured">Sort: Featured</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="rating">Highest Rated</option>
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

              {hasFilters && (
                <div className="flex flex-wrap items-center gap-gutter-xs pt-gutter-sm border-t border-outline-variant">
                  {dept !== "all" && (
                    <button
                      type="button"
                      onClick={() => setDept("all")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-container text-on-primary-container rounded-sm font-label text-label-sm capitalize"
                    >
                      <span>{dept}</span>
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                  {query.trim() && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-container text-on-primary-container rounded-sm font-body text-xs"
                    >
                      <span>&ldquo;{query.trim()}&rdquo;</span>
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setDept("all");
                      setQuery("");
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 text-primary hover:underline font-label text-label-sm"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Clear All</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="bg-surface border border-outline-variant rounded-md p-section-sm text-center flex flex-col items-center gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-on-surface">
                {products.length === 0
                  ? `${brand.name} Special-Order & Counter Inventory`
                  : `No ${brand.name} Items Matched Your Search`}
              </h2>
              <p className="font-body text-body-md text-on-surface-variant max-w-lg">
                {products.length === 0
                  ? `We supply genuine ${brand.name} parts and equipment via our dealership parts counter. Send us your model number or OEM part number and our team will quote availability same day.`
                  : "Try clearing your filter or contact our counter with your exact model and part number."}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                <Link
                  href={`/contact?brand=${encodeURIComponent(brand.name)}`}
                  className="inline-flex items-center gap-1.5 px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                >
                  <span>Request {brand.name} Parts</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                {products.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setDept("all");
                      setQuery("");
                    }}
                    className="px-gutter-lg py-2.5 bg-surface-container-low border border-outline-variant text-on-surface rounded font-label text-label-md hover:border-primary"
                  >
                    Reset Filters
                  </button>
                ) : (
                  <Link
                    href="/shop"
                    className="px-gutter-lg py-2.5 bg-surface-container-low border border-outline-variant text-on-surface rounded font-label text-label-md hover:border-primary"
                  >
                    Browse Full Catalog
                  </Link>
                )}
              </div>
            </div>
          ) : viewMode === "grid" ? (
            <div className="flex flex-col gap-gutter-lg">
              <div
                ref={gridRef}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch"
              >
                {paginatedItems.map((product) => (
                  <div key={product.id} data-brand-card className="h-full">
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
                itemLabel="products"
                scrollTargetRef={catalogRef}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-lg">
              <div ref={gridRef} className="flex flex-col gap-gutter-md">
                {paginatedItems.map((product) => (
                  <div key={product.id} data-brand-card>
                    <ProductListRow product={product} />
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
                itemLabel="products"
                scrollTargetRef={catalogRef}
              />
            </div>
          )}

          {/* Other Authorized Brands Strip */}
          <div className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-title-lg text-on-surface">
                Browse Other Authorized Brands
              </h2>
              <Link
                href="/brands"
                className="font-label text-label-sm text-primary hover:underline"
              >
                View All 45 Brands →
              </Link>
            </div>
            <div className="flex flex-wrap gap-gutter-xs">
              {relatedBrands.map((b) => (
                <Link
                  key={b.slug}
                  href={`/brands/${b.slug}`}
                  className="px-gutter-md py-1.5 bg-surface-container-low border border-outline-variant rounded font-title text-title-sm text-on-surface hover:border-primary hover:text-primary transition-colors"
                >
                  {b.name}
                </Link>
              ))}
            </div>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
