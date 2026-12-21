import { buildPageMetadata } from "@/lib/seo/metadata";
import { SectionContainer } from "@/components/ui";
import { AuthFormsClient } from "@/components/storefront/auth-forms-client";

export const metadata = buildPageMetadata({
  title: "Sign In",
  description: "Sign in to your TurfCraft Power Equipment customer account.",
  path: "/login",
  noIndex: true,
});

export default function LoginPage() {
  return (
    <section className="py-section-sm lg:py-section-md">
      <SectionContainer className="max-w-lg">
        <AuthFormsClient mode="login" />
      </SectionContainer>
    </section>
  );
}
