"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

type AuthMode = "login" | "register" | "forgot" | "reset";

const MODE_COPY: Record<
  AuthMode,
  {
    pill: string;
    heroTitle: string;
    heroBody: string;
    cardEyebrow: string;
    cardTitle: string;
    submitIdle: string;
    submitBusy: string;
  }
> = {
  login: {
    pill: "Customer & Fleet Garage",
    heroTitle: "Welcome Back to the Yard.",
    heroBody:
      "Track mower freight and parcel shipments in real time, access saved jobsite addresses, and sync your parts cart across devices.",
    cardEyebrow: "Member Sign In",
    cardTitle: "Sign In",
    submitIdle: "Sign In to Account",
    submitBusy: "Signing In...",
  },
  register: {
    pill: "TurfCraft Member Access",
    heroTitle: "Built for Crews & Homeowners.",
    heroBody:
      "Create a free TurfCraft account to save delivery addresses, bookmark OEM parts and salvage units, and speed through repeat orders.",
    cardEyebrow: "Free Account",
    cardTitle: "Create Account",
    submitIdle: "Create My Account",
    submitBusy: "Creating Account...",
  },
  forgot: {
    pill: "Secure Account Recovery",
    heroTitle: "Recover Your Account.",
    heroBody:
      "Enter the email address linked to your TurfCraft account and we will send a secure one-time password reset link straight to your inbox.",
    cardEyebrow: "Password Reset",
    cardTitle: "Forgot Password",
    submitIdle: "Send Reset Link",
    submitBusy: "Sending Link...",
  },
  reset: {
    pill: "Secure Account Recovery",
    heroTitle: "Set a Fresh Password.",
    heroBody:
      "Choose a strong new password of at least 8 characters to keep your orders, saved addresses, and account history protected.",
    cardEyebrow: "Security Update",
    cardTitle: "New Password",
    submitIdle: "Save New Password",
    submitBusy: "Updating Password...",
  },
};

