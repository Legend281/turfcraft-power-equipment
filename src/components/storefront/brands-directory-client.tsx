"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Search, Wrench } from "lucide-react";
import { DEV_BRANDS, type StorefrontBrand } from "@/lib/data/dev-storefront";
import { SectionContainer } from "@/components/ui";

export function BrandsDirectoryClient({
  brands = DEV_BRANDS,
}: {
  brands?: StorefrontBrand[];
}) {
  const [query, setQuery] = React.useState("");
  const [letter, setLetter] = React.useState("All");
  const [kindFilter, setKindFilter] = React.useState<"all" | "mower" | "engine">(
    "all"
  );
  const [spotlight, setSpotlight] = React.useState<StorefrontBrand>(
    brands[0] ?? DEV_BRANDS[0]!
  );

  const mowerCount = React.useMemo(
    () => brands.filter((b) => b.brandKind !== "engine").length,
    [brands]
  );
  const engineCount = React.useMemo(
    () => brands.filter((b) => b.brandKind === "engine").length,
    [brands]
  );

  const letters = React.useMemo(
    () => [
      "All",
      ...Array.from(
        new Set(brands.map((b) => b.letter).filter(Boolean))
      ).sort(),
    ],
    [brands]
  );

  const filteredBrands = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return brands.filter((b) => {
      if (kindFilter === "mower" && b.brandKind === "engine") return false;
      if (kindFilter === "engine" && b.brandKind !== "engine") return false;
      if (letter !== "All" && b.letter !== letter) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.tagline.toLowerCase().includes(q) ||
        b.categories.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [brands, query, letter, kindFilter]);

  return (
    <>
      <section className="relative overflow-hidden bg-[#08120C] text-on-charcoal border-b border-secondary">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/banners/brands-directory-hero.jpg"
          alt="Multi-brand commercial lawn mowers lined neatly inside the TurfCraft warehouse showroom"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070F0A]/86 via-[#0E2116]/54 to-[#08120C]/14"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_25%,rgba(165,199,106,0.14),transparent_48%)]"
        />
        <SectionContainer className="relative z-10 py-gutter-xl lg:py-section-sm flex flex-col gap-gutter-lg">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-gutter-xs font-body text-body-sm text-accent"
          >
            <Link href="/" className="hover:underline">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-surface">All Brands</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1 bg-primary/95 border border-secondary rounded-sm mb-2">
                <span className="w-2 h-2 bg-accent rounded-full" />
                <span className="font-label text-label-sm text-accent uppercase tracking-wider">
                  {brands.length} Supported Mower &amp; Engine Manufacturers
                </span>
              </div>
              <h1 className="font-display text-display-md-mobile md:text-display-md text-surface">
                Shop by Manufacturer
              </h1>
              <p className="font-body text-body-lg text-on-charcoal/90 mt-gutter-xs">
                Browse new mowers, certified used mowers, brand-new OEM parts,
                and tested used parts across all {brands.length} supported
                manufacturers.
              </p>
            </div>

            <label className="relative flex items-center w-full lg:w-80">
              <span className="sr-only">Search manufacturers</span>
              <Search
                className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search brands (e.g. Exmark, Kohler)..."
                className="w-full pl-9 pr-gutter-md py-2.5 bg-surface border border-outline-variant rounded font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-accent focus:ring-1 focus:ring-accent"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-secondary">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", `All (${brands.length})`],
                  ["mower", `Mower Brands (${mowerCount})`],
                  ["engine", `Engine Brands (${engineCount})`],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setKindFilter(k);
                    setLetter("All");
                  }}
                  className={`px-3 py-1 rounded-sm font-label text-label-sm transition-colors ${
                    kindFilter === k
                      ? "bg-accent text-on-accent font-semibold"
                      : "bg-primary/70 text-surface border border-secondary hover:border-accent"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {letters.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLetter(l)}
                  className={`px-2.5 py-1 rounded-sm font-label text-label-sm active:scale-[0.95] transition-[transform,background-color,color] ${
                    letter === l
                      ? "bg-accent text-on-accent font-semibold"
                      : "bg-primary/70 text-surface border border-secondary hover:border-accent"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </SectionContainer>
      </section>

      <section className="py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-section-sm">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-headline-md text-on-surface">
                All Manufacturers ({filteredBrands.length})
              </h2>
              <span className="font-body text-body-sm text-on-surface-variant">
                Select any brand card to jump straight to New Mowers, Used
                Mowers, or Parts
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 bg-surface border-t border-l border-outline-variant">
              {filteredBrands.map((brand) => {
                const isSelected = spotlight.slug === brand.slug;
                const isEngineOnly = brand.brandKind === "engine";
                return (
                  <div
                    key={brand.slug}
                    onClick={() => setSpotlight(brand)}
                    className={`p-gutter-lg border-r border-b border-outline-variant flex flex-col justify-between gap-gutter-md cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-surface-container"
                        : "hover:bg-surface-container-low"
                    }`}
                  >
                    <div className="flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <span className="font-headline text-title-lg text-on-surface">
                          {brand.name}
                        </span>
                        <span className="font-mono text-xs text-primary bg-primary-container px-2 py-0.5 rounded-sm uppercase">
                          {isEngineOnly ? "Engine" : "Mower"}
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {brand.tagline}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-gutter-xs border-t border-outline-variant">
                      {!isEngineOnly ? (
                        <Link
                          href={`/new-mowers/${brand.slug}`}
                          className="inline-flex items-center gap-1 font-label text-xs text-primary hover:underline"
                        >
                          <span>New Mowers</span>
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </Link>
                      ) : (
                        <Link
                          href={`/brands/${brand.slug}`}
                          className="inline-flex items-center gap-1 font-label text-xs text-primary hover:underline"
                        >
                          <span>Brand Hub</span>
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </Link>
                      )}
                      <Link
                        href={`/new-parts/${brand.slug}`}
                        className="font-label text-xs text-on-surface-variant hover:text-primary"
                      >
                        New Parts
                      </Link>
                      <Link
                        href={`/used-parts/${brand.slug}`}
                        className="font-label text-xs text-on-surface-variant hover:text-primary"
                      >
                        Used Parts
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-surface border border-outline-variant rounded-md p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md border-b border-outline-variant pb-gutter-md">
              <div>
                <span className="font-label text-label-sm text-primary uppercase">
                  Brand Quick-Jump Spotlight
                </span>
                <h2 className="font-headline text-headline-lg text-on-surface mt-0.5">
                  {spotlight.name}
                </h2>
                <p className="font-body text-body-md text-on-surface-variant mt-1">
                  {spotlight.tagline}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <Link
                  href={`/brands/${spotlight.slug}`}
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary active:scale-[0.97] transition-[transform,background-color]"
                >
                  <span>Visit {spotlight.name} Hub</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  href={`/new-parts/${spotlight.slug}`}
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 border border-primary text-primary rounded font-label text-label-md hover:bg-surface-container active:scale-[0.97] transition-[transform,background-color]"
                >
                  <Wrench className="w-4 h-4" aria-hidden="true" />
                  <span>{spotlight.name} New Parts</span>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
              {spotlight.brandKind !== "engine" && (
                <>
                  <Link
                    href={`/new-mowers/${spotlight.slug}`}
                    className="p-gutter-md bg-surface-container-low border border-outline-variant rounded hover:border-primary flex items-center justify-between transition-colors"
                  >
                    <div>
                      <h3 className="font-title text-title-sm text-on-surface">
                        {spotlight.name} New Mowers
                      </h3>
                      <span className="font-body text-xs text-on-surface-variant">
                        Factory-new models
                      </span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-primary shrink-0" />
                  </Link>
                  <Link
                    href={`/used-mowers/${spotlight.slug}`}
                    className="p-gutter-md bg-surface-container-low border border-outline-variant rounded hover:border-primary flex items-center justify-between transition-colors"
                  >
                    <div>
                      <h3 className="font-title text-title-sm text-on-surface">
                        {spotlight.name} Used Mowers
                      </h3>
                      <span className="font-body text-xs text-on-surface-variant">
                        42-point shop certified
                      </span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-primary shrink-0" />
                  </Link>
                </>
              )}
              <Link
                href={`/new-parts/${spotlight.slug}`}
                className="p-gutter-md bg-surface-container-low border border-outline-variant rounded hover:border-primary flex items-center justify-between transition-colors"
              >
                <div>
                  <h3 className="font-title text-title-sm text-on-surface">
                    {spotlight.name} New Parts
                  </h3>
                  <span className="font-body text-xs text-on-surface-variant">
                    Genuine OEM parts &amp; kits
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 text-primary shrink-0" />
              </Link>
              <Link
                href={`/used-parts/${spotlight.slug}`}
                className="p-gutter-md bg-surface-container-low border border-outline-variant rounded hover:border-primary flex items-center justify-between transition-colors"
              >
                <div>
                  <h3 className="font-title text-title-sm text-on-surface">
                    {spotlight.name} Used Parts
                  </h3>
                  <span className="font-body text-xs text-on-surface-variant">
                    Tested OEM pulls (save 40%–65%)
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 text-primary shrink-0" />
              </Link>
            </div>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
