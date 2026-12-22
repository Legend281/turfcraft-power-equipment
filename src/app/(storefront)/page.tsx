import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  ChevronRight,
  Headphones,
  ShieldCheck,
  Truck,
} from "lucide-react";
import {
  fetchStorefrontBrands,
  fetchStorefrontProducts,
} from "@/lib/data/catalog-repository";
import { getEffectivePriceCents } from "@/lib/data/dev-storefront";
import { formatMoney } from "@/lib/utils";
import { ProductImage, SectionContainer } from "@/components/ui";
import { ProductCard } from "@/components/storefront/product-card";
import { HomePartsFinder } from "@/components/storefront/home-parts-finder";
import { HomeHeroSlider } from "@/components/storefront/home-hero-slider";
import { HomeScrollMotion } from "@/components/storefront/home-scroll-motion";
import { NewsletterBand } from "@/components/storefront/newsletter-band";
import { AddKitButton } from "@/components/storefront/add-kit-button";

const QUICK_SUBCATEGORIES = [
  { label: "Deck Kits & Blades", href: "/categories/blades-spindles" },
  { label: "Kevlar Belts & Pulleys", href: "/categories/belts-pulleys" },
  { label: "Crate Engines", href: "/categories/replacement-engines" },
  { label: "Filters & Tune-Up", href: "/categories/filters-tune-up" },
  { label: "Hydro-Gear & Drive", href: "/categories/drivetrain-transaxles" },
  { label: "Mower Junkyard", href: "/junkyard", highlight: true },
];

