import { redirect } from "next/navigation";
import { getAuthenticatedSession } from "@/lib/auth/rbac";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { SectionContainer } from "@/components/ui";
import { AuthFormsClient } from "@/components/storefront/auth-forms-client";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  title: "Create Account",
  description:
    "Create a TurfCraft Power Equipment account to save addresses, track orders, and manage your wishlist.",
  path: "/register",
  noIndex: true,
});

export default async function RegisterPage() {
  const session = await getAuthenticatedSession();
  if (session) {
    redirect(session.isAdmin ? "/admin" : "/account");
  }

  return (
    <section className="py-section-sm lg:py-section-md">
      <SectionContainer className="max-w-lg">
        <AuthFormsClient mode="register" />
      </SectionContainer>
    </section>
  );
}
