import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight, Clock, Mail, MapPin, Phone, Truck } from "lucide-react";
import { fetchStoreSettings } from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { SectionContainer } from "@/components/ui";
import { ContactFormClient } from "@/components/storefront/contact-form-client";

export const metadata = buildPageMetadata({
  title: "Contact Us & Parts Counter",
  description:
    "Reach TurfCraft Power Equipment for mower availability, LTL freight quotes, used fleet trade-ins, and OEM replacement part lookups.",
  path: "/contact",
});

export default async function ContactPage() {
  const settings = await fetchStoreSettings();

  return (
    <>
      {/* Dark Dealership Header */}
      <section className="relative overflow-hidden bg-charcoal text-on-charcoal border-b border-secondary">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/banners/contact-parts-desk-hero.jpg"
          alt="TurfCraft Power Equipment parts counter and warehouse"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1710]/96 via-[#0F2418]/85 to-[#0F2418]/45"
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
            <span className="text-surface">Contact Us</span>
          </nav>

          <div className="max-w-2xl flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-accent uppercase tracking-wider">
              Direct Dealership &amp; Parts Desk Support
            </span>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-surface">
              Contact {settings.legalName}
            </h1>
            <p className="font-body text-body-lg text-on-charcoal/90">
              Need help identifying a part number, checking mower availability,
              getting an LTL freight quote, or valuing a fleet trade-in? Talk
              directly to our small-engine counter.
            </p>
          </div>
        </SectionContainer>
      </section>

      {/* Contact Details + Inquiry Form */}
      <section className="py-gutter-xl lg:py-section-sm">
        <SectionContainer>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
            {/* Left Info Cards */}
            <div className="lg:col-span-5 flex flex-col gap-gutter-md">
              <div className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
                <h2 className="font-headline text-headline-sm text-on-surface border-b border-outline-variant pb-gutter-sm">
                  Showroom &amp; Parts Counter
                </h2>

                <div className="flex items-start gap-gutter-md">
                  <div className="w-10 h-10 rounded bg-primary-container text-primary flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Phone &amp; Counter Desk
                    </span>
                    <p className="font-title text-title-md text-on-surface tabular-nums">
                      {settings.phone}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-gutter-md">
                  <div className="w-10 h-10 rounded bg-primary-container text-primary flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Email Support
                    </span>
                    <p className="font-title text-title-md text-on-surface break-all">
                      {settings.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-gutter-md">
                  <div className="w-10 h-10 rounded bg-primary-container text-primary flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Storefront &amp; Pickup Yard
                    </span>
                    <p className="font-body text-body-md text-on-surface">
                      {settings.address}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-gutter-md">
                  <div className="w-10 h-10 rounded bg-primary-container text-primary flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Operating Hours
                    </span>
                    <p className="font-body text-body-md text-on-surface">
                      {settings.hours}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-primary text-on-primary border border-secondary rounded-md p-gutter-lg flex items-start gap-gutter-md">
                <Truck
                  className="w-6 h-6 text-accent shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-1">
                  <h3 className="font-title text-title-md text-surface">
                    Same-Day Parts Dispatch &amp; LTL Freight
                  </h3>
                  <p className="font-body text-body-sm text-on-charcoal">
                    In-stock replacement parts ordered by 3:00 PM EST ship same
                    business day. Whole mowers and crate engines ship insured
                    via LTL liftgate freight or are prepped for local pickup.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Interactive Inquiry Form */}
            <div className="lg:col-span-7 bg-surface border border-outline-variant rounded-md p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-md">
              <div className="border-b border-outline-variant pb-gutter-sm">
                <span className="font-label text-label-sm text-primary uppercase">
                  Need Help Finding a Part or Mower?
                </span>
                <h2 className="font-headline text-headline-md text-on-surface mt-0.5">
                  Message Our Small-Engine Parts Desk
                </h2>
              </div>

              <Suspense
                fallback={
                  <div className="py-gutter-lg font-body text-body-md text-on-surface-variant">
                    Loading contact form...
                  </div>
                }
              >
                <ContactFormClient />
              </Suspense>
            </div>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
