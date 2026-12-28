"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  Search,
  ShieldCheck,
  Truck,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionContainer } from "@/components/ui";

interface HeroSlide {
  src: string;
  alt: string;
  tag: string;
  headline: string;
  subcopy: string;
  ctaLabel: string;
  ctaHref: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    src: "/images/banners/hero-zero-turn.jpg",
    alt: "Commercial deep forest-green zero-turn riding lawn mower on a freshly striped estate lawn at golden hour",
    tag: "Brand-New Lawn Mowers by Brand",
    headline: "Built to Cut Hard. Ready to Roll.",
    subcopy:
      "Commercial zero-turns, riding lawn tractors, and walk-behinds from 31 top mower brands—shop-prepped with full PDI inspection for freight or local pickup.",
    ctaLabel: "Shop New Mowers",
    ctaHref: "/new-mowers",
  },
  {
    src: "/images/banners/hero-workshop-parts.jpg",
    alt: "Small-engine workshop workbench with OEM cast spindles, forged steel blades, and Kevlar deck drive belts",
    tag: "New & Tested Used OEM Parts",
    headline: "The Exact OEM Part. First Time.",
    subcopy:
      "Cast spindles, high-lift blades, Kevlar belts, Hydro-Gear transaxles, and V-twin crate engines—plus shop-tested used parts that save 40%–65%.",
    ctaLabel: "Shop New Parts",
    ctaHref: "/new-parts",
  },
  {
    src: "/images/banners/guide-oil-service.jpg",
    alt: "Small-engine technician servicing a V-twin riding mower engine bay inside the TurfCraft Power Equipment shop",
    tag: "Certified Used Mowers & Salvage Yard",
    headline: "Mow More. Spend Less!",
    subcopy:
      "42-point shop-certified used mowers backed by a 90-day powertrain guarantee, plus custom OEM part pulls from our Greenwich mower junkyard.",
    ctaLabel: "Browse Used Mowers",
    ctaHref: "/used-mowers",
  },
];

const PROOF_METRICS = [
  {
    icon: Wrench,
    value: "Genuine OEM Parts",
    detail: "Matched directly to model plates",
  },
  {
    icon: Clock,
    value: "Same-Day Dispatch",
    detail: "In-stock parts before 3 PM EST",
  },
  {
    icon: ShieldCheck,
    value: "42-Point Shop PDI",
    detail: "Every mower inspected pre-release",
  },
  {
    icon: Truck,
    value: "LTL Freight & Pickup",
    detail: "Crated delivery or local counter",
  },
];

const AUTO_ADVANCE_MS = 6000;

export function HomeHeroSlider() {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [heroQuery, setHeroQuery] = React.useState("");

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, []);

  const currentSlide = HERO_SLIDES[activeIndex] ?? HERO_SLIDES[0]!;

  function handleHeroSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = heroQuery.trim();
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  }

  return (
    <div className="border-b border-secondary bg-charcoal">
      <section
        aria-label="Featured Dealership Highlights"
        className="relative bg-charcoal text-on-charcoal overflow-hidden min-h-[540px] lg:min-h-[600px] flex items-center py-section-sm"
      >
        {/* Layered Crossfade + Subtle Ken Burns Background Photographs */}
        {HERO_SLIDES.map((slide, index) => {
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
                loading={index === 0 ? "eager" : "lazy"}
                decoding="async"
                fetchPriority={index === 0 ? "high" : "low"}
                className={cn(
                  "w-full h-full object-cover object-center",
                  isActive && "animate-hero-ken-burns"
                )}
              />
            </div>
          );
        })}

        {/* Editorial Dark Gradient Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1710]/95 via-[#0F2418]/78 to-[#0F2418]/20"
        />

        {/* Foreground Story-Driven Content + Integrated Part/Model Search */}
        <div className="relative z-10 w-full">
          <SectionContainer>
            <div className="max-w-2xl flex flex-col gap-gutter-lg">
              <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-sm py-1 bg-primary/95 text-on-primary rounded-sm border border-secondary">
                <span className="w-2 h-2 bg-accent rounded-full" />
                <span className="font-label text-label-sm uppercase tracking-wider">
                  {currentSlide.tag}
                </span>
              </div>

              {/* Per-Slide Dynamic Headline & Narrative */}
              <div key={currentSlide.headline} className="flex flex-col gap-gutter-sm">
                <h1 className="font-display text-display-lg-mobile md:text-display-lg text-surface text-balance">
                  {currentSlide.headline}
                </h1>
                <p className="font-body text-body-lg text-on-charcoal/95 max-w-xl text-pretty">
                  {currentSlide.subcopy}
                </p>
              </div>

              {/* Prominent Modern Hero Part / Model Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                className="w-full max-w-xl bg-surface p-1.5 rounded border border-outline-variant shadow-[0_14px_36px_rgba(0,0,0,0.32)] flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5"
              >
                <label className="relative flex items-center flex-1">
                  <span className="sr-only">
                    Search by OEM part number, mower model, or brand
                  </span>
                  <Search
                    className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={heroQuery}
                    onChange={(e) => setHeroQuery(e.target.value)}
                    placeholder="Enter OEM part # (918-04822B), model (ZT1-54), or brand..."
                    className="w-full pl-9 pr-3 py-2.5 bg-transparent text-on-surface font-body text-body-md placeholder:text-on-surface-variant border-0 focus:ring-0"
                  />
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-gutter-lg py-2.5 bg-accent text-on-accent font-label text-label-lg rounded-sm hover:bg-accent-container active:scale-[0.98] transition-all duration-state-change shrink-0"
                >
                  <span>Find Parts</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>

              {/* Dynamic Per-Slide Primary CTA + Secondary Action */}
              <div className="flex flex-wrap items-center gap-gutter-md">
                <Link
                  href={currentSlide.ctaHref}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 bg-primary text-on-primary border border-secondary font-label text-label-lg rounded hover:bg-secondary active:scale-[0.98] transition-all duration-state-change"
                >
                  <span>{currentSlide.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/shop"
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-3 text-surface hover:text-accent font-label text-label-lg transition-colors duration-state-change"
                >
                  <span>Browse Full Catalog</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </SectionContainer>
        </div>
      </section>

      {/* Docked Dealership Proof Telemetry Strip */}
      <div className="bg-charcoal text-on-charcoal border-t border-secondary">
        <SectionContainer className="py-gutter-md">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg">
            {PROOF_METRICS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.value}
                  data-gsap="proof-item"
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
