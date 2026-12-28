"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Cog, Tractor } from "lucide-react";
import type { StorefrontBrand } from "@/lib/data/dev-storefront";
import { cn } from "@/lib/utils";
import { SectionContainer } from "@/components/ui";
import {
  getEngineDisplayName,
  getEngineFamiliesLabel,
} from "./engines-directory-client";

interface HomeManufacturersBandProps {
  mowerBrands: StorefrontBrand[];
  engineBrands: StorefrontBrand[];
}

export function HomeManufacturersBand({
  mowerBrands,
  engineBrands,
}: HomeManufacturersBandProps) {
  const [activeTab, setActiveTab] = React.useState<"mower" | "engine">("mower");
  const showingEngines = activeTab === "engine";
  const activeList = showingEngines ? engineBrands : mowerBrands;

  return (
    <section
      id="brands"
      className="py-section-sm lg:py-section-lg bg-surface border-b border-outline-variant"
    >
      <SectionContainer>
        <div
          data-gsap="heading"
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md mb-gutter-xl"
        >
          <div>
            <h2 className="font-headline text-headline-lg text-on-surface">
              Authorized Manufacturers
            </h2>
            <p className="font-body text-body-md text-on-surface-variant mt-gutter-xs">
              {showingEngines
                ? "Select any lawn mower engine brand below to view crate replacement engines and genuine engine parts directly."
                : "Factory-direct equipment and OEM components across leading commercial and residential turf brands."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-md">
            {/* Clean Mower vs Engine Brands Tab Switcher */}
            <div
              role="tablist"
              aria-label="Manufacturer category"
              className="inline-flex items-center rounded border border-outline-variant bg-surface-container-low p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!showingEngines}
                onClick={() => setActiveTab("mower")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-sm px-3.5 py-1.5 font-label text-label-sm transition-colors",
                  !showingEngines
                    ? "bg-primary text-on-primary shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                )}
              >
                <Tractor className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mower Brands</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={showingEngines}
                onClick={() => setActiveTab("engine")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-sm px-3.5 py-1.5 font-label text-label-sm transition-colors",
                  showingEngines
                    ? "bg-primary text-on-primary shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                )}
              >
                <Cog className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Engine Brands ({engineBrands.length})</span>
              </button>
            </div>

            <Link
              href={showingEngines ? "/engines" : "/brands"}
              className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-primary hover:text-secondary"
            >
              <span>
                {showingEngines
                  ? `All ${engineBrands.length} Engine Brands`
                  : "Full Brand Directory (A–Z)"}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div
          data-gsap="brand-grid"
          className={cn(
            "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 border-t border-l border-outline-variant",
            showingEngines ? "lg:grid-cols-7" : "lg:grid-cols-6"
          )}
        >
          {activeList.map((brand) => {
            const href = showingEngines
              ? `/engines/${brand.slug}`
              : `/brands/${brand.slug}`;
            const label = showingEngines
              ? getEngineDisplayName(brand)
              : brand.name;
            const subtitle = showingEngines
              ? getEngineFamiliesLabel(brand)
              : brand.tagline;

            return (
              <Link
                key={brand.slug}
                href={href}
                data-gsap="brand-tile"
                className="group p-gutter-md border-r border-b border-outline-variant bg-surface hover:bg-primary hover:border-primary flex flex-col justify-between gap-gutter-sm transition-colors duration-state-change ease-state-change"
              >
                <div className="flex items-start justify-between gap-gutter-xs">
                  <span className="font-headline text-title-md text-on-surface group-hover:text-surface transition-colors">
                    {label}
                  </span>
                  <ArrowUpRight
                    className="w-4 h-4 text-on-surface-variant group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                    aria-hidden="true"
                  />
                </div>
                <span className="font-body text-body-sm text-on-surface-variant group-hover:text-on-primary/85 transition-colors line-clamp-2">
                  {subtitle}
                </span>
              </Link>
            );
          })}
        </div>
      </SectionContainer>
    </section>
  );
}
