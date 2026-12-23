import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { STORE_SETTINGS } from "@/lib/data/dev-storefront";
import { fetchStoreSettings } from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { SectionContainer } from "@/components/ui";

export const metadata = buildPageMetadata({
  title: "Terms & Conditions",
  description: `Sales, fitment verification, freight delivery, and warranty terms for ${STORE_SETTINGS.legalName}.`,
  path: "/terms",
});

export default async function TermsPage() {
  const settings = await fetchStoreSettings();

  return (
    <>
      <section className="bg-charcoal text-on-charcoal border-b border-secondary py-gutter-xl">
        <SectionContainer className="flex flex-col gap-gutter-sm">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-gutter-xs font-body text-body-sm text-accent"
          >
            <Link href="/" className="hover:underline">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-surface">Terms &amp; Conditions</span>
          </nav>
          <h1 className="font-display text-display-md-mobile md:text-display-md text-surface">
            Terms &amp; Conditions
          </h1>
          <p className="font-body text-body-sm text-on-charcoal/80">
            Last Updated: April 2026 · {settings.legalName}
          </p>
        </SectionContainer>
      </section>

      <section className="py-gutter-xl lg:py-section-sm">
        <SectionContainer className="max-w-4xl">
          <div className="bg-surface border border-outline-variant rounded-md p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg font-body text-body-md text-on-surface-variant leading-relaxed">
            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-sm text-on-surface">
                1. Order Verification &amp; Payment Confirmation
              </h2>
              <p>
                Orders placed through {settings.legalName} are confirmed
                only after verified server-side payment authorization and
                inventory allocation. We reserve the right to cancel and refund
                orders affected by simultaneous one-of-one used equipment sales
                or pricing errors.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-sm text-on-surface">
                2. Part Compatibility &amp; Engine Installation
              </h2>
              <p>
                Customers are responsible for confirming OEM part numbers,
                crankshaft dimensions, and electrical plug specs prior to
                installation. If you are uncertain about fitment, contact our
                parts counter before installing or fueling an engine or
                component.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-sm text-on-surface">
                3. Freight Delivery &amp; Inspection
              </h2>
              <p>
                For LTL freight shipments (whole mowers and crate engines),
                visible transit damage must be documented on the carrier&apos;s
                Bill of Lading at the time of delivery so an insured freight
                claim can be processed promptly.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-sm text-on-surface">
                4. Warranties
              </h2>
              <p>
                Brand-new mowers, crate engines, and OEM parts carry their
                respective manufacturer warranties. Certified Used Fleet
                machines carry our 90-day dealership powertrain guarantee unless
                explicitly noted otherwise on the listing.
              </p>
            </section>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
