import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
  Truck,
  Wrench,
} from "lucide-react";
import { fetchStoreSettings } from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { SectionContainer } from "@/components/ui";

export const metadata = buildPageMetadata({
  title: "About Us — Commercial Mowers & Genuine OEM Parts Dealer",
  description:
    "Learn about TurfCraft Power Equipment: our 42-point mower pre-delivery inspection, certified used commercial fleet, and same-day OEM small-engine parts dispatch.",
  path: "/about",
});

export default async function AboutPage() {
  const settings = await fetchStoreSettings();

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "About Us", path: "/about" },
        ])}
      />

      {/* Dealership Header */}
      <section className="relative overflow-hidden bg-charcoal text-on-charcoal border-b border-secondary">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/banners/used-fleet-hero-lot.jpg"
          alt="TurfCraft Power Equipment dealership yard and commercial lawn mowers"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1710]/95 via-[#0F2418]/85 to-[#0F2418]/35"
        />
        <SectionContainer className="relative z-10 py-gutter-xl lg:py-section-sm flex flex-col gap-gutter-md">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-gutter-xs font-body text-body-sm text-accent"
          >
            <Link href="/" className="hover:underline">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-surface">About Us</span>
          </nav>
          <div className="max-w-2xl flex flex-col gap-gutter-sm">
            <span className="font-label text-label-sm text-accent uppercase tracking-wider">
              Built for Crews, Mechanics &amp; Property Owners
            </span>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-surface">
              About {settings.legalName}
            </h1>
            <p className="font-body text-body-lg text-on-charcoal/90">
              We supply commercial zero-turn mowers, shop-certified used fleet
              equipment, factory crate V-Twin engines, and genuine OEM
              replacement parts—backed by real small-engine technicians.
            </p>
          </div>
        </SectionContainer>
      </section>

      {/* Core Pillars */}
      <section className="py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-section-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            {[
              {
                icon: ShieldCheck,
                title: "42-Point Shop PDI",
                desc: "Every new and certified used mower is deck-leveled, fluid-checked, and load-tested before leaving our yard.",
              },
              {
                icon: Wrench,
                title: "Genuine OEM Parts",
                desc: "Forged blades, Kevlar aramid belts, cast spindles, and Hydro-Gear assemblies across 26+ trusted brands.",
              },
              {
                icon: Truck,
                title: "Same-Day Parts & LTL Freight",
                desc: "In-stock parcel parts ordered before 3 PM EST ship same day; whole mowers ship crated nationwide or via local pickup.",
              },
              {
                icon: Award,
                title: "90-Day Used Powertrain Guarantee",
                desc: "Every certified used trade-in passes compression and hydrostatic pressure verification—never sold sight-unseen.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm"
                >
                  <div className="w-10 h-10 rounded bg-primary-container text-primary flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h2 className="font-title text-title-md text-on-surface">
                    {item.title}
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="bg-surface border border-outline-variant rounded-md p-gutter-lg lg:p-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-7 flex flex-col gap-gutter-md">
              <span className="font-label text-label-sm text-primary uppercase">
                How We Support Your Season
              </span>
              <h2 className="font-headline text-headline-md text-on-surface">
                Zero Guesswork, Honest Parts Expertise &amp; Fast Turnaround
              </h2>
              <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
                When a spindle seizes mid-week or a fleet zero-turn throws a
                belt on Friday morning, downtime costs real money.{" "}
                {settings.legalName} combines an organized online catalog
                with a responsive small-engine counter so landscaping crews and
                homeowners get the exact OEM part or shop-ready machine without
                guesswork.
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                {[
                  "Direct access to 26+ mower & engine brands",
                  "Crankshaft & deck fitment verification support",
                  "Commercial fleet trade-in evaluations",
                  "Transparent parcel vs. LTL freight policies",
                ].map((point) => (
                  <li
                    key={point}
                    className="flex items-center gap-gutter-xs font-body text-body-sm text-on-surface"
                  >
                    <CheckCircle2
                      className="w-4 h-4 text-primary shrink-0"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:col-span-5 bg-primary text-on-primary rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <span className="font-label text-label-sm text-accent uppercase">
                Showroom &amp; Counter
              </span>
              <p className="font-title text-title-md text-surface">
                {settings.address}
              </p>
              <p className="font-body text-body-sm text-on-charcoal">
                {settings.hours}
              </p>
              <p className="font-mono text-mono-md text-accent tabular-nums">
                {settings.phone}
              </p>
              <div className="flex flex-wrap gap-gutter-sm pt-gutter-xs">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-1.5 px-gutter-md py-2.5 bg-accent text-on-accent rounded font-label text-label-md hover:bg-accent-container"
                >
                  <span>Browse Catalog</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/contact"
                  className="px-gutter-md py-2.5 bg-secondary text-surface border border-surface/20 rounded font-label text-label-md hover:bg-charcoal"
                >
                  Contact Counter
                </Link>
              </div>
            </div>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
