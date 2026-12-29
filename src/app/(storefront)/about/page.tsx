import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronRight,
  Clock,
  Mail,
  MapPin,
  Phone,
  Recycle,
  ShieldCheck,
  Truck,
  Wrench,
} from "lucide-react";
import { fetchStoreSettings } from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/structured-data";
import { parseUsAddress } from "@/lib/seo/address";
import { JsonLd } from "@/components/seo/json-ld";
import { SectionContainer } from "@/components/ui";

export const metadata = buildPageMetadata({
  title: "About Us — Commercial Mowers & Genuine OEM Parts Since 2014",
  description:
    "Serving landscaping crews, mechanics, and homeowners since 2014. Learn about TurfCraft Power Equipment's 42-point shop PDI, certified used fleet, salvage yard, and nationwide OEM parts dispatch.",
  path: "/about",
});

const MILESTONES = [
  {
    year: "2014",
    title: "Founded Online & In the Shop",
    body: "Opened as a hands-on commercial mower shop and online OEM parts counter built to eliminate fitment guesswork.",
  },
  {
    year: "2017",
    title: "42-Point Certified Used Fleet",
    body: "Launched our 42-point compression, deck-level, and hydrostatic inspection program—backing used trade-ins with a 90-day powertrain guarantee.",
  },
  {
    year: "2020",
    title: "Mower Salvage & Tested Pulls",
    body: "Added our dedicated donor yard so crews and homeowners can source genuine OEM transaxles, decks, and engines at 40%–65% off retail.",
  },
  {
    year: "Today",
    title: "Nationwide Brand-First Dealer",
    body: "Shipping same-day OEM parcel parts and insured LTL liftgate mowers across 31 mower brands and 14 engine brands from coast to coast.",
  },
] as const;

