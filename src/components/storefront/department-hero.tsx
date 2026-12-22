"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  Gauge,
  Recycle,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
  Truck,
} from "lucide-react";
import {
  STOREFRONT_DEPARTMENTS,
  type StorefrontDepartmentKey,
} from "@/lib/data/dev-storefront";
import { cn } from "@/lib/utils";
import { SectionContainer } from "@/components/ui";

interface HeroSlide {
  src: string;
  alt: string;
  tag: string;
}

const SLIDES_BY_DEPARTMENT: Record<StorefrontDepartmentKey, HeroSlide[]> = {
  "new-mowers": [
    {
      src: "/images/banners/mowers-hero-commercial-zt.jpg",
      alt: "Commercial zero-turn lawn mower on a striped green lawn",
      tag: "New Commercial Zero-Turns",
    },
    {
      src: "/images/banners/mowers-hero-riding-tractor.jpg",
      alt: "Heavy-duty riding lawn tractor on an open residential yard",
      tag: "New Riding Mowers & Tractors",
    },
    {
      src: "/images/banners/mowers-hero-walk-behind.jpg",
      alt: "Commercial self-propelled walk-behind lawn mower",
      tag: "New Push & Walk-Behind Mowers",
    },
  ],
  "used-mowers": [
    {
      src: "/images/banners/used-fleet-hero-lot.jpg",
      alt: "Certified used commercial zero-turn mowers parked on the dealership lot",
      tag: "42-Point Shop-Certified Used Mowers",
    },
    {
      src: "/images/banners/used-fleet-hero-inspection.jpg",
      alt: "Technician inspecting compression and hydro pressure on a used mower",
      tag: "Verified Hours · 90-Day Guarantee",
    },
    {
      src: "/images/banners/used-fleet-hero-loading.jpg",
      alt: "Certified used mower ready for loading and freight delivery",
      tag: "Ready for Pickup or Freight",
    },
  ],
  "new-parts": [
    {
      src: "/images/banners/parts-hero-deck-rebuild.jpg",
      alt: "Genuine OEM mower deck spindles, blades, and Kevlar belts",
      tag: "Factory-New OEM Replacement Parts",
    },
    {
      src: "/images/banners/parts-hero-vtwin-engine.jpg",
      alt: "Brand-new commercial V-Twin lawn mower crate replacement engine",
      tag: "Crate Engines & V-Twin Motors",
    },
    {
      src: "/images/banners/parts-hero-hydro-service.jpg",
      alt: "Hydrostatic mower transaxle and OEM service filters on a workshop bench",
      tag: "Hydro-Gear, Filters & Tune-Up Kits",
    },
  ],
  "used-parts": [
    {
      src: "/images/banners/used-parts-hero-bench.jpg",
      alt: "Tested used OEM mower components on a steel workshop bench",
      tag: "Bench-Tested Used OEM Parts · Save 40%–65%",
    },
    {
      src: "/images/banners/parts-hero-hydro-service.jpg",
      alt: "Tested hydrostatic transaxles and drivetrain parts",
      tag: "Pulled & Verified by Shop Technicians",
    },
    {
      src: "/images/banners/parts-hero-deck-rebuild.jpg",
      alt: "Straight used mower decks, pulleys, and cast spindles",
      tag: "30-Day Used Parts Guarantee",
    },
  ],
};

const PROOF_BY_DEPARTMENT: Record<
  StorefrontDepartmentKey,
  { icon: typeof CheckCircle2; value: string; detail: string }[]
