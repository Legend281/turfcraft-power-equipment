import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  Clock,
  SlidersHorizontal,
  Wrench,
} from "lucide-react";
import { fetchStorefrontGuides } from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { SectionContainer } from "@/components/ui";

export const metadata = buildPageMetadata({
  title: "Maintenance Guides & Equipment Buying Resources",
  description:
    "Small-engine technical guides from TurfCraft Power Equipment: crankshaft measurement, 54-inch mower deck rebuilds, Hydro-Gear fluid intervals, and deck sizing.",
  path: "/guides",
});

export default async function GuidesIndexPage() {
  const guides = await fetchStorefrontGuides();
  const [leadGuide, ...otherGuides] = guides;

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Maintenance & Buying Guides", path: "/guides" },
        ])}
      />

      {/* Cinematic Technical Library Hero */}
      <section className="relative overflow-hidden border-b border-secondary bg-[#08120C] text-on-charcoal">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/banners/guides-library-hero.jpg"
          alt="Small-engine mechanic bench with digital caliper measuring a V-twin crankshaft beside OEM oil filter and spark plug"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070F0A]/86 via-[#0E2116]/54 to-[#08120C]/12"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_28%,rgba(165,199,106,0.14),transparent_48%)]"
        />

        <SectionContainer className="relative z-10 flex flex-col gap-gutter-md py-gutter-xl lg:py-section-sm">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-gutter-xs font-body text-body-sm text-accent"
          >
            <Link href="/" className="hover:underline">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-surface">Maintenance &amp; Buying Guides</span>
          </nav>

          <div className="flex max-w-2xl flex-col gap-gutter-sm">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-accent/30 bg-primary/50 px-3.5 py-1.5 backdrop-blur-md">
              <BookOpen className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span className="font-label text-[11px] uppercase tracking-[0.16em] text-accent">
                TurfCraft Technical Library
              </span>
            </div>

            <h1 className="font-display text-display-md-mobile text-surface md:text-display-md">
              Maintenance &amp; Equipment Buying Guides
            </h1>

            <p className="font-body text-body-lg text-white/80">
              Practical small-engine service checklists, crankshaft sizing
              references, deck rebuild tutorials, and commercial mower buying
              guides written by our shop technicians.
            </p>
          </div>
        </SectionContainer>
      </section>

      {/* Featured Lead Guide + Editorial Grid */}
      <section className="bg-background py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-gutter-xl">
          {leadGuide && (
            <article className="group overflow-hidden rounded-2xl border border-outline-variant bg-surface shadow-[0_14px_40px_rgba(12,26,18,0.08)] transition-colors hover:border-primary/45">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                <Link
                  href={`/guides/${leadGuide.slug}`}
                  className="relative block aspect-[16/10] overflow-hidden bg-surface-container-low lg:col-span-7 lg:aspect-auto lg:min-h-[360px]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={leadGuide.imageUrl}
                    alt={leadGuide.title}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                  <span className="absolute left-4 top-4 rounded-full border border-accent/40 bg-[#0B1710]/85 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent backdrop-blur-md">
                    Featured Guide
                  </span>
                </Link>

                <div className="flex flex-col justify-between gap-gutter-md bg-[#0D1A13] p-gutter-lg text-white lg:col-span-5 lg:p-gutter-xl">
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-accent">
                      <span className="uppercase">{leadGuide.category}</span>
                      <span className="text-white/30">·</span>
                      <span className="inline-flex items-center gap-1 text-white/75">
                        <Clock className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                        {leadGuide.readTime}
                      </span>
                    </div>

                    <h2 className="font-headline text-headline-md leading-tight text-white transition-colors group-hover:text-accent">
                      <Link href={`/guides/${leadGuide.slug}`}>
                        {leadGuide.title}
                      </Link>
                    </h2>

                    <p className="font-body text-body-md leading-relaxed text-white/75">
                      {leadGuide.excerpt}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-gutter-md">
                    <Link
                      href={`/guides/${leadGuide.slug}`}
                      className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 font-label text-label-md font-semibold text-on-accent transition-[transform,background-color] duration-150 hover:bg-accent-container active:scale-[0.98]"
                    >
                      <span>Read Full Guide</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <span className="font-mono text-xs text-white/50">
                      {leadGuide.publishedAt}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          )}

          {otherGuides.length > 0 && (
            <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2 lg:grid-cols-3">
              {otherGuides.map((guide) => (
                <article
                  key={guide.slug}
                  className="group flex flex-col overflow-hidden rounded-xl border border-outline-variant bg-surface shadow-xs transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-[0_14px_32px_rgba(12,26,18,0.08)]"
                >
                  <Link
                    href={`/guides/${guide.slug}`}
                    className="block aspect-[16/10] overflow-hidden bg-surface-container-low"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={guide.imageUrl}
                      alt={guide.title}
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col gap-gutter-sm p-gutter-lg">
                    <div className="flex items-center justify-between gap-gutter-sm font-mono text-[11.5px]">
                      <span className="rounded bg-primary-container/80 px-2 py-0.5 font-semibold uppercase text-primary">
                        {guide.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-on-surface-variant">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {guide.readTime}
                      </span>
                    </div>
                    <h2 className="font-headline text-title-lg text-on-surface transition-colors group-hover:text-primary">
                      <Link href={`/guides/${guide.slug}`}>{guide.title}</Link>
                    </h2>
                    <p className="font-body text-body-sm leading-relaxed text-on-surface-variant line-clamp-3">
                      {guide.excerpt}
                    </p>
                    <div className="mt-auto flex items-center justify-between border-t border-outline-variant/80 pt-gutter-sm">
                      <Link
                        href={`/guides/${guide.slug}`}
                        className="inline-flex items-center gap-1.5 font-label text-label-md font-semibold text-primary hover:underline"
                      >
                        <span>Read Guide</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <span className="font-mono text-[11px] text-on-surface-variant">
                        {guide.publishedAt}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Mechanic Help Strip */}
          <div className="flex flex-col justify-between gap-gutter-md rounded-2xl border border-secondary bg-[#0D1A13] p-gutter-lg text-white sm:flex-row sm:items-center lg:p-gutter-xl">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-accent/25 bg-primary/70 text-accent">
                <Wrench className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-headline text-headline-sm text-white">
                  Need a Specific Torque Spec or Part Match?
                </h2>
                <p className="mt-0.5 font-body text-body-sm text-white/75">
                  Send us your mower model &amp; serial plate or browse genuine
                  OEM replacement parts by brand.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2.5 font-label text-label-md font-semibold text-on-accent transition-[transform,background-color] duration-150 hover:bg-accent-container active:scale-[0.98]"
              >
                <span>Ask a Technician</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/[0.06] px-4 py-2.5 font-label text-label-md font-semibold text-white hover:border-accent/50"
              >
                <SlidersHorizontal className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>Shop All Parts</span>
              </Link>
            </div>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
