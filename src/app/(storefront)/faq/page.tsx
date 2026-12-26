import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  Clock,
  HelpCircle,
  Mail,
  Phone,
  Truck,
} from "lucide-react";
import {
  fetchStorefrontFaqs,
  fetchStoreSettings,
} from "@/lib/data/catalog-repository";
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
  const [faqs, settings] = await Promise.all([
    fetchStorefrontFaqs(),
    fetchStoreSettings(),
  ]);
  const phoneHref = `tel:${settings.phone.replace(/[^+\d]/g, "")}`;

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

      {/* Cinematic OEM Parts Wall FAQ Hero */}
      <section className="relative overflow-hidden border-b border-secondary bg-[#08120C] text-on-charcoal">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/banners/faq-counter-hero.jpg"
          alt="Organized OEM mower parts wall with Kevlar belts, forged steel blades, and filters"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070F0A]/86 via-[#0E2116]/54 to-[#08120C]/14"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_25%,rgba(165,199,106,0.14),transparent_48%)]"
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
            <span className="text-surface">FAQ</span>
          </nav>

          <div className="flex max-w-2xl flex-col gap-gutter-sm">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-accent/30 bg-primary/50 px-3.5 py-1.5 backdrop-blur-md">
              <HelpCircle className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span className="font-label text-[11px] uppercase tracking-[0.16em] text-accent">
                Parts, Freight &amp; Warranty Help Center
              </span>
            </div>

            <h1 className="font-display text-display-md-mobile text-surface md:text-display-md">
              Frequently Asked Questions
            </h1>

            <p className="font-body text-body-lg text-white/80">
              Straight answers on OEM compatibility, insured LTL liftgate
              delivery, 42-point certified used equipment guarantees, and
              30-day part returns.
            </p>
          </div>
        </SectionContainer>
      </section>

      {/* Two-Column FAQ Workspace */}
      <section className="bg-background py-gutter-xl lg:py-section-sm">
        <SectionContainer>
          <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
            {/* Left Accordion & Search */}
            <div className="lg:col-span-8">
              <FaqAccordionClient faqs={faqs} />
            </div>

            {/* Right Sticky Support & Resource Rail */}
            <aside className="flex flex-col gap-gutter-md lg:sticky lg:top-28 lg:col-span-4">
              <div className="overflow-hidden rounded-xl border border-secondary bg-[#0D1A13] p-gutter-lg text-white shadow-sm">
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                  Direct Parts Counter
                </span>
                <h2 className="mt-1 font-headline text-headline-sm text-white">
                  Still Have a Question?
                </h2>
                <p className="mt-1.5 font-body text-body-sm text-white/75">
                  Have your mower model plate or OEM part number handy? Our
                  small-engine technicians can verify fitment fast.
                </p>

                <div className="mt-gutter-md flex flex-col gap-2.5 border-t border-white/10 pt-gutter-md text-sm">
                  <a
                    href={phoneHref}
                    className="inline-flex items-center gap-2.5 font-title text-white transition-colors hover:text-accent"
                  >
                    <Phone
                      className="h-4 w-4 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                    <span className="tabular-nums">{settings.phone}</span>
                  </a>
                  <a
                    href={`mailto:${settings.email}`}
                    className="inline-flex items-center gap-2.5 break-all font-body text-white/85 transition-colors hover:text-accent"
                  >
                    <Mail
                      className="h-4 w-4 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                    <span>{settings.email}</span>
                  </a>
                  <div className="inline-flex items-start gap-2.5 font-body text-xs text-white/65">
                    <Clock
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent/80"
                      aria-hidden="true"
                    />
                    <span>{settings.hours}</span>
                  </div>
                </div>

                <Link
                  href="/contact"
                  className="mt-gutter-md inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 font-label text-label-md font-semibold text-on-accent transition-[transform,background-color] duration-150 hover:bg-accent-container active:scale-[0.98]"
                >
                  <span>Contact Parts Counter</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="rounded-xl border border-outline-variant bg-surface p-gutter-lg shadow-xs">
                <h3 className="border-b border-outline-variant pb-2.5 font-title text-title-md text-on-surface">
                  Helpful Resources
                </h3>
                <div className="mt-3 flex flex-col gap-2">
                  <Link
                    href="/shipping-returns"
                    className="flex items-center justify-between rounded-lg border border-outline-variant/80 bg-surface-container-low/60 px-3.5 py-2.5 font-label text-label-md text-on-surface transition-colors hover:border-primary/45 hover:text-primary"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Truck className="h-4 w-4 text-primary" aria-hidden="true" />
                      Shipping, Freight &amp; Returns
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/order-tracking"
                    className="flex items-center justify-between rounded-lg border border-outline-variant/80 bg-surface-container-low/60 px-3.5 py-2.5 font-label text-label-md text-on-surface transition-colors hover:border-primary/45 hover:text-primary"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
                      Track an Existing Order
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/guides"
                    className="flex items-center justify-between rounded-lg border border-outline-variant/80 bg-surface-container-low/60 px-3.5 py-2.5 font-label text-label-md text-on-surface transition-colors hover:border-primary/45 hover:text-primary"
                  >
                    <span className="inline-flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
                      Maintenance &amp; Buying Guides
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
