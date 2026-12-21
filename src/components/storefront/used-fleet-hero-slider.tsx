"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Clock,
  Gauge,
  Search,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionContainer } from "@/components/ui";

interface UsedFleetSlide {
  src: string;
  alt: string;
  tag: string;
  headline: string;
  subcopy: string;
}

const USED_FLEET_SLIDES: UsedFleetSlide[] = [
  {
    src: "/images/banners/used-fleet-hero-lot.jpg",
    alt: "Line of freshly washed pre-owned commercial zero-turn mowers and riding tractors parked on the dealership lot at golden hour",
    tag: "Certified Used Fleet & Seasonal Deals",
    headline: "Shop-Certified Used Fleet & Deals.",
    subcopy:
      "Save thousands on low-hour commercial trade-ins, dealer-reconditioned tractors, and seasonal markdowns on new mowers, crate engines, and OEM deck kits.",
  },
  {
    src: "/images/banners/used-fleet-hero-inspection.jpg",
    alt: "Small-engine technician performing a compression gauge and 42-point lift inspection on a pre-owned commercial zero-turn mower",
    tag: "42-Point Master Tech Inspection",
    headline: "Bench-Tested. Never Sold As-Is.",
    subcopy:
      "Every pre-owned unit passes cylinder compression testing, hydrostatic pressure load checks, fresh OEM fluids, and spindle runout verification before listing.",
  },
  {
    src: "/images/banners/used-fleet-hero-loading.jpg",
    alt: "Reconditioned commercial zero-turn mower secured on a tandem equipment trailer outside the dealership loading bay",
    tag: "90-Day Powertrain Guarantee",
    headline: "Ready for Your Trailer or Freight.",
    subcopy:
      "Reserve one-of-one commercial trade-ins online with verified engine hours, backed by our 90-day dealership powertrain guarantee and nationwide LTL delivery.",
  },
];

const USED_PROOF_METRICS = [
  {
    icon: Gauge,
    value: "42-Point Inspected",
    detail: "Compression & hydro pressure tested",
  },
  {
    icon: ShieldCheck,
    value: "90-Day Guarantee",
    detail: "Dealer powertrain warranty on used units",
  },
  {
    icon: Clock,
    value: "Verified Hours",
    detail: "Real hour-meter & service logs posted",
  },
  {
    icon: Truck,
    value: "Freight or Lot Pickup",
    detail: "Insured LTL liftgate or Greenwich OH yard",
  },
];

const AUTO_ADVANCE_MS = 5500;

interface UsedFleetHeroSliderProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSearchSubmit: () => void;
}

/**
 * Automatic 3-image cinematic hero exclusive to /used-fleet.
 * Matches the homepage hero architecture: auto-switching Ken Burns photography,
 * zero manual switcher buttons, integrated deal/unit search bar, and docked proof strip.
 */
export function UsedFleetHeroSlider({
  query,
  onQueryChange,
  onSearchSubmit,
}: UsedFleetHeroSliderProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % USED_FLEET_SLIDES.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, []);

  const currentSlide = USED_FLEET_SLIDES[activeIndex] ?? USED_FLEET_SLIDES[0]!;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSearchSubmit();
  }

  return (
    <div className="border-b border-secondary bg-charcoal">
      <section
        aria-label="Certified Used Fleet and Seasonal Deals Showcase"
        className="relative bg-charcoal text-on-charcoal overflow-hidden min-h-[500px] lg:min-h-[560px] flex items-center py-section-sm"
      >
        {/* Automatic Crossfade + Subtle Ken Burns Background Photographs */}
        {USED_FLEET_SLIDES.map((slide, index) => {
          const isActive = index === activeIndex;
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
                key={isActive ? `${slide.src}-${activeIndex}` : slide.src}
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

        {/* Editorial Dark Forest-Charcoal Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1710]/95 via-[#0F2418]/78 to-[#0F2418]/20"
        />

        {/* Foreground Content + Integrated Search */}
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
                <span className="text-surface">
                  Used Fleet &amp; Seasonal Deals
                </span>
              </nav>

              <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-sm py-1 bg-primary/95 text-on-primary rounded-sm border border-secondary">
                <span className="w-2 h-2 bg-accent rounded-full" />
                <span className="font-label text-label-sm uppercase tracking-wider">
                  {currentSlide.tag}
                </span>
              </div>

              <div
                key={currentSlide.headline}
                className="flex flex-col gap-gutter-sm"
              >
                <h1 className="font-display text-display-lg-mobile md:text-display-lg text-surface text-balance">
                  {currentSlide.headline}
                </h1>
                <p className="font-body text-body-lg text-on-charcoal/95 max-w-xl text-pretty">
                  {currentSlide.subcopy}
                </p>
              </div>

              {/* Integrated Hero Used Fleet & Deals Search Bar */}
              <form
                onSubmit={handleSubmit}
                className="w-full max-w-xl bg-surface p-1.5 rounded border border-outline-variant shadow-[0_14px_36px_rgba(0,0,0,0.32)] flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5"
              >
                <label className="relative flex items-center flex-1">
                  <span className="sr-only">
                    Search certified used mowers, brands, or seasonal deals
                  </span>
                  <Search
                    className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => onQueryChange(e.target.value)}
                    placeholder="Search used units or deals (Ferris, Exmark, 60&quot;, rebuild kit)..."
                    className="w-full pl-9 pr-3 py-2.5 bg-transparent text-on-surface font-body text-body-md placeholder:text-on-surface-variant border-0 focus:ring-0"
                  />
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-gutter-lg py-2.5 bg-accent text-on-accent font-label text-label-lg rounded-sm hover:bg-accent-container active:scale-[0.98] transition-all duration-state-change shrink-0"
                >
                  <span>Search Deals</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>

              {/* Clear Navigation & Inspection Jump Links */}
              <div className="flex flex-wrap items-center gap-gutter-md">
                <a
                  href="#inspection"
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 bg-primary text-on-primary border border-secondary font-label text-label-lg rounded hover:bg-secondary active:scale-[0.98] transition-all duration-state-change"
                >
                  <ShieldCheck
                    className="w-4 h-4 text-accent"
                    aria-hidden="true"
                  />
                  <span>42-Point Shop Inspection</span>
                </a>
                <Link
                  href="/categories/zero-turn-riding"
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-2 text-surface hover:text-accent font-label text-label-md transition-colors duration-state-change"
                >
                  <span>Looking for brand-new mowers?</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </SectionContainer>
        </div>
      </section>

      {/* Docked Dealership Certification Proof Strip */}
      <div className="bg-charcoal text-on-charcoal border-t border-secondary">
        <SectionContainer className="py-gutter-md">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg">
            {USED_PROOF_METRICS.map((item) => {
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
  );
}
