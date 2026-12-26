import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileCheck2,
  Mail,
  MapPin,
  Package,
  Phone,
  RotateCcw,
  ShieldCheck,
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
  const phoneHref = `tel:${settings.phone.replace(/[^+\d]/g, "")}`;

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Shipping & Returns", path: "/shipping-returns" },
        ])}
      />

      {/* Cinematic Warehouse Freight Crating Hero */}
      <section className="relative overflow-hidden border-b border-secondary bg-[#07110B] text-on-charcoal">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/banners/shipping-freight-hero.jpg"
          alt="Commercial zero-turn lawn mower strapped inside a reinforced wooden-and-steel LTL freight crate beside a forklift"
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

        <SectionContainer className="relative z-10 flex flex-col gap-gutter-lg py-gutter-xl lg:py-section-sm">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-gutter-xs font-body text-body-sm text-accent"
          >
            <Link href="/" className="hover:underline">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-surface">Shipping, Freight &amp; Returns</span>
          </nav>

          <div className="flex max-w-2xl flex-col gap-gutter-sm">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-accent/30 bg-primary/50 px-3.5 py-1.5 backdrop-blur-md">
              <Truck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span className="font-label text-[11px] uppercase tracking-[0.16em] text-accent">
                Fulfillment &amp; Guarantee Standards
              </span>
            </div>

            <h1 className="font-display text-display-md-mobile text-surface md:text-display-md">
              Shipping, LTL Freight &amp; Returns
            </h1>

            <p className="font-body text-body-lg text-white/80">
              Clear rules for same-day parcel OEM parts dispatch, insured LTL
              liftgate delivery on whole mowers and crate engines, local yard
              pickup, and straightforward 30-day returns.
            </p>
          </div>

          {/* 3-Metric Quick Highlight Strip */}
          <div className="grid grid-cols-1 gap-4 border-t border-white/15 pt-6 sm:grid-cols-3">
            {[
              {
                label: "Same-Day Parts Cutoff",
                value: "3:00 PM EST",
                sub: "Monday–Friday on in-stock OEM parts",
              },
              {
                label: "Free Ground Parts",
                value: `Orders $${freeGroundDollars}+`,
                sub: "Contiguous US eligible parcel parts",
              },
              {
                label: "OEM Part Returns",
                value: "30 Days",
                sub: "Unused, uninstalled parts in OEM box",
              },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-lg border border-white/15 bg-white/[0.05] px-4 py-3 backdrop-blur-md"
              >
                <span className="block font-mono text-[10.5px] uppercase tracking-wider text-accent">
                  {m.label}
                </span>
                <span className="mt-0.5 block font-headline text-[20px] font-bold text-white">
                  {m.value}
                </span>
                <span className="block font-body text-xs text-white/65">
                  {m.sub}
                </span>
              </div>
            ))}
          </div>
        </SectionContainer>
      </section>

      {/* 3-Tier Fulfillment Matrix */}
      <section className="border-b border-outline-variant bg-surface py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-gutter-lg">
          <div className="max-w-2xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Delivery Methods
            </span>
            <h2 className="mt-1 font-headline text-headline-md text-on-surface">
              How Your Equipment &amp; Parts Ship
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-3">
            {/* Tier 1: Ground Parcel */}
            <div className="flex flex-col justify-between gap-gutter-md rounded-xl border border-outline-variant bg-surface-container-low/50 p-gutter-lg">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-accent">
                    <Package className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="rounded bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-800">
                    2–5 Business Days
                  </span>
                </div>
                <h3 className="font-headline text-headline-sm text-on-surface">
                  Ground Parcel Parts
                </h3>
                <p className="font-body text-body-sm leading-relaxed text-on-surface-variant">
                  OEM blades, Kevlar belts, spindles, tune-up kits, filters, and
                  accessories ordered before 3:00 PM EST Mon–Fri ship the same
                  business day via UPS or FedEx Ground.
                </p>
              </div>
              <ul className="flex flex-col gap-2 border-t border-outline-variant/80 pt-gutter-sm text-xs text-on-surface">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                  Free ground shipping over ${freeGroundDollars} (48 states)
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                  Instant tracking link emailed on dispatch
                </li>
              </ul>
            </div>

            {/* Tier 2: Insured LTL Freight (Featured) */}
            <div className="flex flex-col justify-between gap-gutter-md rounded-xl border border-primary/35 bg-[#0D1A13] p-gutter-lg text-white shadow-[0_18px_40px_rgba(12,26,18,0.16)]">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-accent/30 bg-primary/80 text-accent">
                    <Truck className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="rounded bg-accent px-2.5 py-1 font-mono text-[11px] font-bold text-on-accent">
                    Insured LTL Freight
                  </span>
                </div>
                <h3 className="font-headline text-headline-sm text-white">
                  Mowers &amp; Crate Engines
                </h3>
                <p className="font-body text-body-sm leading-relaxed text-white/75">
                  Whole zero-turns, riding tractors, and commercial V-Twin crate
                  engines pass shop PDI and ship secured on reinforced steel
                  crates or heavy pallets via nationwide LTL carriers.
                </p>
              </div>
              <ul className="flex flex-col gap-2 border-t border-white/15 pt-gutter-sm text-xs text-white/90">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-accent" />
                  Residential liftgate &amp; call-ahead scheduling
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-accent" />
                  Full Bill of Lading (BOL) &amp; transit insurance
                </li>
              </ul>
            </div>

            {/* Tier 3: Local Pickup */}
            <div className="flex flex-col justify-between gap-gutter-md rounded-xl border border-outline-variant bg-surface-container-low/50 p-gutter-lg">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-accent">
                    <MapPin className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="rounded bg-primary-container px-2.5 py-1 font-mono text-[11px] font-semibold text-primary">
                    Free Will-Call
                  </span>
                </div>
                <h3 className="font-headline text-headline-sm text-on-surface">
                  Showroom &amp; Yard Pickup
                </h3>
                <p className="font-body text-body-sm leading-relaxed text-on-surface-variant">
                  Select local pickup at{" "}
                  <strong className="font-semibold text-on-surface">
                    {settings.address}
                  </strong>{" "}
                  during checkout. Whole mowers are fueled, leveled, and ready
                  to drive straight onto your trailer.
                </p>
              </div>
              <ul className="flex flex-col gap-2 border-t border-outline-variant/80 pt-gutter-sm text-xs text-on-surface">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                  Email &amp; phone alert when staged at counter
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                  Held up to 7 business days after confirmation
                </li>
              </ul>
            </div>
          </div>
        </SectionContainer>
      </section>

      {/* Freight Inspection Checklist + 30-Day Return Policy */}
      <section className="bg-background py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-gutter-xl">
          <div className="grid grid-cols-1 gap-gutter-lg lg:grid-cols-12">
            {/* LTL Delivery Inspection Guide */}
            <div className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface p-gutter-lg shadow-xs lg:col-span-6 lg:p-gutter-xl">
              <div className="flex items-center gap-3 border-b border-outline-variant pb-gutter-sm">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-container text-primary">
                  <FileCheck2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    LTL Freight Delivery Checklist
                  </h2>
                  <p className="font-body text-xs text-on-surface-variant">
                    Protect your freight insurance in 4 quick steps
                  </p>
                </div>
              </div>

              <ol className="flex flex-col gap-3.5">
                {[
                  {
                    n: "01",
                    title: "Inspect Before Signing the BOL",
                    desc: "Walk around the crate or pallet while the driver is still present to check for forklift punctures, bent decks, or crushed cartons.",
                  },
                  {
                    n: "02",
                    title: "Note Any Visible Damage on the Receipt",
                    desc: "Write specific damage notes directly on the carrier's Bill of Lading (BOL) before signing so an insured claim can be processed immediately.",
                  },
                  {
                    n: "03",
                    title: "Snap Quick Photos",
                    desc: "Take 2–3 clear photos of any crate or transit issue and email them with your order number to our dispatch desk within 24 hours.",
                  },
                  {
                    n: "04",
                    title: "Verify Fluid Levels Before First Start",
                    desc: "Crate replacement engines ship dry per carrier safety regulations—always fill with manufacturer-specified oil before cranking.",
                  },
                ].map((step) => (
                  <li key={step.n} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-accent font-mono text-[11px] font-bold">
                      {step.n}
                    </span>
                    <div>
                      <h3 className="font-title text-title-sm text-on-surface">
                        {step.title}
                      </h3>
                      <p className="mt-0.5 font-body text-body-sm text-on-surface-variant">
                        {step.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* 30-Day OEM Returns & Exceptions */}
            <div className="flex flex-col gap-gutter-md rounded-xl border border-outline-variant bg-surface p-gutter-lg shadow-xs lg:col-span-6 lg:p-gutter-xl">
              <div className="flex items-center gap-3 border-b border-outline-variant pb-gutter-sm">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-container text-primary">
                  <RotateCcw className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    30-Day Returns &amp; Exceptions
                  </h2>
                  <p className="font-body text-xs text-on-surface-variant">
                    Straightforward returns with a Return Authorization (RA) #
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/50 p-4">
                  <h3 className="inline-flex items-center gap-1.5 font-title text-title-sm text-emerald-950">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Eligible for 30-Day Return
                  </h3>
                  <ul className="mt-2 flex flex-col gap-1.5 font-body text-body-sm text-emerald-950/85">
                    <li>• Unused, uninstalled OEM parts in clean original packaging</li>
                    <li>• Unopened tune-up kits, blades, belts, spindles &amp; accessories</li>
                    <li>• Tested used parts backed by our 30-day fitment &amp; function guarantee</li>
                  </ul>
                </div>

                <div className="rounded-lg border border-amber-200/80 bg-amber-50/60 p-4">
                  <h3 className="inline-flex items-center gap-1.5 font-title text-title-sm text-amber-950">
                    <AlertTriangle className="h-4 w-4 text-amber-700" />
                    Non-Returnable Unless Defective Under Warranty
                  </h3>
                  <ul className="mt-2 flex flex-col gap-1.5 font-body text-body-sm text-amber-950/85">
                    <li>• Installed electrical components (coils, PTO clutches, modules, switches)</li>
                    <li>• Opened fuel-system or carburetor assemblies</li>
                    <li>• Engines or mowers that have been filled with oil or gasoline</li>
                  </ul>
                </div>

                <p className="font-body text-xs text-on-surface-variant">
                  Always contact our counter for an RA number before shipping an
                  item back so our receiving bay credits your order quickly.
                </p>
              </div>
            </div>
          </div>

          {/* Direct Dispatch & Return Support Strip */}
          <div className="flex flex-col justify-between gap-gutter-md rounded-2xl border border-secondary bg-[#0D1A13] p-gutter-lg text-white lg:flex-row lg:items-center lg:p-gutter-xl">
            <div className="flex flex-col gap-1.5">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                Dispatch, Liftgate &amp; RA Support
              </span>
              <h2 className="font-headline text-headline-sm text-white">
                Need Carrier Updates or a Return Authorization?
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/80">
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-1.5 font-mono font-semibold text-accent hover:underline"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  {settings.phone}
                </a>
                <a
                  href={`mailto:${settings.email}`}
                  className="inline-flex items-center gap-1.5 hover:text-accent"
                >
                  <Mail className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  {settings.email}
                </a>
                <span className="inline-flex items-center gap-1.5 text-xs text-white/65">
                  <Clock className="h-3.5 w-3.5 text-accent/80" aria-hidden="true" />
                  {settings.hours}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                href="/order-tracking"
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2.5 font-label text-label-md font-semibold text-on-accent transition-[transform,background-color] duration-150 hover:bg-accent-container active:scale-[0.98]"
              >
                <span>Track Your Order</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/[0.06] px-4 py-2.5 font-label text-label-md font-semibold text-white hover:border-accent/50"
              >
                <span>Message Counter</span>
              </Link>
            </div>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
