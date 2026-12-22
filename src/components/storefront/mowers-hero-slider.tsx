"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, ChevronRight, Ruler, Truck } from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionContainer } from "@/components/ui";

interface MowerHeroSlide {
  src: string;
  alt: string;
  tag: string;
  headline: string;
  subcopy: string;
}

const MOWER_HERO_SLIDES: MowerHeroSlide[] = [
  {
    src: "/images/banners/mowers-hero-commercial-zt.jpg",
    alt: "Commercial zero-turn lawn mower with fabricated deck on a freshly striped park lawn",
    tag: "Brand-New Commercial Zero-Turns",
    headline: "Brand-New Lawn Mowers.",
    subcopy:
      "Factory-new commercial zero-turn mowers, estate riding lawn tractors, and wide-area walk-behinds—dealer-assembled, deck-leveled, and backed by full manufacturer warranties.",
  },
  {
    src: "/images/banners/mowers-hero-riding-tractor.jpg",
    alt: "Heavy-duty riding lawn tractor on a wide American country estate lawn",
    tag: "New Estate Riding Lawn Tractors",
    headline: "Heavy-Duty Estate & Property Tractors.",
    subcopy:
      "Built for 1 to 5+ acre properties with cast-iron front axles, hydrostatic transmissions, and leveled 42-inch to 54-inch cutting decks.",
  },
  {
    src: "/images/banners/mowers-hero-walk-behind.jpg",
    alt: "Commercial wide-area walk-behind mower on a manicured lawn beside stone edging",
    tag: "New Wide-Area Commercial Walk-Behinds",
    headline: "Precision Wide-Area Walk-Behind Mowers.",
    subcopy:
      "Self-propelled dual-blade and commercial walk-behind machines built for tight gates, detail striping, and commercial crew productivity.",
  },
];

const AUTO_ADVANCE_MS = 5500;

/**
 * Automatic 3-image hero slider exclusive to /categories/zero-turn-riding.
 * Switches automatically with crossfade + Ken Burns slow-zoom and zero manual switcher buttons.
 */
export function MowersHeroSlider() {
  const [activeIndex, setActiveIndex] = React.useState(0);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % MOWER_HERO_SLIDES.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, []);

  const currentSlide = MOWER_HERO_SLIDES[activeIndex] ?? MOWER_HERO_SLIDES[0]!;

  return (
    <section
      aria-label="Zero-Turn and Riding Lawn Mowers Showcase"
      className="relative bg-charcoal text-on-charcoal overflow-hidden border-b border-secondary min-h-[400px] lg:min-h-[450px] flex items-center py-section-sm"
    >
      {/* Automatic Crossfade + Subtle Ken Burns Background Photographs */}
      {MOWER_HERO_SLIDES.map((slide, index) => {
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

      {/* Foreground Content */}
      <div className="relative z-10 w-full">
        <SectionContainer className="flex flex-col gap-gutter-md">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-gutter-xs font-body text-body-sm text-accent"
          >
            <Link href="/" className="hover:underline">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-surface">New Mowers</span>
          </nav>

          <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-sm py-1 bg-primary/95 text-on-primary rounded-sm border border-secondary">
            <span className="w-2 h-2 bg-accent rounded-full" />
            <span className="font-label text-label-sm uppercase tracking-wider">
              {currentSlide.tag}
            </span>
          </div>

          <div
            key={currentSlide.headline}
            className="max-w-2xl flex flex-col gap-gutter-sm"
          >
            <h1 className="font-display text-display-md-mobile md:text-display-lg text-surface text-balance">
              {currentSlide.headline}
            </h1>
            <p className="font-body text-body-lg text-on-charcoal/95 max-w-xl text-pretty">
              {currentSlide.subcopy}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-lg pt-gutter-xs font-label text-label-md text-accent">
            <span className="inline-flex items-center gap-gutter-xs">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              Full PDI &amp; Deck Leveling Included
            </span>
            <span className="inline-flex items-center gap-gutter-xs">
              <Truck className="w-4 h-4" aria-hidden="true" />
              Insured LTL Liftgate Freight or Will-Call Pickup
            </span>
            <a
              href="#sizing-guide"
              className="inline-flex items-center gap-gutter-xs text-surface hover:text-accent underline underline-offset-4 transition-colors"
            >
              <Ruler className="w-4 h-4" aria-hidden="true" />
              <span>Deck Size &amp; Acreage Guide</span>
            </a>
            <Link
              href="/used-mowers"
              className="inline-flex items-center gap-gutter-xs text-surface hover:text-accent underline underline-offset-4 transition-colors"
            >
              <span>Shop Certified Used Mowers →</span>
            </Link>
          </div>
        </SectionContainer>
      </div>
    </section>
  );
}
