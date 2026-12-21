import { buildPageMetadata } from "@/lib/seo/metadata";
import { SectionContainer } from "@/components/ui";
import { AuthFormsClient } from "@/components/storefront/auth-forms-client";

export const metadata = buildPageMetadata({
  title: "Reset Password",
  description:
    "Request a secure password reset link for your TurfCraft Power Equipment account.",
  path: "/forgot-password",
  noIndex: true,
});

export default function ForgotPasswordPage() {
  return (
    <section className="py-section-sm lg:py-section-md">
      <SectionContainer className="max-w-lg">
        <AuthFormsClient mode="forgot" />
      </SectionContainer>
    </section>
  );
}
