import { Suspense } from "react";
import { fetchStoreSettings } from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
} from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import {
  FinancingClient,
  type FinancingFaqItem,
} from "@/components/storefront/financing-client";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  title: "Mower & Equipment Financing — Flexible Monthly Payments",
  description:
    "Explore flexible residential and commercial financing options for new zero-turn mowers, certified used lawn mowers, and replacement crate engines at TurfCraft Power Equipment.",
  path: "/financing",
  keywords: [
    "lawn mower financing",
    "zero turn mower financing",
    "commercial lawn mower financing",
    "used lawn mower financing",
    "riding mower monthly payments",
  ],
});

const FINANCING_FAQS: FinancingFaqItem[] = [
  {
    question: "What equipment qualifies for financing at TurfCraft?",
    answer:
      "Qualifying purchases include brand-new commercial and residential zero-turn mowers, riding lawn tractors, walk-behind mowers, 42-point shop-certified used mowers, and replacement crate engines.",
  },
  {
    question: "Does submitting the financing request form impact my credit score?",
    answer:
      "No. Submitting the financing inquiry form on this page only shares your equipment selection and contact details with our team so we can send available lender options. We never collect Social Security Numbers or bank details on our website.",
  },
  {
    question: "Do you offer financing for commercial landscaping businesses?",
    answer:
      "Yes. Both residential homeowners and commercial lawn care crews / fleet operators can request financing options, including multi-unit commercial fleet packages.",
  },
  {
    question: "Can I finance a mower and have it shipped via LTL freight?",
    answer:
      "Yes. Once financing is approved and finalized, we perform our full 42-point shop pre-delivery inspection (PDI) and either arrange insured crated LTL liftgate delivery nationwide or prepare your mower for local showroom pickup.",
  },
];

export default async function FinancingPage() {
  const settings = await fetchStoreSettings();

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Mower Financing", path: "/financing" },
        ])}
      />
      <JsonLd data={buildFaqSchema(FINANCING_FAQS)} />

      <Suspense
        fallback={
          <div className="max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin py-section-sm font-body text-body-md text-on-surface-variant">
            Loading financing options...
          </div>
        }
      >
        <FinancingClient settings={settings} faqs={FINANCING_FAQS} />
      </Suspense>
    </>
  );
}
