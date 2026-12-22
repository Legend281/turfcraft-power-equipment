"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2, CheckCircle2 } from "lucide-react";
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
  const [tagline, setTagline] = useState(initialSettings.tagline);
  const [logoUrl, setLogoUrl] = useState(
    initialSettings.logo_url ?? "/images/turfcraft-logo.png"
  );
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
  const [currency, setCurrency] = useState(initialSettings.currency);
  const [taxRatePct, setTaxRatePct] = useState(
    (initialSettings.default_tax_rate_bps / 100).toFixed(2)
  );
  const [announcementTag, setAnnouncementTag] = useState(
    initialSettings.announcement_tag
  );
  const [announcementMessage, setAnnouncementMessage] = useState(
    initialSettings.announcement_message
  );
  const [announcementActive, setAnnouncementActive] = useState(
    initialSettings.announcement_active
  );
  const [freeGroundDollars, setFreeGroundDollars] = useState(
    (initialSettings.free_ground_threshold_cents / 100).toFixed(2)
  );
  const [flatLtlDollars, setFlatLtlDollars] = useState(
    (initialSettings.flat_ltl_rate_cents / 100).toFixed(2)
  );
  const [sameDayCutoffLabel, setSameDayCutoffLabel] = useState(
    initialSettings.same_day_cutoff_label
  );
  const [willCallEnabled, setWillCallEnabled] = useState(
    initialSettings.will_call_enabled
  );
  const [autoTaxExemptFleet, setAutoTaxExemptFleet] = useState(
    initialSettings.auto_tax_exempt_fleet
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
          tagline,
          logoUrl: logoUrl.trim() || null,
          supportEmail,
          supportPhone,
          addressLine,
          operatingHours,
          currency,
          defaultTaxRateBps: Math.round((Number(taxRatePct) || 0) * 100),
          announcementTag,
          announcementMessage,
          announcementActive,
          freeGroundThresholdCents: Math.round(
            (Number(freeGroundDollars) || 0) * 100
          ),
          flatLtlRateCents: Math.round((Number(flatLtlDollars) || 0) * 100),
          sameDayCutoffLabel,
          willCallEnabled,
          autoTaxExemptFleet,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to update settings.");
        return;
      }
      setNotice("Store settings updated across the live platform.");
      router.refresh();
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="font-label text-label-sm uppercase tracking-wider text-primary">
            Dealership Configuration
          </span>
          <h1 className="mt-0.5 font-headline text-headline-lg text-on-surface">
            Store Settings
          </h1>
          <p className="mt-1 font-body text-body-sm text-on-surface-variant">
            Update business address, support phone, email, announcement banner,
            tax rate, and freight thresholds without touching code.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary hover:bg-secondary disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save Store Settings
        </button>
      </div>

      {error && (
        <div className="rounded border border-error/30 bg-error-container px-4 py-3 font-body text-body-sm text-on-error-container">
          {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded border border-primary/30 bg-primary-container px-4 py-3 font-body text-body-sm text-on-primary-container">
          <CheckCircle2 className="h-4 w-4" />
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Identity & Contact */}
        <section className="flex flex-col gap-4 rounded border border-outline-variant bg-surface p-6">
          <h2 className="font-headline text-headline-sm text-on-surface">
            Business Identity &amp; Contact
          </h2>

          <div>
            <label className="mb-1 block font-label text-label-sm">
              Store Name
            </label>
            <input
              required
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-label text-label-sm">
              Tagline
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-label text-label-sm">
              Logo Path / URL
            </label>
            <input
              type="text"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Support Email
              </label>
              <input
                required
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Support Phone
              </label>
              <input
                required
                type="text"
                value={supportPhone}
                onChange={(e) => setSupportPhone(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-label text-label-sm">
              Dealership / Warehouse Address
            </label>
            <input
              required
              type="text"
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-label text-label-sm">
              Operating Hours
            </label>
            <input
              required
              type="text"
              value={operatingHours}
              onChange={(e) => setOperatingHours(e.target.value)}
              className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>
        </section>

        {/* Shipping, Tax & Announcement */}
        <section className="flex flex-col gap-4 rounded border border-outline-variant bg-surface p-6">
          <h2 className="font-headline text-headline-sm text-on-surface">
            Shipping, Tax &amp; Storefront Banner
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Currency (ISO)
              </label>
              <input
                required
                maxLength={3}
                type="text"
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Default Tax Rate (%)
              </label>
              <input
                required
                type="number"
                step="0.01"
                min="0"
                max="30"
                value={taxRatePct}
                onChange={(e) => setTaxRatePct(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Free Parcel Threshold ($)
              </label>
              <input
                required
                type="number"
                step="0.01"
                min="0"
                value={freeGroundDollars}
                onChange={(e) => setFreeGroundDollars(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Flat LTL Freight Rate ($)
              </label>
              <input
                required
                type="number"
                step="0.01"
                min="0"
                value={flatLtlDollars}
                onChange={(e) => setFlatLtlDollars(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-label text-label-sm">
              Same-Day Dispatch Cutoff Label
            </label>
            <input
              type="text"
              value={sameDayCutoffLabel}
              onChange={(e) => setSameDayCutoffLabel(e.target.value)}
              className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>

          <div className="flex flex-col gap-2 border-t border-outline-variant pt-4">
            <label className="flex items-center gap-2 font-body text-body-sm">
              <input
                type="checkbox"
                checked={willCallEnabled}
                onChange={(e) => setWillCallEnabled(e.target.checked)}
                className="rounded border-outline text-primary"
              />
              Enable Local Showroom Will-Call Pickup
            </label>
            <label className="flex items-center gap-2 font-body text-body-sm">
              <input
                type="checkbox"
                checked={autoTaxExemptFleet}
                onChange={(e) => setAutoTaxExemptFleet(e.target.checked)}
                className="rounded border-outline text-primary"
              />
              Auto-apply tax exemption for verified Commercial Fleet accounts
            </label>
          </div>

          <div className="flex flex-col gap-3 border-t border-outline-variant pt-4">
            <label className="flex items-center gap-2 font-label text-label-sm">
              <input
                type="checkbox"
                checked={announcementActive}
                onChange={(e) => setAnnouncementActive(e.target.checked)}
                className="rounded border-outline text-primary"
              />
              Show Storefront Announcement Banner
            </label>
            <input
              type="text"
              value={announcementTag}
              onChange={(e) => setAnnouncementTag(e.target.value)}
              placeholder="Banner Tag (e.g. Spring Fleet Event)"
              className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
            />
            <input
              type="text"
              value={announcementMessage}
              onChange={(e) => setAnnouncementMessage(e.target.value)}
              placeholder="Announcement message..."
              className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>
        </section>
      </div>
    </form>
  );
}