export default async function HomePage() {
  const [allProducts, allBrands] = await Promise.all([
    fetchStorefrontProducts(),
    fetchStorefrontBrands(),
  ]);
  const featuredCandidates = allProducts.filter((p) => p.isFeatured);
  const popularEquipment = (
    featuredCandidates.length >= 4 ? featuredCandidates : allProducts
  ).slice(0, 4);
  const featuredKit =
    allProducts.find((p) => p.slug === "cub-cadet-54-deck-rebuild-kit-918-04822b") ??
    allProducts[0]!;
  const featuredBrands = allBrands.filter((b) => b.isFeatured).slice(0, 12);

  return (
    <HomeScrollMotion>
      {/* CHAPTER 1: Story-Driven 3-Slide Hero + Hero Search Bar + Proof Strip */}
      <HomeHeroSlider />

      {/* CHAPTER 2: Shop by Category — Asymmetric Full-Bleed Bento */}
      <section
        id="categories"
        className="py-section-sm lg:py-section-lg bg-surface border-b border-outline-variant"
      >
        <SectionContainer>
          <div
            data-gsap="heading"
            className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-xl"
          >
            <div>
              <h2 className="font-headline text-headline-lg text-on-surface">
                Shop by Department
              </h2>
              <p className="font-body text-body-md text-on-surface-variant mt-gutter-xs">
                New &amp; certified used mowers, genuine new &amp; tested used
                parts, and our salvage junkyard—organized by brand.
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-primary hover:text-secondary"
            >
              <span>Shop All Catalog</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Gapless Asymmetric 5-Department Bento Grid (Matches Client's Exact 5 Departments) */}
          <div
            data-gsap="bento-grid"
            className="grid grid-cols-1 lg:grid-cols-12 grid-flow-dense gap-gutter-md"
          >
            {/* 1. NEW MOWERS (Flagship Large Tile) */}
            <Link
              href="/new-mowers"
              data-gsap="bento-tile"
              className="group relative lg:col-span-6 min-h-[320px] lg:min-h-[440px] rounded overflow-hidden border border-outline-variant bg-charcoal flex items-end"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/products/zero-turn-commercial.jpg"
                alt="Brand-New Zero-Turn, Riding & Walk-Behind Lawn Mowers"
                className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-charcoal/95 via-charcoal/35 to-transparent"
              />
              <div className="relative z-10 w-full p-gutter-lg lg:p-gutter-xl flex items-end justify-between gap-gutter-md">
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-mono-sm text-accent uppercase">
                    24 Mower Brands · Full PDI Included
                  </span>
                  <h3 className="font-display text-headline-lg text-surface">
                    New Mowers
                  </h3>
                  <p className="font-body text-body-md text-on-charcoal/90 max-w-sm">
                    Pick your brand to browse factory-new zero-turns, riding
                    lawn tractors, and walk-behinds.
                  </p>
                </div>
                <span className="w-10 h-10 rounded bg-accent text-on-accent flex items-center justify-center shrink-0 group-hover:translate-x-1 transition-transform duration-state-change">
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </span>
              </div>
            </Link>

            {/* Right 2×2 Grid for Departments 2–5 */}
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 grid-flow-dense gap-gutter-md">
              {/* 2. USED MOWERS */}
              <Link
                href="/used-mowers"
                data-gsap="bento-tile"
                className="group relative min-h-[212px] rounded overflow-hidden border border-outline-variant bg-charcoal flex items-end"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/banners/used-fleet-hero-lot.jpg"
                  alt="42-Point Shop-Certified Used Mowers"
                  className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-charcoal/95 via-charcoal/45 to-charcoal/10"
                />
                <div className="relative z-10 w-full p-gutter-md flex items-end justify-between gap-gutter-sm">
                  <div>
                    <span className="font-mono text-mono-sm text-accent uppercase">
                      42-Pt Inspected · 90-Day Warranty
                    </span>
                    <h3 className="font-headline text-title-lg text-surface mt-0.5">
                      Used Mowers
                    </h3>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-accent group-hover:translate-x-1 transition-transform shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </Link>

              {/* 3. NEW PARTS */}
              <Link
                href="/new-parts"
                data-gsap="bento-tile"
                className="group relative min-h-[212px] rounded overflow-hidden border border-outline-variant bg-charcoal flex items-end"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/products/vtwin-crate-engine.jpg"
                  alt="Brand-New OEM Replacement Parts & Crate Engines"
                  className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-charcoal/95 via-charcoal/45 to-charcoal/10"
                />
                <div className="relative z-10 w-full p-gutter-md flex items-end justify-between gap-gutter-sm">
                  <div>
                    <span className="font-mono text-mono-sm text-accent uppercase">
                      26 Brands · Same-Day Dispatch
                    </span>
                    <h3 className="font-headline text-title-lg text-surface mt-0.5">
                      New Parts
                    </h3>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-accent group-hover:translate-x-1 transition-transform shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </Link>

              {/* 4. USED PARTS */}
              <Link
                href="/used-parts"
                data-gsap="bento-tile"
                className="group relative min-h-[212px] rounded overflow-hidden border border-outline-variant bg-charcoal flex items-end"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/banners/used-parts-hero-bench.jpg"
                  alt="Shop-Tested Used OEM Transaxles, Engines & Spindles"
                  className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-charcoal/95 via-charcoal/45 to-transparent"
                />
                <div className="relative z-10 w-full p-gutter-md flex items-end justify-between gap-gutter-sm">
                  <div>
                    <span className="font-mono text-mono-sm text-accent uppercase">
                      Bench-Tested · Save 40%–65%
                    </span>
                    <h3 className="font-headline text-title-lg text-surface mt-0.5">
                      Used Parts
                    </h3>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-accent group-hover:translate-x-1 transition-transform shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </Link>

              {/* 5. JUNKYARD */}
              <Link
                href="/junkyard"
                data-gsap="bento-tile"
                className="group relative min-h-[212px] rounded overflow-hidden border border-outline-variant bg-charcoal flex items-end"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/banners/junkyard-hero-yard.jpg"
                  alt="Mower Junkyard & Salvage Donor Machines"
                  className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-charcoal/95 via-charcoal/45 to-transparent"
                />
                <div className="relative z-10 w-full p-gutter-md flex items-end justify-between gap-gutter-sm">
                  <div>
                    <span className="font-mono text-mono-sm text-accent uppercase">
                      Donor Machines &amp; Custom Pulls
                    </span>
                    <h3 className="font-headline text-title-lg text-surface mt-0.5">
                      Junkyard
                    </h3>
                  </div>
                  <ArrowRight
                    className="w-4 h-4 text-accent group-hover:translate-x-1 transition-transform shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            </div>
          </div>

          <div className="mt-gutter-xl pt-gutter-lg border-t border-outline-variant grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-md">
            {QUICK_SUBCATEGORIES.map((sub) => (
              <Link
                key={sub.label}
                href={sub.href}
                className={`flex items-center justify-between py-2 px-gutter-sm rounded hover:bg-surface-container-low font-label text-label-md transition-colors ${
                  sub.highlight
                    ? "text-primary"
                    : "text-on-surface hover:text-primary"
                }`}
              >
                <span>{sub.label}</span>
                <ChevronRight
                  className={`w-4 h-4 ${
                    sub.highlight ? "text-primary" : "text-on-surface-variant"
                  }`}
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </SectionContainer>
      </section>

      {/* CHAPTER 3: Featured Mowers & Engines Showroom */}
      <section
        id="equipment"
        className="py-section-sm lg:py-section-lg bg-background"
      >
        <SectionContainer>
          <div
            data-gsap="heading"
            className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-xl"
          >
            <h2 className="font-headline text-headline-lg text-on-surface">
              Popular Mowers &amp; Engines
            </h2>
            <Link
              href="/shop"
              className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-primary hover:text-secondary"
            >
              <span>Shop All Equipment</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div
            data-gsap="product-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch"
          >
            {popularEquipment.map((product) => (
              <div key={product.id} data-gsap="product-card" className="h-full">
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </SectionContainer>
      </section>

      {/* CHAPTER 4: Authoritative OEM Parts Finder Workbench (Single Dedicated Parts Showcase) */}
      <HomePartsFinder />

      {/* CHAPTER 5: Authorized Manufacturers Architectural Matrix */}
      <section
        id="brands"
        className="py-section-sm lg:py-section-lg bg-surface border-b border-outline-variant"
      >
        <SectionContainer>
          <div
            data-gsap="heading"
            className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-xl"
          >
            <div>
              <h2 className="font-headline text-headline-lg text-on-surface">
                Authorized Manufacturers
              </h2>
              <p className="font-body text-body-md text-on-surface-variant mt-gutter-xs">
                Factory-direct equipment and OEM components across leading
                commercial and residential turf brands.
              </p>
            </div>
            <Link
              href="/brands"
              className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-primary hover:text-secondary"
            >
              <span>Full Brand Directory (A–Z)</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div
            data-gsap="brand-grid"
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 border-t border-l border-outline-variant"
          >
            {featuredBrands.map((brand) => (
              <Link
                key={brand.slug}
                href={`/brands/${brand.slug}`}
                data-gsap="brand-tile"
                className="group p-gutter-md border-r border-b border-outline-variant bg-surface hover:bg-primary hover:border-primary flex flex-col justify-between gap-gutter-sm transition-colors duration-state-change ease-state-change"
              >
                <div className="flex items-start justify-between gap-gutter-xs">
                  <span className="font-headline text-title-md text-on-surface group-hover:text-surface transition-colors">
                    {brand.name}
                  </span>
                  <ArrowUpRight
                    className="w-4 h-4 text-on-surface-variant group-hover:text-accent group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                    aria-hidden="true"
                  />
                </div>
                <span className="font-body text-body-sm text-on-surface-variant group-hover:text-on-primary/85 transition-colors">
                  {brand.tagline}
                </span>
              </Link>
            ))}
          </div>
        </SectionContainer>
      </section>

      {/* CHAPTER 6: Fleet Deals, Featured Kit & Shop Field Guides */}
      <section
        id="seasonal"
        className="py-section-sm lg:py-section-lg bg-background"
      >
        <SectionContainer className="flex flex-col gap-section-sm">
          {/* Best-Selling Kit + Seasonal Fleet Offer + Guarantees */}
          <div
            data-gsap="stagger-group"
            className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch"
          >
            <div
              data-gsap="stagger-item"
              className="group lg:col-span-5 bg-surface border border-outline-variant rounded overflow-hidden flex flex-col justify-between hover:border-primary/60 transition-colors"
            >
              <div>
                <Link
                  href={`/products/${featuredKit.slug}`}
                  className="block aspect-[4/3] bg-surface-container-low border-b border-outline-variant overflow-hidden"
                >
                  <ProductImage
                    src={featuredKit.imageUrl}
                    alt={featuredKit.name}
                    label="54-Inch Complete Deck Rebuild Kit"
                    mpn={featuredKit.mpn}
                    categoryHint="part"
                    className="group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                </Link>
                <div className="p-gutter-lg flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-label text-label-sm text-primary uppercase">
                      Featured Overhaul Kit
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface-variant">
                      MPN: {featuredKit.mpn}
                    </span>
                  </div>
                  <h3 className="font-headline text-headline-sm text-on-surface">
                    <Link
                      href={`/products/${featuredKit.slug}`}
                      className="hover:text-primary"
                    >
                      {featuredKit.name}
                    </Link>
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant mt-gutter-xs">
                    Everything required to eliminate deck vibration and restore
                    factory cut quality in one afternoon.
                  </p>
                </div>
              </div>
              <div className="px-gutter-lg pb-gutter-lg pt-gutter-sm flex items-center justify-between border-t border-outline-variant">
                <div className="flex flex-col">
                  <span className="font-title text-title-lg text-on-surface tabular-nums">
                    {formatMoney(getEffectivePriceCents(featuredKit))}
                  </span>
                  <span className="font-body text-body-sm text-success">
                    {featuredKit.shippingNote}
                  </span>
                </div>
                <AddKitButton productId={featuredKit.id} />
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
              <div
                data-gsap="stagger-item"
                className="flex-1 bg-primary text-on-primary rounded p-gutter-lg lg:p-gutter-xl flex flex-col justify-between gap-gutter-lg border border-secondary"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <span className="font-label text-label-sm text-accent uppercase">
                    Seasonal Fleet Offer · Certified Used &amp; New Deals
                  </span>
                  <h3 className="font-headline text-headline-md lg:text-headline-lg text-surface text-balance">
                    Save on Commercial Zero-Turn Mowers + Free First-Service
                    Filter Kit
                  </h3>
                  <p className="font-body text-body-md text-on-primary/90 max-w-prose">
                    Equip your crew or property for the season. Every qualifying
                    zero-turn ships pre-inspected with engine oil, hydro filter,
                    and spare air filter included.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-md border-t border-surface/15">
                  <div className="flex flex-wrap items-center gap-gutter-md font-mono text-mono-sm text-accent">
                    <span>· Free First-Service Kit</span>
                    <span>· Full 42-Point Shop PDI</span>
                  </div>
                  <Link
                    href="/used-mowers"
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 bg-accent text-on-accent font-label text-label-lg rounded hover:bg-accent-container active:scale-[0.97] transition-[transform,background-color] duration-state-change ease-state-change"
                  >
                    <span>Browse Used Mowers</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div
                data-gsap="stagger-item"
                className="bg-surface border border-outline-variant rounded p-gutter-lg grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg"
              >
                <div className="flex items-start gap-gutter-md">
                  <BadgeCheck
                    className="w-6 h-6 text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <h4 className="font-title text-title-sm text-on-surface">
                      Authorized OEM Dealer
                    </h4>
                    <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs">
                      Genuine factory parts and manufacturer warranties on every
                      machine.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-gutter-md">
                  <Truck
                    className="w-6 h-6 text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <h4 className="font-title text-title-sm text-on-surface">
                      Same-Day Parts Dispatch
                    </h4>
                    <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs">
                      In-stock parts ordered by 3 PM EST ship the same business
                      day.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-gutter-md">
                  <Headphones
                    className="w-6 h-6 text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <h4 className="font-title text-title-sm text-on-surface">
                      Small-Engine Specialists
                    </h4>
                    <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs">
                      Verify crankshaft specs and deck fitment with real shop
                      mechanics.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-gutter-md">
                  <ShieldCheck
                    className="w-6 h-6 text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <h4 className="font-title text-title-sm text-on-surface">
                      30-Day Part Returns
                    </h4>
                    <p className="font-body text-body-sm text-on-surface-variant mt-gutter-xs">
                      Straightforward returns on uninstalled OEM parts and
                      accessories.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Mechanic Field Notes (Clean 2-Up Editorial Strip) */}
          <div id="guides" className="pt-gutter-md border-t border-outline-variant">
            <div
              data-gsap="heading"
              className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-lg"
            >
              <h2 className="font-headline text-headline-md text-on-surface">
                Maintenance Guides &amp; Field Notes
              </h2>
              <Link
                href="/guides"
                className="inline-flex items-center gap-gutter-xs font-label text-label-md text-primary hover:text-secondary"
              >
                <span>View All Guides</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div
              data-gsap="stagger-group"
              className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg"
            >
              <Link
                href="/guides/hydrostatic-transaxle-oil-and-filter-service-interval"
                data-gsap="stagger-item"
                className="group grid grid-cols-1 sm:grid-cols-12 border border-outline-variant rounded overflow-hidden bg-surface hover:border-primary/60 transition-colors"
              >
                <div className="sm:col-span-5 aspect-[16/10] sm:aspect-auto bg-surface-container-low overflow-hidden">
                  <ProductImage
                    src="/images/banners/guide-oil-service.jpg"
                    alt="Hydrostatic Transaxle Oil and Filter Service Guide"
                    label="Engine Service"
                    categoryHint="engine"
                    className="group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                </div>
                <div className="sm:col-span-7 p-gutter-md flex flex-col justify-center gap-1.5">
                  <span className="font-label text-label-sm text-primary uppercase">
                    Engine &amp; Hydro · 4 min read
                  </span>
                  <h3 className="font-headline text-title-lg text-on-surface group-hover:text-primary transition-colors">
                    Hydro-Gear Oil &amp; Filter Service Intervals for Commercial
                    Zero-Turns
                  </h3>
                  <p className="font-body text-body-sm text-on-surface-variant line-clamp-2">
                    Exact break-in intervals, 20W-50 synthetic fluid specs, and
                    air-purge procedures for ZT-2800 through ZT-5400 drives.
                  </p>
                </div>
              </Link>

              <Link
                href="/guides/complete-54-inch-mower-deck-rebuild-checklist"
                data-gsap="stagger-item"
                className="group grid grid-cols-1 sm:grid-cols-12 border border-outline-variant rounded overflow-hidden bg-surface hover:border-primary/60 transition-colors"
              >
                <div className="sm:col-span-5 aspect-[16/10] sm:aspect-auto bg-surface-container-low overflow-hidden">
                  <ProductImage
                    src="/images/products/high-lift-blades.jpg"
                    alt="54-Inch Mower Deck Rebuild Guide"
                    label="Deck Care"
                    categoryHint="part"
                    className="group-hover:scale-105 transition-transform duration-700 ease-out"
                  />
                </div>
                <div className="sm:col-span-7 p-gutter-md flex flex-col justify-center gap-1.5">
                  <span className="font-label text-label-sm text-primary uppercase">
                    Deck Care · 5 min read
                  </span>
                  <h3 className="font-headline text-title-lg text-on-surface group-hover:text-primary transition-colors">
                    Complete 54-Inch Deck Rebuild Guide: Spindles, Blades &amp;
                    Kevlar Belts
                  </h3>
                  <p className="font-body text-body-sm text-on-surface-variant line-clamp-2">
                    Stop deck vibration and scalping in one afternoon with
                    proper blade torque, bearing inspection, and leveling specs.
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </SectionContainer>
      </section>

      <NewsletterBand />
    </HomeScrollMotion>
  );
}
