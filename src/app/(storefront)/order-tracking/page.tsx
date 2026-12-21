import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { SectionContainer } from "@/components/ui";
import { OrderTrackingClient } from "@/components/storefront/order-tracking-client";

export const metadata = buildPageMetadata({
  title: "Track Your Order",
  description:
    "Check parcel dispatch or LTL freight shipment status for your TurfCraft Power Equipment order.",
  path: "/order-tracking",
  noIndex: true,
});

export default function OrderTrackingPage() {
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
            <span className="text-surface">Order Tracking</span>
          </nav>
          <h1 className="font-display text-display-md-mobile md:text-display-md text-surface">
            Track Your Order
          </h1>
          <p className="font-body text-body-md text-on-charcoal/90 max-w-2xl">
            Enter your order number and billing email to view parcel tracking or
            LTL freight delivery updates. Signed-in customers can also view full
            history in{" "}
            <Link href="/account" className="text-accent hover:underline">
              Account &amp; Orders
            </Link>
            .
          </p>
        </SectionContainer>
      </section>

      <section className="py-gutter-xl lg:py-section-sm">
        <SectionContainer className="max-w-3xl">
          <OrderTrackingClient />
        </SectionContainer>
      </section>
    </>
  );
}
