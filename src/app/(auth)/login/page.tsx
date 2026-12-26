import { redirect } from "next/navigation";
import { getAuthenticatedSession } from "@/lib/auth/rbac";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { AuthFormsClient } from "@/components/storefront/auth-forms-client";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  title: "Sign In",
  description: "Sign in to your TurfCraft Power Equipment customer account.",
  path: "/login",
  noIndex: true,
});

export default async function LoginPage() {
  const session = await getAuthenticatedSession();
  if (session) {
    redirect(session.isAdmin ? "/admin" : "/account");
  }

  return <AuthFormsClient mode="login" />;
}
