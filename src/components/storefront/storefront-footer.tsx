import Link from "next/link";
import { STORE_SETTINGS } from "@/lib/data/dev-storefront";
import { SectionContainer } from "@/components/ui";

export function StorefrontFooter() {
  return (
    <footer className="bg-charcoal text-on-charcoal pt-section-sm pb-gutter-xl border-t border-secondary">
      <SectionContainer>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-gutter-xl pb-section-sm border-b border-secondary">
          <div className="lg:col-span-2 flex flex-col gap-gutter-md">
            <Link
              href="/"
              aria-label={STORE_SETTINGS.legalName}
              className="inline-flex self-start"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={STORE_SETTINGS.logoUrl}
                alt={STORE_SETTINGS.legalName}
                className="h-20 sm:h-24 w-auto object-contain drop-shadow-[0_2px_14px_rgba(255,255,255,0.16)]"
              />
            </Link>
            <p className="font-body text-body-md text-on-charcoal max-w-sm">
              {STORE_SETTINGS.legalName} — established outdoor power equipment
              dealer supplying commercial mowers, inspected used fleet, and
              genuine OEM parts nationwide.
            </p>
            <div className="font-body text-body-sm text-on-charcoal flex flex-col gap-gutter-xs">
              <span>{STORE_SETTINGS.address}</span>
              <span className="tabular-nums">
                Support: {STORE_SETTINGS.phone} · {STORE_SETTINGS.email}
              </span>
              <span>{STORE_SETTINGS.hours}</span>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <h3 className="font-label text-label-md text-accent uppercase">
              Equipment &amp; Parts
            </h3>
            <ul className="flex flex-col gap-gutter-xs font-body text-body-sm text-on-charcoal">
              <li>
                <Link href="/categories/zero-turn-riding" className="hover:text-accent">
                  Zero-Turn &amp; Riding Mowers
                </Link>
              </li>
              <li>
                <Link href="/categories/mower-engine-parts" className="hover:text-accent">
                  Mower &amp; Engine Parts
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-accent">
                  Shop All Equipment
                </Link>
              </li>
              <li>
                <Link href="/categories/replacement-engines" className="hover:text-accent">
                  Replacement Crate Engines
                </Link>
              </li>
              <li>
                <Link href="/categories/attachments" className="hover:text-accent">
                  Attachments &amp; Accessories
                </Link>
              </li>
              <li>
                <Link href="/brands" className="hover:text-accent">
                  Authorized Brand Directory
                </Link>
              </li>
              <li>
                <Link href="/used-fleet" className="hover:text-accent">
                  Certified Used Fleet &amp; Deals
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
            <span>© 2026 {STORE_SETTINGS.legalName}. All rights reserved.</span>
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
