import { buildPageMetadata } from "@/lib/seo/metadata";
import { AuthFormsClient } from "@/components/storefront/auth-forms-client";

export const metadata = buildPageMetadata({
  title: "Reset Password",
  description:
    "Request a secure password reset link for your TurfCraft Power Equipment account.",
  path: "/forgot-password",
  noIndex: true,
});

export default function ForgotPasswordPage() {
  return <AuthFormsClient mode="forgot" />;
}
