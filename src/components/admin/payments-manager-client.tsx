"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { formatMoney } from "@/lib/utils";
import type { MoonPayConfig } from "@/types/database";

export interface PaymentLedgerRow {
  id: string;
  orderNumber: string;
  customerEmail: string;
  provider: string;
  providerSessionId: string | null;
  providerTransactionId: string | null;
  amountCents: number;
  status: string;
  settlementMode: string | null;
  webhookReceivedAt: string | null;
  createdAt: string;
}

interface PaymentsManagerClientProps {
  initialConfig: MoonPayConfig;
  envStatus: {
    providerMode: string;
    hasMoonPayApiKey: boolean;
    hasMoonPayWebhookSecret: boolean;
    hasResendKey: boolean;
  };
  payments: PaymentLedgerRow[];
}

export function PaymentsManagerClient({
  initialConfig,
  envStatus,
  payments,
}: PaymentsManagerClientProps) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(initialConfig.enabled);
  const [mode, setMode] = useState<"sandbox" | "live">(initialConfig.mode);
  const [minDollars, setMinDollars] = useState(
    (initialConfig.min_order_cents / 100).toFixed(2)
  );
  const [maxDollars, setMaxDollars] = useState(
    (initialConfig.max_order_cents / 100).toFixed(2)
  );
  const [enabledRegions, setEnabledRegions] = useState(
    initialConfig.enabled_regions.join(", ")
  );
  const [restrictedRegions, setRestrictedRegions] = useState(
    initialConfig.restricted_regions.join(", ")
  );
  const [settlementMode, setSettlementMode] = useState(
    initialConfig.settlement_mode
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const settledCents = payments
    .filter((p) => p.status === "paid")
    .reduce((s, p) => s + p.amountCents, 0);
  const pendingCents = payments
    .filter((p) => p.status === "pending" || p.status === "initiated")
    .reduce((s, p) => s + p.amountCents, 0);
  const moonpaySettledCents = payments
    .filter((p) => p.status === "paid" && p.provider === "moonpay_commerce")
    .reduce((s, p) => s + p.amountCents, 0);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/payments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled,
          mode,
          minOrderCents: Math.round((Number(minDollars) || 0) * 100),
          maxOrderCents: Math.round((Number(maxDollars) || 0) * 100),
          enabledRegions: enabledRegions
            .split(",")
            .map((s) => s.trim().toUpperCase())
            .filter(Boolean),
          restrictedRegions: restrictedRegions
            .split(",")
            .map((s) => s.trim().toUpperCase())
            .filter(Boolean),
          settlementMode,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to update payment rules.");
        return;
      }
      setNotice("MoonPay Commerce eligibility rules saved.");
      router.refresh();
    } catch {
      setError("Network error saving payment rules.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <span className="font-label text-label-sm uppercase tracking-wider text-primary">
          Multi-Rail Checkout &amp; Webhooks
        </span>
        <h1 className="mt-0.5 font-headline text-headline-lg text-on-surface">
          Payments &amp; MoonPay Commerce
        </h1>
      </div>

      {/* Live KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded border border-outline-variant bg-surface p-4">
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            Verified Paid Volume
          </span>
          <p className="mt-1 font-headline text-headline-md tabular-nums text-primary">
            {formatMoney(settledCents)}
          </p>
        </div>
        <div className="rounded border border-outline-variant bg-surface p-4">
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            Pending Sessions
          </span>
          <p className="mt-1 font-headline text-headline-md tabular-nums text-on-surface">
            {formatMoney(pendingCents)}
          </p>
        </div>
        <div className="rounded border border-outline-variant bg-surface p-4">
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            MoonPay Paid Volume
          </span>
          <p className="mt-1 font-headline text-headline-md tabular-nums text-on-surface">
            {formatMoney(moonpaySettledCents)}
          </p>
        </div>
        <div className="rounded border border-outline-variant bg-surface p-4">
          <span className="font-label text-label-sm uppercase text-on-surface-variant">
            Total Sessions Logged
          </span>
          <p className="mt-1 font-headline text-headline-md tabular-nums text-on-surface">
            {payments.length}
          </p>
        </div>
      </div>

      {/* Configuration & Environment Diagnostics */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="flex flex-col gap-4 rounded border border-outline-variant bg-surface p-6 xl:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-outline-variant pb-3">
            <div>
              <h2 className="font-headline text-headline-sm text-on-surface">
                MoonPay Commerce Eligibility Rules
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Applied live on Checkout before initiating a payment session.
              </p>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary hover:bg-secondary disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Rules
            </button>
          </div>

          {error && (
            <div className="rounded bg-error-container px-3 py-2 font-body text-body-sm text-on-error-container">
              {error}
            </div>
          )}
          {notice && (
            <div className="flex items-center gap-2 rounded bg-primary-container px-3 py-2 font-body text-body-sm text-on-primary-container">
              <CheckCircle2 className="h-4 w-4" />
              {notice}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex items-center gap-2 font-body text-body-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="rounded border-outline text-primary"
              />
              Enable MoonPay Commerce on Storefront Checkout
            </label>

            <div>
              <label className="mb-1 block font-label text-label-sm">
                Operating Mode
              </label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as "sandbox" | "live")}
                className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
              >
                <option value="sandbox">
                  Sandbox / Development Test Mode
                </option>
                <option value="live">
                  Live Production (Requires Approved Credentials)
                </option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-label text-label-sm">
                Approved Settlement Configuration
              </label>
              <input
                type="text"
                value={settlementMode}
                onChange={(e) => setSettlementMode(e.target.value)}
                placeholder="pending_merchant_approval"
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>

            <div>
              <label className="mb-1 block font-label text-label-sm">
                Min Order Threshold ($)
              </label>
              <input
                type="number"
                step="0.01"
                value={minDollars}
                onChange={(e) => setMinDollars(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>

            <div>
              <label className="mb-1 block font-label text-label-sm">
                Max Single Transaction ($)
              </label>
              <input
                type="number"
                step="0.01"
                value={maxDollars}
                onChange={(e) => setMaxDollars(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block font-label text-label-sm">
                Enabled US States (comma-separated)
              </label>
              <input
                type="text"
                value={enabledRegions}
                onChange={(e) => setEnabledRegions(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block font-label text-label-sm">
                Restricted US States (comma-separated)
              </label>
              <input
                type="text"
                value={restrictedRegions}
                onChange={(e) => setRestrictedRegions(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
          </div>
        </form>

        {/* Server Environment Readiness */}
        <div className="flex flex-col gap-4 rounded border border-outline-variant bg-surface p-6 xl:col-span-5">
          <h2 className="border-b border-outline-variant pb-3 font-headline text-headline-sm text-on-surface">
            Server Credentials &amp; Webhooks
          </h2>
          <div className="flex flex-col divide-y divide-outline-variant text-body-sm">
            <div className="flex items-center justify-between py-2.5">
              <span>PAYMENT_PROVIDER_MODE</span>
              <span className="rounded bg-surface-container px-2 py-0.5 font-mono text-mono-sm uppercase">
                {envStatus.providerMode}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span>MoonPay API Key &amp; Secret</span>
              {envStatus.hasMoonPayApiKey ? (
                <span className="inline-flex items-center gap-1 text-success font-label text-[12px]">
                  <ShieldCheck className="h-4 w-4" /> Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-warning font-label text-[12px]">
                  <AlertTriangle className="h-4 w-4" /> Sandbox Mode
                </span>
              )}
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span>MoonPay Webhook Secret</span>
              {envStatus.hasMoonPayWebhookSecret ? (
                <span className="inline-flex items-center gap-1 text-success font-label text-[12px]">
                  <ShieldCheck className="h-4 w-4" /> Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-warning font-label text-[12px]">
                  <AlertTriangle className="h-4 w-4" /> Pending
                </span>
              )}
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span>Resend Transactional Email</span>
              {envStatus.hasResendKey ? (
                <span className="inline-flex items-center gap-1 text-success font-label text-[12px]">
                  <ShieldCheck className="h-4 w-4" /> Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-on-surface-variant font-label text-[12px]">
                  Optional (Not Set)
                </span>
              )}
            </div>
          </div>

          <div className="rounded border border-outline-variant bg-surface-container-low p-3.5 text-[12px] text-on-surface-variant">
            <strong className="block font-label uppercase text-on-surface">
              Webhook Endpoint URL
            </strong>
            <code className="mt-1 block break-all font-mono text-primary">
              /api/webhooks/payments/moonpay_commerce
            </code>
            <p className="mt-1.5">
              Never store Bitcoin wallet private keys on the server. Settlement
              wallets are configured solely inside your approved merchant portal.
            </p>
          </div>
        </div>
      </div>

      {/* Transactions Ledger */}
      <section className="overflow-hidden rounded border border-outline-variant bg-surface">
        <div className="border-b border-outline-variant px-6 py-4">
          <h2 className="font-headline text-headline-sm text-on-surface">
            Payment Transactions Ledger
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body text-body-sm">
            <thead className="border-b border-outline-variant bg-surface-container-low font-label text-[11px] uppercase text-on-surface-variant">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Provider &amp; Ref</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Webhook Verified</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {payments.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-on-surface-variant"
                  >
                    No payment sessions recorded yet.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3">
                      <div className="font-mono text-mono-sm text-primary">
                        {p.orderNumber}
                      </div>
                      <div className="text-[11px] text-on-surface-variant">
                        {p.customerEmail}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-on-surface">
                        {p.provider}
                      </div>
                      <div className="font-mono text-[11px] text-on-surface-variant">
                        {p.providerTransactionId || p.providerSessionId || "—"}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 font-label text-[11px] uppercase ${
                          p.status === "paid"
                            ? "bg-primary-container text-on-primary-container"
                            : p.status === "failed" || p.status === "expired"
                              ? "bg-error-container text-error"
                              : "bg-surface-container text-on-surface-variant"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-on-surface">
                      {formatMoney(p.amountCents)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-on-surface-variant">
                      {p.webhookReceivedAt
                        ? new Date(p.webhookReceivedAt).toLocaleString()
                        : "Awaiting webhook"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
