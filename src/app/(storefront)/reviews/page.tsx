import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { fetchApprovedStoreReviews } from "@/lib/data/catalog-repository";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { buildBreadcrumbSchema } from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/json-ld";
import { SectionContainer } from "@/components/ui";
import { ProductReviewsSection } from "@/components/storefront/product-reviews-section";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  title: "Customer Reviews — Verified Buyer Feedback",
  description:
    "Read genuine customer reviews and share your experience shopping for new & certified used lawn mowers, replacement engines, OEM parts, and salvage pulls at TurfCraft Power Equipment.",
  path: "/reviews",
});

export default async function StoreReviewsPage() {
  const [approvedReviews, supabase] = await Promise.all([
    fetchApprovedStoreReviews(),
    createServerSupabaseClient(),
  ]);

  let isLoggedIn = false;
  let initialAuthorName: string | null = null;

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      isLoggedIn = true;
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();

      const metaName =
        typeof user.user_metadata?.full_name === "string"
          ? user.user_metadata.full_name.trim()
          : "";
      const emailPrefix = (user.email ?? "").split("@")[0]?.trim() ?? "";

      initialAuthorName =
        profile?.full_name?.trim() || metaName || emailPrefix || null;
    }
  }

  return (
    <>
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Customer Reviews", path: "/reviews" },
        ])}
      />

      <div className="bg-surface border-b border-outline-variant py-gutter-sm">
        <SectionContainer>
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-gutter-xs font-body text-body-sm text-on-surface-variant"
          >
            <Link href="/" className="hover:text-primary">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-on-surface font-medium">Customer Reviews</span>
          </nav>
        </SectionContainer>
      </div>

      <ProductReviewsSection
        productId={null}
        productName="TurfCraft Power Equipment"
        initialReviews={approvedReviews}
        isLoggedIn={isLoggedIn}
        initialAuthorName={initialAuthorName}
      />
    </>
  );
}
