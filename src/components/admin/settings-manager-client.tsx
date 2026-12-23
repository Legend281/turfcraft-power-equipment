"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Save,
  Loader2,
  CheckCircle2,
  Store,
  Truck,
  Phone,
  Mail,
  MapPin,
  Clock,
  ArrowUpRight,
  X,
} from "lucide-react";
import type { Database } from "@/types/database";

type StoreSettingsRow = Database["public"]["Tables"]["store_settings"]["Row"];

interface SettingsManagerClientProps {
  initialSettings: StoreSettingsRow;
}

export function SettingsManagerClient({
  initialSettings,
}: SettingsManagerClientProps) {
  const router = useRouter();
  const [storeName, setStoreName] = useState(initialSettings.store_name);
  const [supportEmail, setSupportEmail] = useState(
    initialSettings.support_email
  );
  const [supportPhone, setSupportPhone] = useState(
    initialSettings.support_phone
  );
  const [addressLine, setAddressLine] = useState(initialSettings.address_line);
  const [operatingHours, setOperatingHours] = useState(
    initialSettings.operating_hours
  );
  const [taxRatePct, setTaxRatePct] = useState(
    (initialSettings.default_tax_rate_bps / 100).toFixed(2)
  );
  const [freeGroundDollars, setFreeGroundDollars] = useState(
    (initialSettings.free_ground_threshold_cents / 100).toFixed(2)
  );
  const [flatLtlDollars, setFlatLtlDollars] = useState(
    (initialSettings.flat_ltl_rate_cents / 100).toFixed(2)
  );
  const [willCallEnabled, setWillCallEnabled] = useState(
    initialSettings.will_call_enabled
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeName,
          supportEmail,
          supportPhone,
          addressLine,
          operatingHours,
          defaultTaxRateBps: Math.round((Number(taxRatePct) || 0) * 100),
          freeGroundThresholdCents: Math.round(
            (Number(freeGroundDollars) || 0) * 100
          ),
          flatLtlRateCents: Math.round((Number(flatLtlDollars) || 0) * 100),
          willCallEnabled,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to update settings.");
        return;
      }
      setNotice("Store settings saved and synced live across your website.");
      router.refresh();
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 pb-20 lg:pb-6"
    >
      {/* Clean Page Header */}
      <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-headline text-[24px] font-bold tracking-[-0.02em] text-on-surface sm:text-[28px]">
            Store Settings
          </h1>
          <p className="mt-1 font-body text-[13.5px] text-on-surface-variant">
            Manage your business contact info, sales tax rate, and delivery defaults—synced live to your storefront and checkout.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="hidden items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-body text-[13.5px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.97] disabled:opacity-60 lg:inline-flex"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>{saving ? "Saving..." : "Save Settings"}</span>
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-error/30 bg-error-container px-4 py-3 font-body text-[13px] text-on-error-container">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {notice && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary-container px-4 py-3 font-body text-[13px] font-medium text-on-primary-container">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Card 1: Business & Contact Details */}
        <section className="flex flex-col gap-4 rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:p-6 xl:col-span-7">
          <div className="flex items-center gap-2.5 border-b border-outline-variant/70 pb-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-container/80 text-primary">
              <Store className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                Business &amp; Contact Info
              </h2>
              <p className="font-body text-[12px] text-on-surface-variant">
                Displayed in your website header, footer, contact page, and customer receipts
              </p>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
              Business Name *
            </label>
            <input
              required
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-[14px] text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                Support Email *
              </label>
              <input
                required
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-[13.5px] text-on-surface focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                Support Phone *
              </label>
              <input
                required
                type="text"
                value={supportPhone}
                onChange={(e) => setSupportPhone(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-[13.5px] text-on-surface focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
              Dealership / Warehouse Address *
            </label>
            <input
              required
              type="text"
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-[13.5px] text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
              Operating Hours *
            </label>
            <input
              required
              type="text"
              value={operatingHours}
              onChange={(e) => setOperatingHours(e.target.value)}
              className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-[13.5px] text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          {/* Live Contact Card Preview */}
          <div className="mt-1 rounded-xl border border-outline-variant/80 bg-surface-container-low/70 p-4">
            <span className="font-body text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
              Live Storefront Preview
            </span>
            <p className="mt-1.5 font-headline text-[14.5px] font-bold text-on-surface">
              {storeName || "TurfCraft Power Equipment"}
            </p>
            <div className="mt-2 grid grid-cols-1 gap-1.5 font-body text-[12.5px] text-on-surface-variant sm:grid-cols-2">
              <span className="inline-flex items-center gap-1.5 truncate">
                <Phone className="h-3.5 w-3.5 shrink-0 text-primary" />
                {supportPhone}
              </span>
              <span className="inline-flex items-center gap-1.5 truncate">
                <Mail className="h-3.5 w-3.5 shrink-0 text-primary" />
                {supportEmail}
              </span>
              <span className="inline-flex items-center gap-1.5 sm:col-span-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                {addressLine}
              </span>
              <span className="inline-flex items-center gap-1.5 sm:col-span-2">
                <Clock className="h-3.5 w-3.5 shrink-0 text-primary" />
                {operatingHours}
              </span>
            </div>
          </div>
        </section>

        {/* Card 2: Checkout Tax & Delivery Defaults */}
        <section className="flex flex-col gap-4 rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:p-6 xl:col-span-5 xl:self-start">
          <div className="flex items-center gap-2.5 border-b border-outline-variant/70 pb-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-container/80 text-primary">
              <Truck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                Tax &amp; Delivery Defaults
              </h2>
              <p className="font-body text-[12px] text-on-surface-variant">
                Used automatically by your checkout calculator
              </p>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
              Default Sales Tax Rate (%)
            </label>
            <input
              required
              type="number"
              step="0.01"
              min="0"
              max="30"
              value={taxRatePct}
              onChange={(e) => setTaxRatePct(e.target.value)}
              className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-[14px] text-on-surface focus:border-primary focus:outline-none"
            />
            <p className="mt-1 font-body text-[11.5px] text-on-surface-variant">
              Set to 0 if prices include tax or you don&apos;t charge sales tax.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                Free Parts Shipping ($)
              </label>
              <input
                required
                type="number"
                step="0.01"
                min="0"
                value={freeGroundDollars}
                onChange={(e) => setFreeGroundDollars(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2.5 font-mono text-[13.5px] text-on-surface focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                Flat LTL Freight ($)
              </label>
              <input
                required
                type="number"
                step="0.01"
                min="0"
                value={flatLtlDollars}
                onChange={(e) => setFlatLtlDollars(e.target.value)}
                className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2.5 font-mono text-[13.5px] text-on-surface focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-outline-variant/80 bg-surface-container-low/60 p-3.5">
            <input
              type="checkbox"
              checked={willCallEnabled}
              onChange={(e) => setWillCallEnabled(e.target.checked)}
              className="mt-0.5 rounded border-outline text-primary"
            />
            <div>
              <span className="block font-body text-[13.5px] font-semibold text-on-surface">
                Allow Local Showroom Pickup ($0)
              </span>
              <span className="block font-body text-[12px] text-on-surface-variant">
                Let nearby customers choose free pickup at your address during checkout.
              </span>
            </div>
          </label>

          <div className="border-t border-outline-variant/70 pt-3.5">
            <Link
              href="/admin/shipping"
              className="inline-flex items-center gap-1.5 font-body text-[13px] font-semibold text-primary hover:underline"
            >
              Configure Shipping Zones &amp; Carriers
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </div>

      {/* Mobile Sticky Bottom Save Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant bg-surface/95 p-3 backdrop-blur-md lg:hidden">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 font-body text-[14px] font-semibold text-on-primary shadow-sm active:scale-[0.98] disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>{saving ? "Saving..." : "Save Store Settings"}</span>
        </button>
      </div>
    </form>
  );
}