export function AuthFormsClient({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const { isConfigured } = getSupabasePublicEnv();
  const copy = MODE_COPY[mode];

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const [showResendOption, setShowResendOption] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (mode !== "login") return;
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(
      window.location.hash.replace(/^#/, "")
    );
    const queryErr = params.get("error");
    const hashErrCode = hashParams.get("error_code");
    const hashErrDesc = hashParams.get("error_description");

    if (
      queryErr === "auth_callback_failed" ||
      hashErrCode === "otp_expired" ||
      hashErrCode === "access_denied"
    ) {
      setError(
        hashErrDesc
          ? `${hashErrDesc.replace(/\+/g, " ")}. Enter your email below to sign in or resend a fresh verification link.`
          : "That email verification link has expired or was already used. Sign in below or request a fresh verification email."
      );
      setShowResendOption(true);
    }
  }, [mode]);

  async function handleResendVerification() {
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError("Enter your account email address first, then click Resend.");
      return;
    }
    if (!isConfigured) return;
    setResending(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error: resendErr } = await supabase.auth.resend({
        type: "signup",
        email: email.trim().toLowerCase(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/account`,
        },
      });
      if (resendErr) {
        setError(resendErr.message);
        return;
      }
      setNotice(
        `A fresh verification email has been sent to ${email.trim()}. Open the newest email and click the link right away.`
      );
      setShowResendOption(false);
    } catch {
      setError("Could not resend verification email. Please try again.");
    } finally {
      setResending(false);
    }
  }

  const passwordLongEnough = password.length >= 8;
  const passwordsMatch =
    mode !== "reset" || (confirmPassword.length > 0 && password === confirmPassword);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (mode !== "reset" && !email.trim()) {
      setError("Please enter a valid email address.");
      return;
    }
    if (mode === "register" && !fullName.trim()) {
      setError("Please enter your full name or business name.");
      return;
    }
    if (mode !== "forgot" && password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (mode === "reset" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!isConfigured) {
      setNotice(
        "Customer sign-in is temporarily unavailable. You can still place orders via guest checkout or contact our parts desk for help."
      );
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const origin = window.location.origin;

      if (mode === "login") {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (signInErr) {
          setError(signInErr.message);
          return;
        }

        // Merge guest cart into authenticated user cart cleanly
        await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "merge" }),
        }).catch(() => {});

        const params = new URLSearchParams(window.location.search);
        const rawRedirect = params.get("redirect") ?? "/account";
        const safeRedirect =
          rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
            ? rawRedirect
            : "/account";

        router.push(safeRedirect);
        router.refresh();
        return;
      }

      if (mode === "register") {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            emailRedirectTo: `${origin}/auth/callback?next=/account`,
            data: {
              full_name: fullName.trim(),
            },
          },
        });
        if (signUpErr) {
          setError(signUpErr.message);
          return;
        }
        if (data.session) {
          await fetch("/api/cart", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "merge" }),
          }).catch(() => {});
          router.push("/account");
          router.refresh();
          return;
        }
        setNotice(
          `Account created for ${email.trim()}. Check your inbox for the verification link to complete sign-in.`
        );
        return;
      }

      if (mode === "forgot") {
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
          email.trim().toLowerCase(),
          {
            redirectTo: `${origin}/auth/callback?next=/reset-password`,
          }
        );
        if (resetErr) {
          setError(resetErr.message);
          return;
        }
        setNotice(
          `If an account exists for ${email.trim()}, a password reset link has been sent. Check your inbox and spam folder.`
        );
        return;
      }

      if (mode === "reset") {
        const { error: updateErr } = await supabase.auth.updateUser({
          password,
        });
        if (updateErr) {
          setError(updateErr.message);
          return;
        }
        setNotice("Your password has been updated. Redirecting to your account...");
        setTimeout(() => {
          router.push("/account");
          router.refresh();
        }, 1200);
      }
    } catch {
      setError("Unable to reach authentication service. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const HeaderIcon =
    mode === "login"
      ? UserCheck
      : mode === "register"
        ? UserPlus
        : mode === "forgot"
          ? KeyRound
          : ShieldCheck;

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#080F0B] px-4 pb-12 pt-20 sm:px-8 lg:py-10">
      {/* Full-Bleed Exclusive Customer Showroom Background */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/banners/auth-showroom-bg.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-[1.02] object-cover object-center"
      />

      {/* Directional Architectural Vignette for Crisp Legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#070E0A]/84 via-[#0D1E15]/56 to-[#060C08]/68"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(165,199,106,0.13),transparent_48%)]"
      />

      {/* Minimal Back-to-Store Escape Hatch */}
      <div className="absolute left-4 top-4 z-20 sm:left-8 sm:top-7">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0D1611]/70 px-3.5 py-2 font-label text-[12px] font-medium text-white/85 backdrop-blur-md transition-[transform,background-color,border-color,color] duration-150 hover:border-accent/40 hover:bg-[#0D1611]/90 hover:text-white active:scale-[0.97]"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          <span>Back to Store</span>
        </Link>
      </div>

      {/* Centered Two-Column Executive Frame (Zero Header, Zero Footer) */}
      <div className="relative z-10 grid w-full max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Editorial Brand Column (Desktop) */}
        <div className="hidden flex-col gap-8 lg:col-span-6 lg:flex">
          <div>
            <Link
              href="/"
              className="inline-block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              aria-label="TurfCraft Power Equipment Home"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/turfcraft-logo-dark.png"
                alt="TurfCraft Power Equipment"
                className="h-24 w-auto object-contain drop-shadow-[0_6px_28px_rgba(0,0,0,0.55)]"
              />
            </Link>
          </div>

          <div className="flex flex-col gap-4">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-accent/30 bg-primary/50 px-3.5 py-1.5 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-accent shadow-[0_0_8px_#A5C76A]" />
              <span className="font-label text-[11px] uppercase tracking-[0.18em] text-accent">
                {copy.pill}
              </span>
            </div>

            <h1 className="font-display text-[42px] font-bold leading-[1.08] tracking-[-0.025em] text-white text-balance">
              {copy.heroTitle}
            </h1>

            <p className="max-w-md font-body text-[15px] leading-relaxed text-white/75">
              {copy.heroBody}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
            <div>
              <span className="block font-mono text-[11px] uppercase tracking-wider text-accent">
                Orders
              </span>
              <span className="mt-1 block font-title text-title-sm text-white">
                Parcel &amp; LTL Live
              </span>
            </div>
            <div>
              <span className="block font-mono text-[11px] uppercase tracking-wider text-accent">
                Catalog
              </span>
              <span className="mt-1 block font-title text-title-sm text-white">
                45 Mower &amp; Engine Brands
              </span>
            </div>
            <div>
              <span className="block font-mono text-[11px] uppercase tracking-wider text-accent">
                Checkout
              </span>
              <span className="mt-1 block font-title text-title-sm text-white">
                Guest or Saved
              </span>
            </div>
          </div>
        </div>

        {/* Right Frosted Glass Auth Card */}
        <div className="mx-auto w-full max-w-[448px] lg:col-span-6 lg:mx-0 lg:ml-auto">
          <div className="overflow-hidden rounded-xl border border-white/15 bg-[#0D1611]/82 p-6 shadow-[0_32px_90px_rgba(0,0,0,0.65)] backdrop-blur-2xl sm:p-9">
            {/* Mobile Logo */}
            <div className="mb-6 flex justify-center lg:hidden">
              <Link href="/" aria-label="TurfCraft Power Equipment Home">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/turfcraft-logo-dark.png"
                  alt="TurfCraft Power Equipment"
                  className="h-20 w-auto object-contain"
                />
              </Link>
            </div>

            {/* Segmented Mode Switcher for Sign In / Create Account */}
            {(mode === "login" || mode === "register") && (
              <div
                role="tablist"
                aria-label="Account access mode"
                className="mb-6 grid grid-cols-2 gap-1 rounded-lg border border-white/10 bg-white/[0.04] p-1"
              >
                <Link
                  href="/login"
                  role="tab"
                  aria-selected={mode === "login"}
                  className={`flex items-center justify-center rounded-md py-2 font-label text-[13px] font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.98] ${
                    mode === "login"
                      ? "bg-accent text-on-accent shadow-[0_4px_14px_rgba(165,199,106,0.28)]"
                      : "text-white/65 hover:text-white"
                  }`}
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  role="tab"
                  aria-selected={mode === "register"}
                  className={`flex items-center justify-center rounded-md py-2 font-label text-[13px] font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.98] ${
                    mode === "register"
                      ? "bg-accent text-on-accent shadow-[0_4px_14px_rgba(165,199,106,0.28)]"
                      : "text-white/65 hover:text-white"
                  }`}
                >
                  Create Account
                </Link>
              </div>
            )}

            <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-5">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                  {copy.cardEyebrow}
                </span>
                <h2 className="mt-1 font-headline text-[26px] font-bold leading-tight tracking-tight text-white">
                  {copy.cardTitle}
                </h2>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-accent/25 bg-primary/70 text-accent">
                <HeaderIcon className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 flex flex-col gap-2.5 rounded-lg border border-red-400/30 bg-red-950/60 px-4 py-3 font-body text-body-sm text-red-200"
              >
                <span>{error}</span>
                {mode === "login" && showResendOption && (
                  <button
                    type="button"
                    disabled={resending}
                    onClick={handleResendVerification}
                    className="self-start rounded-md border border-accent/40 bg-primary/70 px-3 py-1.5 font-label text-xs font-semibold text-accent transition-colors hover:bg-primary disabled:opacity-60"
                  >
                    {resending
                      ? "Sending fresh link..."
                      : "Resend Verification Email"}
                  </button>
                )}
              </div>
            )}

            {notice && (
              <div className="mb-5 flex items-start gap-3 rounded-lg border border-accent/35 bg-primary/45 px-4 py-3.5 font-body text-body-sm text-white/95">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">{notice}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {mode === "register" && (
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] uppercase tracking-wider text-white/80">
                    Full Name or Business Name
                  </span>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Jordan Miller / Miller Turf Care"
                    className="w-full rounded-lg border border-white/15 bg-white/[0.06] px-4 py-3 font-body text-[15px] text-white placeholder:text-white/35 transition-colors focus:border-accent focus:bg-white/[0.1] focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                </label>
              )}

              {mode !== "reset" && (
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] uppercase tracking-wider text-white/80">
                    Email Address
                  </span>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-white/15 bg-white/[0.06] px-4 py-3 font-body text-[15px] text-white placeholder:text-white/35 transition-colors focus:border-accent focus:bg-white/[0.1] focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                </label>
              )}

              {mode !== "forgot" && (
                <label className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-[12px] uppercase tracking-wider text-white/80">
                      {mode === "reset" ? "New Password" : "Password"}
                    </span>
                    {mode === "login" && (
                      <Link
                        href="/forgot-password"
                        className="font-label text-[12px] text-accent/90 transition-colors hover:text-accent hover:underline"
                      >
                        Forgot password?
                      </Link>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete={
                        mode === "login" ? "current-password" : "new-password"
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        mode === "login"
                          ? "Enter your password"
                          : "Minimum 8 characters"
                      }
                      className="w-full rounded-lg border border-white/15 bg-white/[0.06] py-3 pl-4 pr-12 font-body text-[15px] text-white placeholder:text-white/35 transition-colors focus:border-accent focus:bg-white/[0.1] focus:outline-none focus:ring-1 focus:ring-accent"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-white/55 transition-colors hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {(mode === "register" || mode === "reset") && (
                    <span
                      className={`mt-0.5 inline-flex items-center gap-1.5 font-mono text-[11px] transition-colors ${
                        passwordLongEnough ? "text-accent" : "text-white/45"
                      }`}
                    >
                      <Check
                        className={`h-3 w-3 ${
                          passwordLongEnough ? "opacity-100" : "opacity-40"
                        }`}
                        aria-hidden="true"
                      />
                      <span>At least 8 characters</span>
                    </span>
                  )}
                </label>
              )}

              {mode === "reset" && (
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-[12px] uppercase tracking-wider text-white/80">
                    Confirm New Password
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    className={`w-full rounded-lg border bg-white/[0.06] px-4 py-3 font-body text-[15px] text-white placeholder:text-white/35 transition-colors focus:bg-white/[0.1] focus:outline-none focus:ring-1 ${
                      confirmPassword.length > 0 && !passwordsMatch
                        ? "border-red-400/50 focus:border-red-400 focus:ring-red-400"
                        : "border-white/15 focus:border-accent focus:ring-accent"
                    }`}
                  />
                </label>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-5 py-3.5 font-label text-[15px] font-semibold text-on-accent shadow-[0_8px_24px_rgba(165,199,106,0.28)] transition-[transform,background-color] duration-150 hover:bg-accent-container active:scale-[0.98] disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Lock className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{submitting ? copy.submitBusy : copy.submitIdle}</span>
                {!submitting && (
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </form>

            <div className="mt-6 flex flex-col gap-3 border-t border-white/10 pt-5 text-center">
              {(mode === "forgot" || mode === "reset") && (
                <p className="font-body text-[13px] text-white/65">
                  Remembered your password?{" "}
                  <Link
                    href="/login"
                    className="font-label font-medium text-accent transition-colors hover:underline"
                  >
                    Back to Sign In
                  </Link>
                </p>
              )}

              {(mode === "login" || mode === "register") && (
                <p className="font-body text-[13px] text-white/60">
                  Just checking an order?{" "}
                  <Link
                    href="/order-tracking"
                    className="font-label font-medium text-white/90 transition-colors hover:text-accent hover:underline"
                  >
                    Track Order as Guest
                  </Link>
                </p>
              )}

              <div className="flex items-center justify-center gap-2 font-mono text-[11px] text-white/45">
                <Lock className="h-3 w-3 text-accent/80" aria-hidden="true" />
                <span>Encrypted Session · TurfCraft Power Equipment</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