export default async function AboutPage() {
  const settings = await fetchStoreSettings();
  const phoneHref = `tel:${settings.phone.replace(/[^+\d]/g, "")}`;
  const { cityState } = parseUsAddress(settings.address);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "About Us", path: "/about" },
        ])}
      />

      {/* Cinematic Heritage Hero */}
      <section className="relative overflow-hidden border-b border-secondary bg-[#08120C] text-on-charcoal">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/banners/about-dealership-hero.jpg"
          alt={`TurfCraft Power Equipment dealership showroom in ${cityState} with commercial mowers`}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070F0A]/86 via-[#0E2116]/55 to-[#08120C]/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(165,199,106,0.14),transparent_48%)]"
        />

        <SectionContainer className="relative z-10 flex flex-col gap-gutter-lg py-gutter-xl lg:py-section-sm">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-gutter-xs font-body text-body-sm text-accent"
          >
            <Link href="/" className="hover:underline">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-surface">About Us</span>
          </nav>

          <div className="flex max-w-2xl flex-col gap-gutter-sm">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-accent/30 bg-primary/50 px-3.5 py-1.5 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-accent shadow-[0_0_8px_#A5C76A]" />
              <span className="font-label text-[11px] uppercase tracking-[0.18em] text-accent">
                Est. 2014 · Online Equipment &amp; OEM Parts Dealer
              </span>
            </div>

            <h1 className="font-display text-display-md-mobile text-surface text-balance md:text-display-lg">
              Powering Crews &amp; Properties Since 2014.
            </h1>

            <p className="font-body text-body-lg text-white/80 leading-relaxed">
              For over a decade, {settings.legalName} has paired a real
              small-engine service bay with an organized nationwide online
              storefront—helping commercial landscapers, mechanics, and
              homeowners mow more and spend less.
            </p>
          </div>

          {/* 4-Column Heritage Proof Strip */}
          <div className="grid grid-cols-2 gap-4 border-t border-white/15 pt-6 sm:grid-cols-4">
            {[
              { value: "Est. 2014", label: "Over a decade online" },
              { value: "45 Brands", label: "31 mower & 14 engine brands" },
              { value: "42-Pt PDI", label: "Shop-inspected units" },
              { value: "3 PM EST", label: "Same-day parts cutoff" },
            ].map((stat) => (
              <div key={stat.value} className="flex flex-col">
                <span className="font-headline text-[20px] font-bold tracking-tight text-accent sm:text-[24px]">
                  {stat.value}
                </span>
                <span className="font-body text-xs text-white/70">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </SectionContainer>
      </section>

      {/* Editorial Story & Framed Shop Visual */}
      <section className="border-b border-outline-variant bg-surface py-gutter-xl lg:py-section-sm">
        <SectionContainer>
          <div className="grid grid-cols-1 items-center gap-gutter-xl lg:grid-cols-12">
            <div className="flex flex-col gap-gutter-md lg:col-span-6">
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                Our Story · Built Around Zero Downtime
              </span>
              <h2 className="font-headline text-headline-md text-on-surface lg:text-headline-lg text-balance">
                An Established E-Commerce Dealer Backed by Real Small-Engine
                Technicians.
              </h2>
              <p className="font-body text-body-md leading-relaxed text-on-surface-variant">
                {settings.legalName} started in{" "}
                <strong className="font-semibold text-on-surface">2014</strong>{" "}
                with a straightforward frustration: ordering a replacement
                spindle, Kevlar deck belt, crate V-Twin engine, or certified
                used zero-turn online shouldn&apos;t feel like a gamble.
              </p>
              <p className="font-body text-body-md leading-relaxed text-on-surface-variant">
                When a mower goes down mid-week, every day on the trailer costs
                money. Over the past 12+ years, we&apos;ve built a complete
                five-department catalog—spanning{" "}
                <strong className="font-semibold text-on-surface">
                  New Mowers, Shop-Certified Used Mowers, Brand-New OEM Parts,
                  Tested Used Parts, and our Mower Junkyard
                </strong>
                —so you can buy factory-new or save 40%–65% with shop-verified
                OEM pulls, all shipped nationwide with honest counter support.
              </p>

              <ul className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
                {[
                  "Model-plate & OEM MPN cross-referencing",
                  "Crankshaft & deck fitment verification",
                  "Insured LTL liftgate mower delivery",
                  "Transparent 90-day used powertrain backing",
                ].map((point) => (
                  <li
                    key={point}
                    className="flex items-center gap-2 font-body text-body-sm text-on-surface"
                  >
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-xl border border-outline-variant bg-charcoal shadow-[0_24px_60px_rgba(12,26,18,0.16)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/banners/about-service-bay.jpg"
                  alt="TurfCraft shop technician calibrating mower deck height inside the service bay"
                  className="aspect-[16/11] w-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08120C]/90 via-transparent to-transparent"
                />
                <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-3 rounded-lg border border-white/15 bg-[#0D1812]/80 px-4 py-3 backdrop-blur-md">
                  <div>
                    <span className="block font-mono text-[10.5px] uppercase tracking-[0.16em] text-accent">
                      In-House Shop Standard
                    </span>
                    <span className="font-title text-title-sm text-white">
                      Every mower deck-leveled, fluid-checked &amp; load-tested
                    </span>
                  </div>
                  <span className="rounded bg-accent px-2.5 py-1 font-mono text-[11px] font-bold text-on-accent">
                    SINCE 2014
                  </span>
                </div>
              </div>
            </div>
          </div>
        </SectionContainer>
      </section>

      {/* Architectural Heritage Timeline */}
      <section className="border-b border-outline-variant bg-background py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-1 max-w-2xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Over a Decade of Growth
            </span>
            <h2 className="font-headline text-headline-md text-on-surface">
              How TurfCraft Evolved Since 2014
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 lg:grid-cols-4">
            {MILESTONES.map((step) => (
              <div
                key={step.year}
                className="group flex flex-col gap-2.5 rounded-xl border border-outline-variant bg-surface p-gutter-lg shadow-xs transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/45"
              >
                <span className="inline-flex w-fit rounded-md bg-primary-container px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-primary">
                  {step.year}
                </span>
                <h3 className="font-title text-title-md text-on-surface">
                  {step.title}
                </h3>
                <p className="font-body text-body-sm leading-relaxed text-on-surface-variant">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </SectionContainer>
      </section>

      {/* 4-Pillar Dealership Standards + Direct Counter Block */}
      <section className="bg-surface py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-section-sm">
          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: ShieldCheck,
                title: "42-Point Shop PDI",
                desc: "Every new and certified used mower is deck-leveled, fluid-checked, and load-tested before leaving our yard.",
              },
              {
                icon: Wrench,
                title: "Genuine OEM Parts",
                desc: "Forged blades, Kevlar aramid belts, cast spindles, crate engines, and Hydro-Gear assemblies across 45 mower and engine brands.",
              },
              {
                icon: Recycle,
                title: "Tested Salvage Pulls",
                desc: "Hard-to-find discontinued decks, transaxles, and engines pulled directly from our donor yard and bench-checked.",
              },
              {
                icon: Award,
                title: "90-Day Used Guarantee",
                desc: "Certified used trade-ins pass compression and hydrostatic pressure verification—never sold sight-unseen.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex flex-col gap-gutter-sm rounded-xl border border-outline-variant bg-surface-container-low/55 p-gutter-lg"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-accent">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2 className="font-title text-title-md text-on-surface">
                    {item.title}
                  </h2>
                  <p className="font-body text-body-sm leading-relaxed text-on-surface-variant">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Dark-Forest Showroom & Parts Counter Callout */}
          <div className="relative overflow-hidden rounded-2xl border border-secondary bg-[#0B1710] p-gutter-lg text-white shadow-[0_24px_60px_rgba(8,18,12,0.22)] lg:p-gutter-xl">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(165,199,106,0.16),transparent_48%)]"
            />
            <div className="relative z-10 grid grid-cols-1 items-center gap-gutter-xl lg:grid-cols-12">
              <div className="flex flex-col gap-gutter-sm lg:col-span-7">
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                  Showroom, Yard &amp; Direct Parts Desk
                </span>
                <h2 className="font-headline text-headline-md text-white lg:text-headline-lg">
                  Ready to Equip Your Crew or Fix Your Machine?
                </h2>
                <p className="max-w-xl font-body text-body-md text-white/75">
                  Browse our live online inventory by brand, request a custom
                  junkyard pull, or call our counter directly with your mower
                  model plate.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href="/shop"
                    className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-3 font-label text-label-md font-semibold text-on-accent shadow-[0_8px_22px_rgba(165,199,106,0.28)] transition-[transform,background-color] duration-150 hover:bg-accent-container active:scale-[0.98]"
                  >
                    <span>Browse Full Catalog</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/[0.06] px-5 py-3 font-label text-label-md font-semibold text-white transition-colors hover:border-accent/50 hover:bg-white/[0.1]"
                  >
                    <span>Contact Parts Counter</span>
                  </Link>
                </div>
              </div>

              <div className="flex flex-col gap-3 rounded-xl border border-white/15 bg-white/[0.05] p-gutter-lg backdrop-blur-md lg:col-span-5">
                <div className="flex items-start gap-3">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                    aria-hidden="true"
                  />
                  <span className="font-body text-sm text-white/90">
                    {settings.address}
                  </span>
                </div>
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-3 font-mono text-sm font-semibold text-accent hover:underline"
                >
                  <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">{settings.phone}</span>
                </a>
                <a
                  href={`mailto:${settings.email}`}
                  className="inline-flex items-center gap-3 break-all font-body text-sm text-white/85 hover:text-accent"
                >
                  <Mail
                    className="h-4 w-4 shrink-0 text-accent"
                    aria-hidden="true"
                  />
                  <span>{settings.email}</span>
                </a>
                <div className="flex items-start gap-3 border-t border-white/10 pt-3">
                  <Clock
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent/80"
                    aria-hidden="true"
                  />
                  <span className="font-body text-xs text-white/70">
                    {settings.hours}
                  </span>
                </div>
                <div className="flex items-center gap-2 pt-1 font-mono text-[11px] text-white/60">
                  <Truck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>Same-Day Parcel Dispatch &amp; Nationwide LTL</span>
                </div>
              </div>
            </div>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
