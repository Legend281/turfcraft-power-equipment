"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

type AuthMode = "login" | "register" | "forgot" | "reset";

export function AuthFormsClient({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const { isConfigured } = getSupabasePublicEnv();

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (mode !== "reset" && !email.trim()) {
      setError("Please enter a valid email address.");
      return;
    }
    if (mode === "register" && !fullName.trim()) {
      setError("Please enter your full name or company name.");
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
        "Supabase credentials are not set in this environment yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to activate live sign-in, registration, and password recovery."
      );
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const origin = window.location.origin;

      if (mode === "login") {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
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
          email: email.trim(),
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
          email.trim(),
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

  return (
    <div className="bg-surface border border-outline-variant rounded-md p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg shadow-sm">
      <div className="flex flex-col gap-1 border-b border-outline-variant pb-gutter-md">
        <div className="inline-flex items-center gap-1.5 font-label text-label-sm text-primary uppercase">
          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Customer &amp; Fleet Portal</span>
        </div>
        <h1 className="font-headline text-headline-md text-on-surface">
          {mode === "login"
            ? "Sign In to Your Account"
            : mode === "register"
              ? "Create Your Account"
              : mode === "forgot"
                ? "Reset Your Password"
                : "Choose a New Password"}
        </h1>
        <p className="font-body text-body-sm text-on-surface-variant">
          {mode === "login"
            ? "Track orders, manage saved delivery addresses, and sync your cart & wishlist."
            : mode === "register"
              ? "Save shipping addresses, manage your mower garage, and track commercial or residential orders."
              : mode === "forgot"
                ? "Enter your account email and we will send a secure password reset link."
                : "Enter a new password of at least 8 characters for your account."}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="p-gutter-sm bg-error-container text-on-error-container rounded font-body text-body-sm"
        >
          {error}
        </div>
      )}

      {notice && (
        <div className="p-gutter-md bg-surface-container border border-primary/30 rounded flex items-start gap-gutter-sm">
          <CheckCircle2
            className="w-5 h-5 text-primary shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="flex flex-col gap-2 font-body text-body-sm text-on-surface">
            <p>{notice}</p>
            {!isConfigured && (
              <Link
                href="/account"
                className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline"
              >
                <span>Preview Customer Account Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
        {mode === "register" && (
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-on-surface uppercase">
              Full Name or Business Name *
            </span>
            <input
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Jordan Miller / Miller Turf Care"
              className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>
        )}

        {mode !== "reset" && (
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-on-surface uppercase">
              Email Address *
            </span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>
        )}

        {mode !== "forgot" && (
          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-on-surface uppercase">
                {mode === "reset" ? "New Password *" : "Password *"}
              </span>
              {mode === "login" && (
                <Link
                  href="/forgot-password"
                  className="font-label text-label-sm text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              )}
            </div>
            <div className="relative flex items-center">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full pl-3 pr-10 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 p-1 text-on-surface-variant hover:text-on-surface"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </label>
        )}

        {mode === "reset" && (
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-on-surface uppercase">
              Confirm New Password *
            </span>
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
              className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full mt-1 py-3 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-secondary active:scale-[0.98] disabled:opacity-60 transition-[transform,background-color] inline-flex items-center justify-center gap-2"
        >
          {submitting && (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          )}
          <span>
            {mode === "login"
              ? "Sign In"
              : mode === "register"
                ? "Create Account"
                : mode === "forgot"
                  ? "Send Password Reset Link"
                  : "Save New Password"}
          </span>
        </button>
      </form>

      <div className="pt-gutter-md border-t border-outline-variant flex flex-col gap-gutter-sm text-center font-body text-body-sm text-on-surface-variant">
        {mode === "login" ? (
          <p>
            New to TurfCraft Power Equipment?{" "}
            <Link
              href="/register"
              className="font-label text-primary hover:underline"
            >
              Create an account
            </Link>
          </p>
        ) : (
          <p>
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-label text-primary hover:underline"
            >
              Sign in here
            </Link>
          </p>
        )}
        <p className="inline-flex items-center justify-center gap-1.5 text-xs text-on-surface-variant">
          <ShieldCheck className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
          <span>Protected by Supabase Auth &amp; Row Level Security</span>
        </p>
      </div>
    </div>
  );
}
