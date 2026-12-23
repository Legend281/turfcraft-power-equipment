import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { fetchStorefrontFaqs } from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
} from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { SectionContainer } from "@/components/ui";
import { FaqAccordionClient } from "@/components/storefront/faq-accordion-client";

export const metadata = buildPageMetadata({
  title: "Frequently Asked Questions (FAQ)",
  description:
    "Answers on OEM mower part fitment, LTL freight delivery, 42-point used mower certification, 90-day warranties, and returns at TurfCraft Power Equipment.",
  path: "/faq",
});

export default async function FaqPage() {
  const faqs = await fetchStorefrontFaqs();

  return (
    <>
      <JsonLd
        data={buildFaqSchema(
          faqs.map((f) => ({ question: f.question, answer: f.answer }))
        )}
      />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "FAQ", path: "/faq" },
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
            <span className="text-surface">Frequently Asked Questions</span>
          </nav>
          <div className="max-w-2xl flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-accent uppercase tracking-wider">
              Parts, Freight &amp; Warranty Answers
            </span>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-surface">
              Frequently Asked Questions
            </h1>
            <p className="font-body text-body-lg text-on-charcoal/90">
              Straight answers on OEM compatibility, crated freight shipping,
              certified used equipment guarantees, and return policies.
            </p>
          </div>
        </SectionContainer>
      </section>

      <section className="py-gutter-xl lg:py-section-sm">
        <SectionContainer className="max-w-4xl flex flex-col gap-gutter-xl">
          <FaqAccordionClient faqs={faqs} />

          <div className="bg-primary text-on-primary border border-secondary rounded-md p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div>
              <h2 className="font-headline text-headline-sm text-surface">
                Still Have a Technical Question?
              </h2>
              <p className="font-body text-body-sm text-on-charcoal mt-0.5">
                Send us your mower model plate or OEM part number and our team
                will help.
              </p>
            </div>
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 px-gutter-lg py-2.5 bg-accent text-on-accent rounded font-label text-label-md hover:bg-accent-container shrink-0 self-start sm:self-auto"
            >
              <span>Contact Parts Counter</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
