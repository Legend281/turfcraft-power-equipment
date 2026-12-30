"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  LayoutGrid,
  List,
  Phone,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import type {
  StorefrontCategory,
  StorefrontProduct,
} from "@/lib/data/dev-storefront";
import { getEffectivePriceCents } from "@/lib/data/dev-storefront";
import { cn, normalizePartNumber } from "@/lib/utils";
import { PaginationBar, SectionContainer, usePagination } from "@/components/ui";
import { ProductCard } from "./product-card";
import { ProductListRow } from "./product-list-row";

type SortMode = "featured" | "price-asc" | "price-desc" | "rating";

interface CategoryLandingClientProps {
  category: StorefrontCategory;
  siblingCategories: StorefrontCategory[];
  products: StorefrontProduct[];
}

export function CategoryLandingClient({
  category,
  siblingCategories,
  products,
}: CategoryLandingClientProps) {
  const [query, setQuery] = React.useState("");
  const [selectedBrand, setSelectedBrand] = React.useState("all");
  const [condition, setCondition] = React.useState("all");
  const [sortBy, setSortBy] = React.useState<SortMode>("featured");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");
  const gridRef = React.useRef<HTMLDivElement>(null);

  const brands = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      map.set(p.brandSlug, p.brandName);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [products]);

  const filtered = React.useMemo(() => {
    const qLow = query.trim().toLowerCase();
    const qNorm = normalizePartNumber(query);

    const list = products.filter((p) => {
      if (selectedBrand !== "all" && p.brandSlug !== selectedBrand) {
        return false;
      }
      if (condition !== "all" && p.condition !== condition) return false;
      if (!qLow) return true;
      return (
        p.name.toLowerCase().includes(qLow) ||
        p.brandName.toLowerCase().includes(qLow) ||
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
  }, [products, selectedBrand, condition, query, sortBy]);

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    paginatedItems,
  } = usePagination(filtered, 24);

  // Snappy browser-only GSAP card reveal ripple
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
      const cards = gridRef.current.querySelectorAll("[data-cat-card]");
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
  }, [selectedBrand, condition, query, sortBy, viewMode, page]);

  const hasActiveFilters =
    selectedBrand !== "all" || condition !== "all" || query.trim().length > 0;

  function resetFilters() {
    setSelectedBrand("all");
    setCondition("all");
    setQuery("");
  }

  return (
    <>
      {/* Dealership Category Header */}
      <section className="relative overflow-hidden bg-charcoal text-on-charcoal border-b border-secondary">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={category.bannerImage}
          alt={category.name}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1710]/95 via-[#0F2418]/82 to-[#0F2418]/35"
        />
        <SectionContainer className="relative z-10 py-gutter-xl lg:py-section-sm flex flex-col gap-gutter-md">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-gutter-xs font-body text-body-sm text-accent"
          >
            <Link href="/" className="hover:underline">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <Link href={category.parentHref} className="hover:underline">
              {category.parentLabel}
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-surface">{category.name}</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
            <div className="max-w-2xl flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-accent uppercase tracking-wider">
                {category.tagline}
              </span>
              <h1 className="font-display text-display-md-mobile md:text-display-md text-surface">
                {category.name}
              </h1>
              <p className="font-body text-body-md text-on-charcoal/90 mt-1">
                {category.description}
              </p>
            </div>

            <Link
              href="/contact"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 bg-accent text-on-accent rounded font-label text-label-md hover:bg-accent-container transition-colors shrink-0 self-start md:self-auto"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span>Ask Parts Counter</span>
            </Link>
          </div>
        </SectionContainer>

        {/* Sibling Subcategory Switcher Strip */}
        <div className="relative z-10 bg-charcoal/80 backdrop-blur-xs border-t border-secondary">
          <SectionContainer className="py-2 flex items-center gap-gutter-xs overflow-x-auto">
            <Link
              href={category.parentHref}
              className="px-gutter-md py-1.5 rounded-sm font-label text-label-md text-on-charcoal hover:bg-secondary/80 hover:text-surface whitespace-nowrap transition-colors"
            >
              All {category.parentLabel}
            </Link>
            {siblingCategories.map((sib) => {
              const isCurrent = sib.slug === category.slug;
              return (
                <Link
                  key={sib.slug}
                  href={`/categories/${sib.slug}`}
                  aria-current={isCurrent ? "page" : undefined}
                  className={cn(
                    "px-gutter-md py-1.5 rounded-sm font-label text-label-md whitespace-nowrap transition-colors",
                    isCurrent
                      ? "bg-accent text-on-accent"
                      : "text-on-charcoal hover:bg-secondary/80 hover:text-surface"
                  )}
                >
                  {sib.name}
                </Link>
              );
            })}
          </SectionContainer>
        </div>
      </section>

      {/* Toolbar & Product Grid */}
      <section className="py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-gutter-lg">
          <div className="bg-surface border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-sm">
              <label className="relative flex items-center flex-1">
                <span className="sr-only">
                  Search within {category.name} by MPN, brand, or keyword
                </span>
                <Search
                  className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search ${category.name} by brand, model, or OEM part #...`}
                  className="w-full pl-9 pr-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                {brands.length > 1 && (
                  <select
                    aria-label="Filter by brand"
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
                )}

                <select
                  aria-label="Filter by condition"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="pl-3 pr-9 py-2 bg-surface-container-low border border-outline-variant rounded font-label text-label-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                >
                  <option value="all">All Conditions</option>
                  <option value="new">New</option>
                  <option value="used">Certified Used</option>
                  <option value="refurbished">Refurbished</option>
                </select>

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

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
              <p className="font-body text-body-sm text-on-surface-variant">
                Showing{" "}
                <strong className="text-on-surface">{filtered.length}</strong>{" "}
                {filtered.length === 1 ? "item" : "items"} in{" "}
                <strong className="text-on-surface">{category.name}</strong>
              </p>

              {hasActiveFilters && (
                <div className="flex flex-wrap items-center gap-gutter-xs">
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
                  {condition !== "all" && (
                    <button
                      type="button"
                      onClick={() => setCondition("all")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-container text-on-primary-container rounded-sm font-label text-label-sm capitalize"
                    >
                      <span>{condition}</span>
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
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 px-2 py-1 text-primary hover:underline font-label text-label-sm"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Clear All</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="bg-surface border border-outline-variant rounded-md p-section-sm text-center flex flex-col items-center gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-on-surface">
                No {category.name} Match Those Filters
              </h2>
              <p className="font-body text-body-md text-on-surface-variant max-w-md">
                Try resetting your filters, or contact our parts desk with your
                mower model and serial number so we can source the exact part.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                >
                  Reset Filters
                </button>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-1.5 px-gutter-lg py-2.5 bg-surface-container-low border border-outline-variant text-on-surface rounded font-label text-label-md hover:border-primary"
                >
                  <span>Ask Our Parts Counter</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : viewMode === "grid" ? (
            <div
              ref={gridRef}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch"
            >
              {paginatedItems.map((product) => (
                <div key={product.id} data-cat-card className="h-full">
                  <ProductCard product={product} showShortDescription />
                </div>
              ))}
            </div>
          ) : (
            <div ref={gridRef} className="flex flex-col gap-gutter-md">
              {paginatedItems.map((product) => (
                <div key={product.id} data-cat-card>
                  <ProductListRow product={product} />
                </div>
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
            itemLabel="items"
            scrollTargetRef={gridRef}
          />

          {/* Direct Parts Counter Assistance Band */}
          <div className="bg-primary text-on-primary border border-secondary rounded-md p-gutter-lg lg:p-gutter-xl flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-lg mt-gutter-md">
            <div className="max-w-2xl flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-accent uppercase tracking-wider">
                Need a Hard-to-Find Part or Freight Quote?
              </span>
              <h2 className="font-headline text-headline-md text-surface">
                Don&apos;t See Your Exact {category.name} Item Listed?
              </h2>
              <p className="font-body text-body-md text-on-charcoal">
                Our small-engine counter stocks thousands of OEM SKUs
                and special-order factory parts across 26+ manufacturers. Send
                us your model or part number for fast verification.
              </p>
            </div>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 bg-accent text-on-accent font-label text-label-lg rounded hover:bg-accent-container transition-colors shrink-0 self-start lg:self-auto"
            >
              <span>Contact Parts Desk</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
