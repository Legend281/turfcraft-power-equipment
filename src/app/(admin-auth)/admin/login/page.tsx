"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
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
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#080F0B] px-4 py-10 sm:px-8">
      {/* Full-Bleed Exclusive Dealership Showroom Background */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/banners/admin-login-bg.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-[1.02] object-cover object-center"
      />

      {/* Directional Architectural Vignette for Crisp Legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#070E0A]/92 via-[#0D1E15]/74 to-[#060C08]/88"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(165,199,106,0.12),transparent_48%)]"
      />

      {/* Centered Two-Column Executive Frame (Zero Header, Zero Footer) */}
      <div className="relative z-10 grid w-full max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Editorial Command Column (Desktop) */}
        <div className="hidden flex-col gap-8 lg:col-span-6 lg:flex">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/turfcraft-logo-dark.png"
              alt="TurfCraft Power Equipment"
              className="h-24 w-auto object-contain drop-shadow-[0_6px_28px_rgba(0,0,0,0.55)]"
            />
          </div>

          <div className="flex flex-col gap-4">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-accent/30 bg-primary/50 px-3.5 py-1.5 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-accent shadow-[0_0_8px_#A5C76A]" />
              <span className="font-label text-[11px] uppercase tracking-[0.18em] text-accent">
                Operations &amp; Fleet Command
              </span>
            </div>

            <h1 className="font-display text-[42px] font-bold leading-[1.08] tracking-[-0.025em] text-white">
              Dealer Command Center.
            </h1>

            <p className="max-w-md font-body text-[15px] leading-relaxed text-white/75">
              Real-time control over your commercial zero-turn inventory, OEM
              parts catalog, salvage yard intake, LTL freight fulfillment, and
              storefront configuration.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
            <div>
              <span className="block font-mono text-[11px] uppercase tracking-wider text-accent">
                Catalog
              </span>
              <span className="mt-1 block font-title text-title-sm text-white">
                Live Sync &amp; CSV
              </span>
            </div>
            <div>
              <span className="block font-mono text-[11px] uppercase tracking-wider text-accent">
                Fulfillment
              </span>
              <span className="mt-1 block font-title text-title-sm text-white">
                Parcel &amp; LTL
              </span>
            </div>
            <div>
              <span className="block font-mono text-[11px] uppercase tracking-wider text-accent">
                Security
              </span>
              <span className="mt-1 block font-title text-title-sm text-white">
                5-Role RBAC
              </span>
            </div>
          </div>
        </div>

        {/* Right Frosted Glass Admin Sign-In Card */}
        <div className="mx-auto w-full max-w-[440px] lg:col-span-6 lg:mx-0 lg:ml-auto">
          <div className="overflow-hidden rounded-xl border border-white/15 bg-[#0D1611]/82 p-7 shadow-[0_32px_90px_rgba(0,0,0,0.65)] backdrop-blur-2xl sm:p-9">
            {/* Mobile Logo */}
            <div className="mb-6 flex justify-center lg:hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/turfcraft-logo-dark.png"
                alt="TurfCraft Power Equipment"
                className="h-20 w-auto object-contain"
              />
            </div>

            <div className="mb-7 flex items-center justify-between border-b border-white/10 pb-5">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                  Authorized Staff Only
                </span>
                <h2 className="mt-1 font-headline text-[26px] font-bold leading-tight tracking-tight text-white">
                  Admin Sign In
                </h2>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-accent/25 bg-primary/70 text-accent">
                <ShieldCheck className="h-5 w-5" />
              </div>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-400/30 bg-red-950/60 px-4 py-3 font-body text-body-sm text-red-200"
                >
                  {error}
                </div>
              )}

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] uppercase tracking-wider text-white/80">
                  Admin Email
                </span>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="admin@turfcraftpowerequipment.store"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-white/[0.06] px-4 py-3 font-body text-[15px] text-white placeholder:text-white/35 transition-colors focus:border-accent focus:bg-white/[0.1] focus:outline-none focus:ring-1 focus:ring-accent"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-[12px] uppercase tracking-wider text-white/80">
                  Password
                </span>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-white/[0.06] py-3 pl-4 pr-12 font-body text-[15px] text-white placeholder:text-white/35 transition-colors focus:border-accent focus:bg-white/[0.1] focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-white/55 transition-colors hover:text-white"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-5 py-3.5 font-label text-[15px] font-semibold text-on-accent shadow-[0_8px_24px_rgba(165,199,106,0.28)] transition-[transform,background-color] hover:bg-accent-container active:scale-[0.98] disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                <span>
                  {loading ? "Authenticating..." : "Enter Admin Console"}
                </span>
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-center gap-2 border-t border-white/10 pt-5 text-center font-mono text-[11px] text-white/45">
              <Lock className="h-3 w-3 text-accent/80" />
              <span>Encrypted Session · TurfCraft Power Equipment</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
