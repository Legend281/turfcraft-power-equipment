import Link from "next/link";
import { ArrowRight, BookOpen, ChevronRight, Clock } from "lucide-react";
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

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Maintenance & Buying Guides", path: "/guides" },
        ])}
      />

      <section className="bg-charcoal text-on-charcoal border-b border-secondary py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-gutter-md">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-gutter-xs font-body text-body-sm text-accent"
          >
            <Link href="/" className="hover:underline">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-surface">Maintenance &amp; Buying Guides</span>
          </nav>

          <div className="max-w-2xl flex flex-col gap-gutter-xs">
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-accent uppercase tracking-wider">
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>TurfCraft Technical Library</span>
            </span>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-surface">
              Maintenance &amp; Equipment Buying Guides
            </h1>
            <p className="font-body text-body-lg text-on-charcoal/90">
              Practical small-engine service checklists, crankshaft sizing
              references, and commercial mower buying guides written by our shop
              technicians.
            </p>
          </div>
        </SectionContainer>
      </section>

      <section className="py-gutter-xl lg:py-section-sm">
        <SectionContainer>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-xl">
            {guides.map((guide) => (
              <article
                key={guide.slug}
                className="group bg-surface border border-outline-variant rounded-md overflow-hidden flex flex-col hover:border-primary transition-colors"
              >
                <Link
                  href={`/guides/${guide.slug}`}
                  className="block aspect-[16/9] overflow-hidden bg-surface-container-low"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={guide.imageUrl}
                    alt={guide.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                </Link>
                <div className="p-gutter-lg flex-1 flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-gutter-sm font-label text-label-sm">
                    <span className="text-primary uppercase">
                      {guide.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-on-surface-variant">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {guide.readTime}
                    </span>
                  </div>
                  <h2 className="font-headline text-headline-sm text-on-surface group-hover:text-primary transition-colors">
                    <Link href={`/guides/${guide.slug}`}>{guide.title}</Link>
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {guide.excerpt}
                  </p>
                  <div className="pt-gutter-sm mt-auto border-t border-outline-variant flex items-center justify-between">
                    <Link
                      href={`/guides/${guide.slug}`}
                      className="inline-flex items-center gap-1 font-label text-label-md text-primary hover:underline"
                    >
                      <span>Read Full Guide</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                    <span className="font-mono text-xs text-on-surface-variant">
                      {guide.publishedAt}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
