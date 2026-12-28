"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Cog,
  Info,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Truck,
  X,
} from "lucide-react";
import type {
  StorefrontBrand,
  StorefrontProduct,
} from "@/lib/data/dev-storefront";
import { cn } from "@/lib/utils";
import {
  ENGINE_BRAND_DISPLAY,
  getEngineDisplayName,
  getEngineFamiliesLabel,
} from "@/lib/data/engine-brands";
import { SectionContainer } from "@/components/ui";
import { ProductCard } from "./product-card";

interface EnginesDirectoryClientProps {
  brands: StorefrontBrand[];
  products: StorefrontProduct[];
}

const ENGINE_HERO_SLIDES = [
  {
    src: "/images/banners/parts-hero-vtwin-engine.jpg",
    alt: "Brand-new commercial V-Twin lawn mower crate replacement engine",
    tag: "Commercial & Residential Crate Engines",
  },
  {
    src: "/images/banners/hero-workshop-parts.jpg",
    alt: "Small-engine workshop bench with genuine OEM filters, carburetors, and tune-up kits",
    tag: "Genuine OEM Engine Parts & Tune-Up Kits",
  },
  {
    src: "/images/banners/parts-hero-hydro-service.jpg",
    alt: "Commercial turf engine service components and maintenance filters",
    tag: "Gasoline & Compact Diesel Support",
  },
];

const ENGINE_PROOF_METRICS = [
  {
    icon: Cog,
    value: "14 Engine Brands",
    detail: "Gas, diesel & legacy OEM coverage",
  },
  {
    icon: CheckCircle2,
    value: "Direct to Products",
    detail: "Pick an engine brand & shop right away",
  },
  {
    icon: ShieldCheck,
    value: "Spec-Verified Fit",
    detail: "Crankshaft & spec code support",
  },
  {
    icon: Truck,
    value: "LTL & Same-Day Parcel",
    detail: "Crated engines & fast parts dispatch",
  },
];

