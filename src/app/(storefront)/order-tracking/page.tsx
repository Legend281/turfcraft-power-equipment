import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Clock,
  Mail,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { fetchStoreSettings } from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { SectionContainer } from "@/components/ui";
import { OrderTrackingClient } from "@/components/storefront/order-tracking-client";

export const metadata = buildPageMetadata({
  title: "Track Your Order",
  description:
    "Check parcel dispatch, LTL freight BOL status, or local yard pickup readiness for your TurfCraft Power Equipment order.",
  path: "/order-tracking",
  noIndex: true,
});

export default async function OrderTrackingPage() {
  const settings = await fetchStoreSettings();
  const phoneHref = `tel:${settings.phone.replace(/[^+\d]/g, "")}`;

  return (
    <>
      {/* Cinematic Loading-Bay Hero Banner */}
      <section className="relative overflow-hidden border-b border-secondary bg-[#08120C] text-on-charcoal">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/banners/used-fleet-hero-loading.jpg"
          alt="Commercial zero-turn mower staged on a freight trailer outside the TurfCraft loading bay"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070F0A]/96 via-[#0E2116]/86 to-[#08120C]/55"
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
            <span className="text-surface">Order Tracking</span>
          </nav>

          <div className="flex max-w-2xl flex-col gap-gutter-sm">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-accent/30 bg-primary/50 px-3.5 py-1.5 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-accent shadow-[0_0_8px_#A5C76A]" />
              <span className="font-label text-[11px] uppercase tracking-[0.16em] text-accent">
                Live Parcel &amp; LTL Freight Dispatch
              </span>
            </div>

            <h1 className="font-display text-display-md-mobile text-surface md:text-display-md">
              Track Your Order
            </h1>

            <p className="font-body text-body-lg text-white/80">
              Check real-time carrier tracking, LTL freight BOL numbers, shop
              PDI inspection progress, or local yard pickup readiness.
              Signed-in customers can view complete history anytime in{" "}
              <Link
                href="/account"
                className="font-label font-medium text-accent hover:underline"
              >
                Account &amp; Orders
              </Link>
              .
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 font-mono text-xs text-white/75">
            <span className="inline-flex items-center gap-2">
              <Package className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Same-Day OEM Parts Dispatch
            </span>
            <span className="inline-flex items-center gap-2">
              <Truck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Insured LTL Liftgate Freight
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck
                className="h-3.5 w-3.5 text-accent"
                aria-hidden="true"
              />
              Verified Counter Updates
            </span>
          </div>
        </SectionContainer>
      </section>

      {/* Main Two-Column Tracking Workspace */}
      <section className="bg-background py-gutter-xl lg:py-section-sm">
        <SectionContainer>
          <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
            {/* Left Primary Lookup & Live Result */}
            <div className="lg:col-span-8">
              <OrderTrackingClient />
            </div>

            {/* Right Rail: Fulfillment Guide & Direct Counter Support */}
            <aside className="flex flex-col gap-gutter-md lg:col-span-4">
              {/* Fulfillment Timeline Reference */}
              <div className="rounded-xl border border-outline-variant bg-surface p-gutter-lg shadow-sm">
                <h2 className="border-b border-outline-variant pb-gutter-sm font-headline text-headline-sm text-on-surface">
                  How Shipments Move
                </h2>

                <div className="mt-gutter-md flex flex-col gap-gutter-md">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-container text-primary">
                      <Package className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-title text-title-sm text-on-surface">
                        OEM Parts &amp; Tune-Up Kits
                      </h3>
                      <p className="mt-0.5 font-body text-body-sm text-on-surface-variant">
                        In-stock parcel orders placed before 3:00 PM EST ship
                        same business day via UPS or FedEx Ground.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-container text-primary">
                      <Truck className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-title text-title-sm text-on-surface">
                        Mowers &amp; Crate Engines (LTL)
                      </h3>
                      <p className="mt-0.5 font-body text-body-sm text-on-surface-variant">
                        Every unit passes shop PDI before palletizing. The LTL
                        carrier calls ahead to book liftgate delivery.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-container text-primary">
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-title text-title-sm text-on-surface">
                        Local Yard Will-Call
                      </h3>
                      <p className="mt-0.5 font-body text-body-sm text-on-surface-variant">
                        We notify you by email and phone the moment your mower
                        or parts pull is staged at our counter.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Direct Counter Support Card */}
              <div className="overflow-hidden rounded-xl border border-secondary bg-[#0D1A13] p-gutter-lg text-white shadow-sm">
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                  Dispatch &amp; Freight Desk
                </span>
                <h2 className="mt-1 font-headline text-headline-sm text-white">
                  Need a Status Update?
                </h2>
                <p className="mt-1.5 font-body text-body-sm text-white/75">
                  Have a question about liftgate scheduling, a salvage pull, or
                  an order number? Talk straight to our team.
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
                    className="inline-flex items-center gap-2.5 font-body text-white/85 transition-colors hover:text-accent break-all"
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
                  <span>Message Parts Counter</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </aside>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
