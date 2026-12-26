import Link from "next/link";
import {
  ChevronRight,
  Clock,
  MapPin,
  Package,
  RotateCcw,
  Truck,
} from "lucide-react";
import { fetchStoreSettings } from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { SectionContainer } from "@/components/ui";

export const metadata = buildPageMetadata({
  title: "Shipping, LTL Freight & Return Policy",
  description:
    "Same-day parcel dispatch, insured LTL liftgate mower freight, showroom pickup, and 30-day OEM part return policies at TurfCraft Power Equipment.",
  path: "/shipping-returns",
});

export default async function ShippingReturnsPage() {
  const settings = await fetchStoreSettings();
  const freeGroundDollars = Math.round(
    settings.freeGroundThresholdCents / 100
  );

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Shipping & Returns", path: "/shipping-returns" },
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
            <span className="text-surface">Shipping &amp; Returns</span>
          </nav>
          <div className="max-w-2xl flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-accent uppercase tracking-wider">
              Fulfillment &amp; Guarantee Standards
            </span>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-surface">
              Shipping, LTL Freight &amp; Returns
            </h1>
            <p className="font-body text-body-lg text-on-charcoal/90">
              Clear rules for parcel parts shipping, insured freight delivery on
              whole mowers and crate engines, local pickup, and returns.
            </p>
          </div>
        </SectionContainer>
      </section>

      <section className="py-gutter-xl lg:py-section-sm">
        <SectionContainer className="max-w-4xl flex flex-col gap-gutter-lg">
          {[
            {
              icon: Package,
              title: "Ground Parcel Parts Shipping (Same-Day Dispatch)",
              body: `In-stock OEM blades, Kevlar belts, spindles, filters, and accessories ordered before 3:00 PM EST Monday–Friday dispatch the same business day via UPS or FedEx Ground. Eligible parcel orders over $${freeGroundDollars} qualify for free standard ground shipping inside the contiguous United States.`,
            },
            {
              icon: Truck,
              title: "Insured LTL Freight for Whole Mowers & Crate Engines",
              body: "Zero-turn mowers, riding tractors, and commercial V-Twin crate engines ship on reinforced pallets or steel crates via insured LTL freight carriers. Residential liftgate delivery and appointment scheduling are available. Please inspect the crate and equipment before signing the Bill of Lading (BOL) and note any transit damage directly on the carrier's delivery receipt.",
            },
            {
              icon: MapPin,
              title: "Local Showroom & Yard Pickup",
              body: `Customers may select local pickup at ${settings.address} during checkout. Whole mowers are pre-delivery inspected, leveled, and ready to drive onto your trailer. Please pick up reserved local-pickup units within 7 business days unless alternative arrangements are confirmed with our counter.`,
            },
            {
              icon: RotateCcw,
              title: "30-Day OEM Part Returns & Non-Returnable Items",
              body: "Unused, uninstalled parts in original, clean OEM packaging may be returned within 30 days of delivery. Contact our counter for a Return Authorization (RA) number prior to shipping items back. Installed electrical parts (coils, PTO clutches, switches), opened fuel/carburetor assemblies, and fueled or oil-filled engines cannot be returned unless defective under manufacturer warranty.",
            },
            {
              icon: Clock,
              title: "Need Order or Freight Assistance?",
              body: `Call ${settings.phone} or email ${settings.email} with your order number for carrier updates, liftgate scheduling, or return authorizations.`,
            },
          ].map((sec) => {
            const Icon = sec.icon;
            return (
              <div
                key={sec.title}
                className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex items-start gap-gutter-md"
              >
                <div className="w-10 h-10 rounded bg-primary-container text-primary flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    {sec.title}
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant leading-relaxed">
                    {sec.body}
                  </p>
                </div>
              </div>
            );
          })}
        </SectionContainer>
      </section>
    </>
  );
}
