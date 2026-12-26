import { buildPageMetadata } from "@/lib/seo/metadata";
import { AuthFormsClient } from "@/components/storefront/auth-forms-client";

export const metadata = buildPageMetadata({
  title: "Set New Password",
  description:
    "Choose a new password for your TurfCraft Power Equipment customer account.",
  path: "/reset-password",
  noIndex: true,
});

export default function ResetPasswordPage() {
  return <AuthFormsClient mode="reset" />;
}