> = {
  "new-mowers": [
    { icon: CheckCircle2, value: "Full PDI Included", detail: "Assembled, fueled & deck-leveled" },
    { icon: ShieldCheck, value: "Factory Warranty", detail: "Authorized dealer coverage" },
    { icon: Truck, value: "Freight or Pickup", detail: "Insured LTL liftgate or local lot" },
    { icon: Clock, value: "24 Mower Brands", detail: "Browse by manufacturer below" },
  ],
  "used-mowers": [
    { icon: Gauge, value: "42-Point Inspected", detail: "Compression & hydro pressure tested" },
    { icon: ShieldCheck, value: "90-Day Guarantee", detail: "Dealer powertrain backing" },
    { icon: Clock, value: "Verified Hours", detail: "Real hour-meter logs posted" },
    { icon: Truck, value: "Freight or Pickup", detail: "Nationwide LTL or Greenwich yard" },
  ],
  "new-parts": [
    { icon: CheckCircle2, value: "100% Genuine OEM", detail: "Matched factory specs & torque" },
    { icon: Clock, value: "Same-Day Dispatch", detail: "In-stock parts ordered by 3 PM EST" },
    { icon: ShieldCheck, value: "Cross-Reference MPNs", detail: "Current & superseded part numbers" },
    { icon: Truck, value: "Free Shipping $99+", detail: "On eligible ground parcel orders" },
  ],
  "used-parts": [
    { icon: ShieldCheck, value: "Bench-Tested OEM", detail: "Compression, coil & load checked" },
    { icon: Tag, value: "Save 40%–65%", detail: "Genuine pulls vs. new retail" },
    { icon: Clock, value: "30-Day Guarantee", detail: "Fitment & function backed" },
    { icon: Recycle, value: "Direct Yard Pulls", detail: "Need more? Check our Junkyard" },
  ],
};

const AUTO_ADVANCE_MS = 5500;

interface DepartmentHeroProps {
  department: StorefrontDepartmentKey;
}

/**
 * Automatic 3-slide editorial hero for each of the 4 brand-first departments.
 * Zero manual switcher buttons — crossfades automatically with subtle Ken Burns motion.
 */
export function DepartmentHero({ department }: DepartmentHeroProps) {
  const config = STOREFRONT_DEPARTMENTS[department];
  const slides = SLIDES_BY_DEPARTMENT[department];
  const metrics = PROOF_BY_DEPARTMENT[department];
  const [activeIndex, setActiveIndex] = React.useState(0);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const currentSlide = slides[activeIndex] ?? slides[0]!;

  return (
    <div className="border-b border-secondary bg-charcoal">
      <section
        aria-label={config.label}
        className="relative bg-charcoal text-on-charcoal overflow-hidden min-h-[380px] lg:min-h-[430px] flex items-center py-section-sm"
      >
        {slides.map((slide, index) => {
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

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1710]/95 via-[#0F2418]/82 to-[#0F2418]/25"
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
                <span className="text-surface">{config.label}</span>
              </nav>

              <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-sm py-1 bg-primary/95 text-on-primary rounded-sm border border-secondary">
                <span className="w-2 h-2 bg-accent rounded-full" />
                <span className="font-label text-label-sm uppercase tracking-wider">
                  {currentSlide.tag}
                </span>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                <h1 className="font-display text-display-md-mobile md:text-display-lg text-surface text-balance">
                  {config.heading}
                </h1>
                <p className="font-body text-body-lg text-on-charcoal/95 max-w-xl text-pretty">
                  {config.subcopy}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                <a
                  href="#choose-brand"
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 bg-accent text-on-accent font-label text-label-lg rounded hover:bg-accent-container transition-colors"
                >
                  <span>Select a Brand Below</span>
                  <ArrowDown className="w-4 h-4" aria-hidden="true" />
                </a>
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 bg-primary/90 text-surface border border-secondary font-label text-label-md rounded hover:bg-secondary transition-colors"
                >
                  <SlidersHorizontal className="w-4 h-4 text-accent" aria-hidden="true" />
                  <span>Shop All Equipment &amp; Parts</span>
                </Link>
                {department === "used-parts" && (
                  <Link
                    href="/junkyard"
                    className="inline-flex items-center gap-1 text-accent hover:underline font-label text-label-md"
                  >
                    <span>Visit Mower Junkyard</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>
          </SectionContainer>
        </div>
      </section>

      {/* Docked Proof Strip */}
      <div className="bg-charcoal text-on-charcoal border-t border-secondary">
        <SectionContainer className="py-gutter-md">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg">
            {metrics.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.value} className="flex items-center gap-gutter-sm">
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
