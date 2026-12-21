"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Clock,
  Cog,
  QrCode,
  Search,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionContainer } from "@/components/ui";

interface PartsHeroSlide {
  src: string;
  alt: string;
  tag: string;
  headline: string;
  subcopy: string;
}

const PARTS_HERO_SLIDES: PartsHeroSlide[] = [
  {
    src: "/images/banners/parts-hero-vtwin-engine.jpg",
    alt: "Brand-new commercial V-Twin lawn mower crate replacement engine on a steel workshop bench",
    tag: "Replacement Parts & Crate Engines",
    headline: "OEM Mower Parts & Crate Engines.",
    subcopy:
      "Everything you need to repair, service, or repower the mower you already own—genuine V-Twin crate engines, deck rebuild kits, blades, belts, and hydro drives.",
  },
  {
    src: "/images/banners/parts-hero-deck-rebuild.jpg",
    alt: "Cast-aluminum mower deck spindles, forged high-lift blades, Kevlar aramid belts, and steel idler pulleys on a shop workbench",
    tag: "Deck Spindles, Blades & Kevlar Belts",
    headline: "Rebuild Your Cutting Deck Right.",
    subcopy:
      "Eliminate deck vibration and restore factory striping with matched cast spindles, forged high-lift blades, Kevlar aramid belts, and Grade-8 hardware.",
  },
  {
    src: "/images/banners/parts-hero-hydro-service.jpg",
    alt: "Small-engine technician servicing a commercial hydrostatic mower transaxle and OEM spin-on hydraulic filters",
    tag: "Drivetrain, Hydro-Gear & Tune-Up",
    headline: "Factory Drivetrain & Service Parts.",
    subcopy:
      "Genuine Hydro-Gear transaxles, hydraulic filters, tune-up kits, and cross-referenced OEM components dispatched same-day from our parts counter.",
  },
];

const PARTS_PROOF_METRICS = [
  {
    icon: Cog,
    value: "Parts & Engines Only",
    detail: "Repair or repower your existing mower",
  },
  {
    icon: Clock,
    value: "Same-Day Dispatch",
    detail: "In-stock parts ordered by 3 PM EST",
  },
  {
    icon: QrCode,
    value: "Cross-Reference MPNs",
    detail: "Search current or superseded OEM #s",
  },
  {
    icon: ShieldCheck,
    value: "Verified OEM Specs",
    detail: "Crankshaft & deck fitment checklists",
  },
];

const AUTO_ADVANCE_MS = 5500;

interface PartsHeroSliderProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSearchSubmit: () => void;
}

/**
 * Automatic 3-image cinematic hero exclusive to /categories/mower-engine-parts.
 * Mirrors the homepage hero architecture: auto-switching Ken Burns photography,
 * zero manual switcher buttons, integrated OEM MPN lookup bar, and docked proof strip.
 */
export function PartsHeroSlider({
  query,
  onQueryChange,
  onSearchSubmit,
}: PartsHeroSliderProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % PARTS_HERO_SLIDES.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, []);

  const currentSlide = PARTS_HERO_SLIDES[activeIndex] ?? PARTS_HERO_SLIDES[0]!;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSearchSubmit();
  }

  return (
    <div className="border-b border-secondary bg-charcoal">
      <section
        aria-label="OEM Mower and Engine Parts Showcase"
        className="relative bg-charcoal text-on-charcoal overflow-hidden min-h-[500px] lg:min-h-[560px] flex items-center py-section-sm"
      >
        {/* Automatic Crossfade + Subtle Ken Burns Background Photographs */}
        {PARTS_HERO_SLIDES.map((slide, index) => {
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
          className="absolute inset-0 bg-gradient-to-r from-[#0B1710]/95 via-[#0F2418]/80 to-[#0F2418]/20"
        />

        {/* Foreground Content + Integrated MPN Search Bar */}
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
                <span className="text-surface">Mower &amp; Engine Parts</span>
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

              {/* Integrated Hero OEM Part Number Search Bar */}
              <form
                onSubmit={handleSubmit}
                className="w-full max-w-xl bg-surface p-1.5 rounded border border-outline-variant shadow-[0_14px_36px_rgba(0,0,0,0.32)] flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5"
              >
                <label className="relative flex items-center flex-1">
                  <span className="sr-only">
                    Search OEM part number, superseded MPN, or component name
                  </span>
                  <Search
                    className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => onQueryChange(e.target.value)}
                    placeholder="Search part # (918-04822B, KT735) or part name (spindle, belt)..."
                    className="w-full pl-9 pr-3 py-2.5 bg-transparent text-on-surface font-body text-body-md placeholder:text-on-surface-variant border-0 focus:ring-0"
                  />
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-gutter-lg py-2.5 bg-accent text-on-accent font-label text-label-lg rounded-sm hover:bg-accent-container active:scale-[0.98] transition-all duration-state-change shrink-0"
                >
                  <span>Search Parts</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>

              {/* Clear Guidance Links */}
              <div className="flex flex-wrap items-center gap-gutter-md">
                <Link
                  href="/brands"
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 bg-primary text-on-primary border border-secondary font-label text-label-lg rounded hover:bg-secondary active:scale-[0.98] transition-all duration-state-change"
                >
                  <Wrench className="w-4 h-4 text-accent" aria-hidden="true" />
                  <span>Shop Parts by Brand</span>
                </Link>
                <Link
                  href="/categories/zero-turn-riding"
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-2 text-surface hover:text-accent font-label text-label-md transition-colors duration-state-change"
                >
                  <span>Looking for a whole mower instead?</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </SectionContainer>
        </div>
      </section>

      {/* Docked Parts Proof Telemetry Strip */}
      <div className="bg-charcoal text-on-charcoal border-t border-secondary">
        <SectionContainer className="py-gutter-md">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg">
            {PARTS_PROOF_METRICS.map((item) => {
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
