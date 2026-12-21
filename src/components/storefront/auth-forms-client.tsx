"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
} from "lucide-react";

type AuthMode = "login" | "register" | "forgot";

export function AuthFormsClient({ mode }: { mode: AuthMode }) {
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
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

    setError(null);
    if (mode === "login") {
      setNotice(
        "Supabase Authentication is not configured in local development preview yet. Once you connect your Supabase keys in Phase 4, this form signs you in directly via Supabase Auth with full Row Level Security."
      );
    } else if (mode === "register") {
      setNotice(
        "Account validation passed. Live account creation and verification emails activate once Supabase Auth and Resend are connected in Phase 4."
      );
    } else {
      setNotice(
        "Password reset validation passed. Live password-reset emails activate once Supabase Auth is connected in Phase 4."
      );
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
              : "Reset Your Password"}
        </h1>
        <p className="font-body text-body-sm text-on-surface-variant">
          {mode === "login"
            ? "Track orders, manage saved delivery addresses, and view your wishlist."
            : mode === "register"
              ? "Save addresses, speed up checkout, and track commercial or residential orders."
              : "Enter your account email and we will send a secure password reset link."}
        </p>
      </div>

      {error && (
        <div className="p-gutter-sm bg-error-container text-on-error-container rounded font-body text-body-sm">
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
            <Link
              href="/account"
              className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline"
            >
              <span>Preview Customer Account Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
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
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Curt Dorsey / Greenfield Turf LLC"
              className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>
        )}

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

        {mode !== "forgot" && (
          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-on-surface uppercase">
                Password *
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

        <button
          type="submit"
          className="w-full mt-1 py-3 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-secondary active:scale-[0.99] transition-all"
        >
          {mode === "login"
            ? "Sign In"
            : mode === "register"
              ? "Create Account"
              : "Send Password Reset Link"}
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
