import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert, ArrowLeft, Store } from "lucide-react";
import { getAuthenticatedSession } from "@/lib/auth/rbac";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { getAdminDb, getAdminSidebarCounts } from "@/lib/admin/server";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata: Metadata = {
  title: {
    default: "Admin Console",
    template: "%s | TurfCraft Admin",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isConfigured } = getSupabasePublicEnv();

  if (!isConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="max-w-lg rounded-md border border-outline-variant bg-surface p-8 shadow-sm">
          <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded bg-error-container text-error">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="font-headline text-headline-md text-on-surface">
            Supabase Environment Required
          </h1>
          <p className="mt-2 font-body text-body-md text-on-surface-variant">
            Configure <code className="font-mono text-mono-sm">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
            and <code className="font-mono text-mono-sm">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
            to enable authenticated Admin Console access.
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded bg-primary px-4 py-2.5 font-label text-label-md text-on-primary hover:bg-secondary"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const session = await getAuthenticatedSession();
  if (!session) {
    redirect("/login?redirect=/admin");
  }

  if (!session.isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="max-w-lg rounded-md border border-outline-variant bg-surface p-8 shadow-sm">
          <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded bg-error-container text-error">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <span className="font-label text-label-sm uppercase tracking-wider text-error">
            403 · Staff Authorization Required
          </span>
          <h1 className="mt-1 font-headline text-headline-md text-on-surface">
            Admin Role Required
          </h1>
          <p className="mt-2 font-body text-body-md text-on-surface-variant">
            You are signed in as{" "}
            <strong className="text-on-surface">{session.email}</strong>, which
            currently has a customer account without staff admin permissions.
          </p>
          <p className="mt-3 rounded border border-outline-variant bg-surface-container-low p-3 font-body text-body-sm text-on-surface-variant">
            To grant Super Admin access, assign the{" "}
            <code className="font-mono text-on-surface">super_admin</code> role
            to this user in <code className="font-mono text-on-surface">public.user_roles</code>.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/account"
              className="inline-flex items-center gap-2 rounded bg-primary px-4 py-2.5 font-label text-label-md text-on-primary hover:bg-secondary"
            >
              Go to Customer Account
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded border border-outline-variant px-4 py-2.5 font-label text-label-md text-on-surface hover:bg-surface-container"
            >
              <Store className="h-4 w-4" />
              Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [{ db }, counts] = await Promise.all([
    getAdminDb(),
    getAdminSidebarCounts(),
  ]);

  let displayName = session.email;
  if (db) {
    const { data: profile } = await db
      .from("profiles")
      .select("full_name")
      .eq("id", session.userId)
      .maybeSingle();
    if (profile?.full_name) {
      displayName = profile.full_name;
    }
  }

  return (
    <AdminShell
      userEmail={session.email}
      userName={displayName}
      roles={session.roles}
      permissions={session.permissions}
      counts={counts}
    >
      {children}
    </AdminShell>
  );
}
