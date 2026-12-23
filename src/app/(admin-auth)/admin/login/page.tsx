"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  Store,
} from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createBrowserSupabaseClient();
      if (!supabase) {
        setError(
          "Supabase environment variables are not configured on this server."
        );
        return;
      }

      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInErr) {
        setError("Invalid admin email or password.");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-charcoal px-4 py-12 text-on-charcoal">
      <div className="w-full max-w-md overflow-hidden rounded-md border border-secondary bg-surface text-on-surface shadow-2xl">
        {/* Top Industrial Brand Strip */}
        <div className="border-b-2 border-accent bg-charcoal px-6 py-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded bg-primary text-accent">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <span className="block font-headline text-title-lg tracking-tight text-surface">
            TURFCRAFT POWER EQUIPMENT
          </span>
          <span className="mt-1 block font-label text-[11px] uppercase tracking-widest text-accent">
            Authorized Staff &amp; Admin Console
          </span>
        </div>

        {/* Login-Only Form (No Public Admin Registration) */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-6 sm:p-8">
          <div>
            <h1 className="font-headline text-headline-sm text-on-surface">
              Admin Sign In
            </h1>
            <p className="mt-1 font-body text-body-sm text-on-surface-variant">
              Enter your TurfCraft staff email and password to manage catalog,
              inventory, orders, and store settings.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded border border-error/30 bg-error-container px-3.5 py-2.5 font-body text-body-sm text-on-error-container"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">
                Admin Email
              </span>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="admin@turfcraftpowerequipment.store"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-body text-body-md text-on-surface focus:border-primary focus:bg-surface focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">
                Password
              </span>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="Enter admin password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded border border-outline-variant bg-surface-container-low py-2.5 pl-3.5 pr-11 font-body text-body-md text-on-surface focus:border-primary focus:bg-surface focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-on-surface-variant hover:text-on-surface"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded bg-primary px-5 py-3 font-label text-label-lg text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
            <span>{loading ? "Signing In..." : "Sign In to Admin Console"}</span>
          </button>

          <div className="border-t border-outline-variant pt-4 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant hover:text-primary"
            >
              <Store className="h-3.5 w-3.5" />
              Back to TurfCraft Storefront
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
