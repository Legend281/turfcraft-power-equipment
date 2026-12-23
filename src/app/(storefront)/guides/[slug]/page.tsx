import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, Clock } from "lucide-react";
import { DEV_GUIDES } from "@/lib/data/dev-content";
import {
  fetchStorefrontGuideBySlug,
  fetchStorefrontGuides,
} from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildArticleSchema,
  buildBreadcrumbSchema,
} from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { SectionContainer } from "@/components/ui";

interface GuidePageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return DEV_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: GuidePageProps): Promise<Metadata> {
  const { slug } = await params;
  const guide = await fetchStorefrontGuideBySlug(slug);
  if (!guide) {
    return buildPageMetadata({
      title: "Guide Not Found",
      description: "Maintenance and buying guides from TurfCraft Power Equipment.",
      path: `/guides/${slug}`,
      noIndex: true,
    });
  }
  return buildPageMetadata({
    title: guide.title,
    description: guide.excerpt,
    path: `/guides/${guide.slug}`,
    ogImage: guide.imageUrl,
  });
}

export default async function GuideDetailPage({ params }: GuidePageProps) {
  const { slug } = await params;
  const [guide, allGuides] = await Promise.all([
    fetchStorefrontGuideBySlug(slug),
    fetchStorefrontGuides(),
  ]);
  if (!guide) notFound();

  const relatedGuides = allGuides.filter((g) => g.slug !== guide.slug).slice(
    0,
    2
  );

  return (
    <>
      <JsonLd
        data={buildArticleSchema({
          title: guide.title,
          description: guide.excerpt,
          slug: guide.slug,
          publishedAt: guide.publishedAt,
          imageUrl: guide.imageUrl,
          authorName: guide.authorName,
        })}
      />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Guides", path: "/guides" },
          { name: guide.title, path: `/guides/${guide.slug}` },
        ])}
      />

      <article>
        {/* Editorial Hero */}
        <section className="relative overflow-hidden bg-charcoal text-on-charcoal border-b border-secondary">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={guide.imageUrl}
            alt={guide.title}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0B1710]/96 via-[#0F2418]/85 to-[#0F2418]/45"
          />
          <SectionContainer className="relative z-10 py-gutter-xl lg:py-section-sm flex flex-col gap-gutter-md">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-gutter-xs font-body text-body-sm text-accent"
            >
              <Link href="/" className="hover:underline">
                Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <Link href="/guides" className="hover:underline">
                Guides
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-surface">{guide.category}</span>
            </nav>

            <div className="max-w-3xl flex flex-col gap-gutter-sm">
              <div className="flex flex-wrap items-center gap-gutter-md font-label text-label-sm text-accent uppercase">
                <span>{guide.category}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {guide.readTime}
                </span>
                <span>·</span>
                <span>{guide.authorName}</span>
              </div>
              <h1 className="font-display text-display-md-mobile md:text-display-md text-surface">
                {guide.title}
              </h1>
              <p className="font-body text-body-lg text-on-charcoal/90">
                {guide.excerpt}
              </p>
            </div>
          </SectionContainer>
        </section>

        {/* Body */}
        <section className="py-gutter-xl lg:py-section-sm">
          <SectionContainer className="max-w-4xl flex flex-col gap-gutter-xl">
            <div className="bg-surface border border-outline-variant rounded-md p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-xl">
              {guide.sections.map((sec) => (
                <div key={sec.heading} className="flex flex-col gap-gutter-sm">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    {sec.heading}
                  </h2>
                  <p className="font-body text-body-lg text-on-surface-variant leading-relaxed">
                    {sec.body}
                  </p>
                  {sec.bullets && (
                    <ul className="flex flex-col gap-2 pt-1">
                      {sec.bullets.map((b) => (
                        <li
                          key={b}
                          className="flex items-start gap-gutter-sm font-body text-body-md text-on-surface"
                        >
                          <CheckCircle2
                            className="w-4 h-4 text-primary shrink-0 mt-1"
                            aria-hidden="true"
                          />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}

              {/* Action CTA */}
              <div className="pt-gutter-lg border-t border-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
                <Link
                  href="/guides"
                  className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface-variant hover:text-primary"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>All Maintenance Guides</span>
                </Link>
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <Link
                    href={guide.relatedCategoryHref}
                    className="inline-flex items-center gap-1.5 px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                  >
                    <span>{guide.relatedCategoryLabel}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/contact"
                    className="px-gutter-lg py-2.5 bg-surface-container-low border border-outline-variant rounded font-label text-label-md text-on-surface hover:border-primary"
                  >
                    Ask a Technician
                  </Link>
                </div>
              </div>
            </div>

            {/* More Guides */}
            <div className="flex flex-col gap-gutter-md">
              <h2 className="font-headline text-title-lg text-on-surface">
                More Service &amp; Buying Guides
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                {relatedGuides.map((rel) => (
                  <Link
                    key={rel.slug}
                    href={`/guides/${rel.slug}`}
                    className="group bg-surface border border-outline-variant rounded p-gutter-md hover:border-primary transition-colors flex flex-col gap-1"
                  >
                    <span className="font-label text-label-sm text-primary uppercase">
                      {rel.category} · {rel.readTime}
                    </span>
                    <span className="font-title text-title-md text-on-surface group-hover:text-primary">
                      {rel.title}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </SectionContainer>
        </section>
      </article>
    </>
  );
}
