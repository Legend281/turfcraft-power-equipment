import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { STORE_SETTINGS } from "@/lib/data/dev-storefront";
import { fetchStoreSettings } from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { SectionContainer } from "@/components/ui";

export const metadata = buildPageMetadata({
  title: "Privacy Policy",
  description: `How ${STORE_SETTINGS.legalName} collects, protects, and uses customer order, account, and payment information.`,
  path: "/privacy",
});

export default async function PrivacyPolicyPage() {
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
            <span className="text-surface">Privacy Policy</span>
          </nav>
          <h1 className="font-display text-display-md-mobile md:text-display-md text-surface">
            Privacy Policy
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
                1. Information We Collect
              </h2>
              <p>
                When you browse, create an account, submit a parts inquiry, or
                place an order with {settings.legalName}, we collect only
                the information required to fulfill your order and provide
                support: your name, email address, phone number, billing and
                shipping addresses, and order history.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-sm text-on-surface">
                2. Payment Security &amp; Zero Card Storage
              </h2>
              <p>
                All online payments are processed exclusively through approved
                hosted payment providers. {settings.legalName} never
                collects, processes, or stores raw credit/debit card numbers,
                CVV codes, or private wallet keys on our application servers.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-sm text-on-surface">
                3. Account Isolation &amp; Data Protection
              </h2>
              <p>
                Customer accounts, saved addresses, and order history are
                protected by server-side authentication and PostgreSQL Row Level
                Security (RLS) so customers can only view and manage their own
                records.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-headline text-headline-sm text-on-surface">
                4. Contact &amp; Data Requests
              </h2>
              <p>
                To request an update or deletion of your account information,
                email{" "}
                <strong className="text-on-surface">
                  {settings.email}
                </strong>{" "}
                or call{" "}
                <strong className="text-on-surface">
                  {settings.phone}
                </strong>
                .
              </p>
            </section>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
