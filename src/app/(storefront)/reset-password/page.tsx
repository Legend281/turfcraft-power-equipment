import { buildPageMetadata } from "@/lib/seo/metadata";
import { SectionContainer } from "@/components/ui";
import { AuthFormsClient } from "@/components/storefront/auth-forms-client";

export const metadata = buildPageMetadata({
  title: "Set New Password",
  description:
    "Choose a new password for your TurfCraft Power Equipment customer account.",
  path: "/reset-password",
  noIndex: true,
});

export default function ResetPasswordPage() {
  return (
    <section className="py-section-sm lg:py-section-md bg-background">
      <SectionContainer>
        <div className="max-w-md mx-auto">
          <AuthFormsClient mode="reset" />
        </div>
      </SectionContainer>
    </section>
  );
}