export function EnginesDirectoryClient({
  brands,
  products,
}: EnginesDirectoryClientProps) {
  const [query, setQuery] = React.useState("");
  const [onlyWithStock, setOnlyWithStock] = React.useState(false);
  const [activeSlide, setActiveSlide] = React.useState(0);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % ENGINE_HERO_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, []);

  const currentSlide = ENGINE_HERO_SLIDES[activeSlide] ?? ENGINE_HERO_SLIDES[0]!;

  const countByBrand = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      map.set(p.brandSlug, (map.get(p.brandSlug) ?? 0) + 1);
    }
    return map;
  }, [products]);

  const brandsWithStockCount = React.useMemo(
    () => brands.filter((b) => (countByBrand.get(b.slug) ?? 0) > 0).length,
    [brands, countByBrand]
  );

  const filteredBrands = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return brands.filter((b) => {
      if (onlyWithStock && (countByBrand.get(b.slug) ?? 0) === 0) return false;
      if (!q) return true;
      const meta = ENGINE_BRAND_DISPLAY[b.slug];
      return (
        b.name.toLowerCase().includes(q) ||
        (meta?.shortName.toLowerCase().includes(q) ?? false) ||
        (meta?.families.toLowerCase().includes(q) ?? false) ||
        b.tagline.toLowerCase().includes(q)
      );
    });
  }, [brands, query, onlyWithStock, countByBrand]);

  return (
    <>
      {/* Full-Bleed Editorial Hero (Matches DepartmentHero Visibility & Scale) */}
      <div className="border-b border-secondary bg-charcoal">
        <section
          aria-label="Lawn Mower Engines"
          className="relative bg-charcoal text-on-charcoal overflow-hidden min-h-[380px] lg:min-h-[430px] flex items-center py-section-sm"
        >
          {ENGINE_HERO_SLIDES.map((slide, index) => {
            const isActive = index === activeSlide;
            return (
              <div
                key={slide.src}
                aria-hidden={!isActive}
                className={cn(
                  "absolute inset-0 transition-opacity duration-700 ease-out overflow-hidden",
                  isActive ? "opacity-100" : "opacity-0 pointer-events-none"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={isActive ? `${slide.src}-${activeSlide}` : slide.src}
                  src={slide.src}
                  alt={slide.alt}
                  className={cn(
                    "w-full h-full object-cover object-center",
                    isActive && "animate-hero-ken-burns"
                  )}
                />
              </div>
            );
          })}

          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0B1710]/94 via-[#0F2418]/78 to-[#0F2418]/20"
          />

          <div className="relative z-10 w-full">
            <SectionContainer>
              <div className="max-w-2xl flex flex-col gap-gutter-md">
                <nav
                  aria-label="Breadcrumb"
                  className="flex items-center gap-gutter-xs font-body text-body-sm text-accent"
                >
                  <Link href="/" className="hover:underline">
                    Home
                  </Link>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="text-surface font-medium">Engines</span>
                </nav>

                <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-sm py-1 bg-primary/95 text-on-primary rounded-sm border border-secondary">
                  <span className="w-2 h-2 bg-accent rounded-full" />
                  <span className="font-label text-label-sm uppercase tracking-wider">
                    {currentSlide.tag}
                  </span>
                </div>

                <div className="flex flex-col gap-gutter-sm">
                  <h1 className="font-display text-display-md-mobile md:text-display-lg text-surface text-balance">
                    Lawn Mower Engines &amp; Engine Parts by Brand
                  </h1>
                  <p className="font-body text-body-lg text-on-charcoal/95 max-w-xl text-pretty">
                    Select an engine brand below to view crate replacement
                    engines, carburetors, starters, tune-up kits, and genuine
                    OEM parts directly — no extra steps.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                  <a
                    href="#choose-engine-brand"
                    className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 bg-accent text-on-accent font-label text-label-lg rounded hover:bg-accent-container transition-colors"
                  >
                    <span>Select an Engine Brand</span>
                    <ArrowDown className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <Link
                    href="/shop"
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 bg-primary/90 text-surface border border-secondary font-label text-label-md rounded hover:bg-secondary transition-colors"
                  >
                    <SlidersHorizontal
                      className="w-4 h-4 text-accent"
                      aria-hidden="true"
                    />
                    <span>Shop All Equipment &amp; Parts</span>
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
              {ENGINE_PROOF_METRICS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.value}
                    className="flex items-center gap-gutter-sm"
                  >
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

      {/* Engine Brands Directory Grid */}
      <section
        id="choose-engine-brand"
        className="bg-surface border-b border-outline-variant py-gutter-xl lg:py-section-sm"
      >
        <SectionContainer className="flex flex-col gap-gutter-lg">
          {/* Header + Search / Availability Controls */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
            <div className="max-w-2xl">
              <span className="font-label text-label-sm text-primary uppercase tracking-wider">
                Direct Brand-to-Product Browsing
              </span>
              <h2 className="font-headline text-headline-lg text-on-surface mt-0.5">
                Select an Engine Brand ({brands.length})
              </h2>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                Click any engine manufacturer to view all available engines and
                replacement parts for that brand.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              <label className="relative flex items-center flex-1 sm:flex-none sm:w-64">
                <span className="sr-only">Filter engine brands</span>
                <Search
                  className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Find an engine brand (Kawasaki, Kohler...)"
                  className="w-full pl-9 pr-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>

              {brandsWithStockCount > 0 && (
                <div
                  className="inline-flex items-center bg-surface-container-low border border-outline-variant rounded p-0.5"
                  role="group"
                  aria-label="Filter engine brands by availability"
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
                    All ({brands.length})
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
                    In Stock ({brandsWithStockCount})
                  </button>
                </div>
              )}
            </div>
          </div>

          {filteredBrands.length === 0 ? (
            <div className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
              <p className="font-headline text-headline-sm text-on-surface">
                No engine brands match &ldquo;{query.trim()}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setOnlyWithStock(false);
                }}
                className="inline-flex items-center gap-1.5 px-gutter-md py-2 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Show All {brands.length} Engine Brands</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-gutter-md">
              {filteredBrands.map((brand) => {
                const count = countByBrand.get(brand.slug) ?? 0;
                const hasStock = count > 0;
                const displayName = getEngineDisplayName(brand);
                const families = getEngineFamiliesLabel(brand);
                const tier = ENGINE_BRAND_DISPLAY[brand.slug]?.tier;

                return (
                  <Link
                    key={brand.slug}
                    href={`/engines/${brand.slug}`}
                    className={cn(
                      "group rounded-md border p-gutter-md flex flex-col gap-gutter-sm transition-all duration-state-change hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(19,24,21,0.08)]",
                      hasStock
                        ? "bg-surface border-primary/35 hover:border-primary"
                        : "bg-surface-container-low/70 border-outline-variant/80 hover:bg-surface hover:border-primary"
                    )}
                  >
                    <div className="flex items-start justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm min-w-0">
                        <div
                          className={cn(
                            "w-11 h-11 rounded flex items-center justify-center font-headline text-title-md shrink-0 transition-colors",
                            hasStock
                              ? "bg-primary-container text-primary group-hover:bg-primary group-hover:text-accent"
                              : "bg-surface border border-outline-variant text-on-surface-variant group-hover:bg-primary-container group-hover:text-primary"
                          )}
                        >
                          {brand.letter}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-title text-title-md text-on-surface group-hover:text-primary truncate">
                            {displayName}
                          </h3>
                          <p className="font-body text-xs text-on-surface-variant line-clamp-1">
                            {families}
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
                        <span className="inline-flex items-center gap-1 font-label text-xs text-primary">
                          <CheckCircle2
                            className="w-3.5 h-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="tabular-nums">
                            {count} {count === 1 ? "Product" : "Products"} In
                            Stock
                          </span>
                        </span>
                      ) : (
                        <span className="font-body text-xs text-on-surface-variant">
                          {tier ?? "Engine Brand"}
                        </span>
                      )}
                      <span className="font-label text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                        View Products →
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Fitment Verification Note */}
          <div className="flex items-start gap-2.5 rounded-md border border-outline-variant bg-surface-container-low p-gutter-md font-body text-body-sm text-on-surface-variant">
            <Info
              className="w-4 h-4 text-primary shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p>
              <strong className="text-on-surface">
                Verify engine compatibility before ordering:
              </strong>{" "}
              Engine fitment depends on your exact mower model, crankshaft
              diameter/length, mounting pattern, and spec code. Need help
              matching a replacement engine?{" "}
              <Link
                href="/contact"
                className="font-medium text-primary underline hover:text-secondary"
              >
                Ask our small-engine specialists
              </Link>
              .
            </p>
          </div>
        </SectionContainer>
      </section>

      {/* Featured In-Stock Engine Products Preview */}
      {products.length > 0 && (
        <section className="py-gutter-xl lg:py-section-sm bg-surface-container-low">
          <SectionContainer className="flex flex-col gap-gutter-lg">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-sm">
              <div>
                <span className="font-label text-label-sm text-primary uppercase tracking-wider">
                  Ready to Ship Today
                </span>
                <h2 className="font-headline text-headline-md text-on-surface mt-0.5">
                  Featured Crate Engines &amp; Engine Parts ({products.length})
                </h2>
              </div>
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 px-gutter-md py-2 bg-surface border border-outline-variant rounded font-label text-label-md text-on-surface hover:border-primary hover:text-primary transition-colors self-start sm:self-auto"
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>Browse All in Shop</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
              {products.slice(0, 6).map((item) => (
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
