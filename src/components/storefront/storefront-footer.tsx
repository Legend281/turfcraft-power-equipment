import Link from "next/link";
import { STORE_SETTINGS } from "@/lib/data/dev-storefront";
import { SectionContainer } from "@/components/ui";

export interface FooterStoreSettings {
  legalName: string;
  logoUrl: string;
  address: string;
  phone: string;
  email: string;
  hours: string;
}

export function StorefrontFooter({
  settings,
}: {
  settings?: FooterStoreSettings;
} = {}) {
  const s = {
    legalName: settings?.legalName ?? STORE_SETTINGS.legalName,
    logoUrl: settings?.logoUrl ?? STORE_SETTINGS.logoUrl,
    address: settings?.address ?? STORE_SETTINGS.address,
    phone: settings?.phone ?? STORE_SETTINGS.phone,
    email: settings?.email ?? STORE_SETTINGS.email,
    hours: settings?.hours ?? STORE_SETTINGS.hours,
  };

  const footerLogoUrl =
    !s.logoUrl || s.logoUrl === "/images/turfcraft-logo.png"
      ? "/images/turfcraft-logo-dark.png"
      : s.logoUrl;

  return (
    <footer className="bg-charcoal text-on-charcoal pt-section-sm pb-gutter-xl border-t border-secondary">
      <SectionContainer>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-gutter-xl pb-section-sm border-b border-secondary">
          <div className="lg:col-span-2 flex flex-col gap-gutter-md">
            <Link
              href="/"
              aria-label={s.legalName}
              className="inline-flex self-start"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={footerLogoUrl}
                alt={s.legalName}
                className="h-24 sm:h-28 w-auto object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.4)]"
              />
            </Link>
            <p className="font-body text-body-md text-on-charcoal max-w-sm">
              {s.legalName} — established outdoor power equipment
              dealer supplying commercial mowers, inspected used fleet, and
              genuine OEM parts nationwide.
            </p>
            <div className="font-body text-body-sm text-on-charcoal flex flex-col gap-gutter-xs">
              <span>{s.address}</span>
              <span className="tabular-nums">
                Support:{" "}
                <a
                  href={`tel:${s.phone.replace(/[^+\d]/g, "")}`}
                  className="hover:text-accent transition-colors"
                >
                  {s.phone}
                </a>{" "}
                ·{" "}
                <a
                  href={`mailto:${s.email}`}
                  className="hover:text-accent transition-colors"
                >
                  {s.email}
                </a>
              </span>
              <span>{s.hours}</span>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-md text-accent uppercase">
              Equipment &amp; Parts
            </h3>
            <ul className="flex flex-col gap-gutter-xs font-body text-body-sm text-on-charcoal">
              <li>
                <Link href="/new-mowers" className="hover:text-accent">
                  New Mowers
                </Link>
              </li>
              <li>
                <Link href="/used-mowers" className="hover:text-accent">
                  Used Mowers
                </Link>
              </li>
              <li>
                <Link href="/new-parts" className="hover:text-accent">
                  New OEM Parts &amp; Engines
                </Link>
              </li>
              <li>
                <Link href="/used-parts" className="hover:text-accent">
                  Used OEM Parts
                </Link>
              </li>
              <li>
                <Link href="/engines" className="hover:text-accent">
                  Lawn Mower Engines
                </Link>
              </li>
              <li>
                <Link href="/junkyard" className="hover:text-accent">
                  Mower Junkyard &amp; Salvage
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-accent">
                  Shop All Catalog
                </Link>
              </li>
              <li>
                <Link href="/brands" className="hover:text-accent">
                  Authorized Brand Directory
                </Link>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-md text-accent uppercase">
              Customer Account
            </h3>
            <ul className="flex flex-col gap-gutter-xs font-body text-body-sm text-on-charcoal">
              <li>
                <Link href="/login" className="hover:text-accent">
                  Sign In / Register
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:text-accent">
                  Account &amp; Fleet Portal
                </Link>
              </li>
              <li>
                <Link href="/order-tracking" className="hover:text-accent">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-accent">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-accent">
                  Secure Checkout
                </Link>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-md text-accent uppercase">
              Company &amp; Support
            </h3>
            <ul className="flex flex-col gap-gutter-xs font-body text-body-sm text-on-charcoal">
              <li>
                <Link href="/about" className="hover:text-accent">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/reviews" className="hover:text-accent">
                  Customer Reviews
                </Link>
              </li>
              <li>
                <Link href="/financing" className="hover:text-accent">
                  Mower Financing
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-accent">
                  Contact Parts Counter
                </Link>
              </li>
              <li>
                <Link href="/guides" className="hover:text-accent">
                  Maintenance &amp; Buying Guides
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-accent">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/shipping-returns" className="hover:text-accent">
                  Shipping, Freight &amp; Returns
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-md font-body text-body-sm text-on-charcoal">
          <div className="flex flex-wrap items-center gap-gutter-md">
            <span>© 2026 {s.legalName}. All rights reserved.</span>
            <Link href="/privacy" className="hover:text-accent">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-accent">
              Terms &amp; Conditions
            </Link>
          </div>
          <span>
            Accepted Payments: Major Cards, ACH, Local Pickup &amp; Eligible
            MoonPay Methods
          </span>
        </div>
      </SectionContainer>
    </footer>
  );
}
