"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Loader2, CheckCircle2 } from "lucide-react";
import { formatMoney } from "@/lib/utils";
import type { CouponDiscountType, Database } from "@/types/database";

type CouponRow = Database["public"]["Tables"]["coupons"]["Row"];

interface CouponsManagerClientProps {
  initialCoupons: CouponRow[];
}

export function CouponsManagerClient({
  initialCoupons,
}: CouponsManagerClientProps) {
  const router = useRouter();
  const [coupons, setCoupons] = useState(initialCoupons);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] =
    useState<CouponDiscountType>("percentage");
  const [discountValue, setDiscountValue] = useState("10");
  const [minOrderDollars, setMinOrderDollars] = useState("0");
  const [maxDiscountDollars, setMaxDiscountDollars] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setCode("");
    setDescription("");
    setDiscountType("percentage");
    setDiscountValue("10");
    setMinOrderDollars("0");
    setMaxDiscountDollars("");
    setUsageLimit("");
    setExpiresAt("");
    setIsActive(true);
    setError(null);
  };

  const editCoupon = (c: CouponRow) => {
    setEditingId(c.id);
    setCode(c.code);
    setDescription(c.description ?? "");
    setDiscountType(c.discount_type);
    setDiscountValue(
      c.discount_type === "percentage"
        ? String(c.discount_value)
        : (c.discount_value / 100).toFixed(2)
    );
    setMinOrderDollars((c.min_order_cents / 100).toFixed(2));
    setMaxDiscountDollars(
      c.max_discount_cents != null
        ? (c.max_discount_cents / 100).toFixed(2)
        : ""
    );
    setUsageLimit(c.usage_limit != null ? String(c.usage_limit) : "");
    setExpiresAt(c.expires_at ? c.expires_at.slice(0, 10) : "");
    setIsActive(c.is_active);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    const parsedValue =
      discountType === "percentage"
        ? Math.round(Number(discountValue) || 0)
        : Math.round((Number(discountValue) || 0) * 100);

    const payload = {
      id: editingId ?? undefined,
      code: code.trim().toUpperCase(),
      description: description.trim() || null,
      discountType,
      discountValue: parsedValue,
      minOrderCents: Math.round((Number(minOrderDollars) || 0) * 100),
      maxDiscountCents: maxDiscountDollars.trim()
        ? Math.round(Number(maxDiscountDollars) * 100)
        : null,
      usageLimit: usageLimit.trim() ? Number(usageLimit) : null,
      expiresAt: expiresAt.trim() ? `${expiresAt}T23:59:59Z` : null,
      isActive,
    };

    try {
      const res = await fetch("/api/admin/coupons", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to save coupon.");
        return;
      }

      const saved = json.coupon as CouponRow;
      setCoupons((prev) =>
        editingId
          ? prev.map((c) => (c.id === saved.id ? saved : c))
          : [saved, ...prev]
      );
      setNotice(`Promo code ${saved.code} saved and live at checkout.`);
      resetForm();
      router.refresh();
    } catch {
      setError("Network error while saving coupon.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: CouponRow) => {
    if (!window.confirm(`Delete promo code "${c.code}"?`)) return;
    const res = await fetch(`/api/admin/coupons?id=${encodeURIComponent(c.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setCoupons((prev) => prev.filter((item) => item.id !== c.id));
      if (editingId === c.id) resetForm();
      router.refresh();
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <span className="font-label text-label-sm uppercase tracking-wider text-primary">
          Promotions &amp; Discounts
        </span>
        <h1 className="mt-0.5 font-headline text-headline-lg text-on-surface">
          Coupon Codes ({coupons.length})
        </h1>
      </div>

      {error && (
        <div className="rounded bg-error-container px-4 py-3 font-body text-body-sm text-on-error-container">
          {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded bg-primary-container px-4 py-3 font-body text-body-sm text-on-primary-container">
          <CheckCircle2 className="h-4 w-4" />
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-3.5 rounded border border-outline-variant bg-surface p-6 xl:col-span-4 xl:self-start"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">
              {editingId ? "Edit Promo Code" : "Create Promo Code"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="font-label text-label-sm text-primary hover:underline"
              >
                + New
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block font-label text-label-sm">
              Coupon Code *
            </label>
            <input
              required
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="SPRING10"
              className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm uppercase"
            />
          </div>

          <div>
            <label className="mb-1 block font-label text-label-sm">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="10% off OEM replacement parts"
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Discount Type
              </label>
              <select
                value={discountType}
                onChange={(e) =>
                  setDiscountType(e.target.value as CouponDiscountType)
                }
                className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed_cents">Fixed Amount ($)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-label text-label-sm">
                {discountType === "percentage" ? "Percent (%)" : "Dollars ($)"}
              </label>
              <input
                required
                type="number"
                step={discountType === "percentage" ? "1" : "0.01"}
                min="1"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Min Order ($)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={minOrderDollars}
                onChange={(e) => setMinOrderDollars(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Max Discount $ (opt.)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={maxDiscountDollars}
                onChange={(e) => setMaxDiscountDollars(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Max Total Uses
              </label>
              <input
                type="number"
                min="1"
                placeholder="Unlimited"
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Expires On
              </label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 font-body text-body-sm">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded border-outline text-primary"
            />
            Active on Cart &amp; Checkout
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded bg-primary px-4 py-2.5 font-label text-label-md text-on-primary hover:bg-secondary disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            {editingId ? "Update Coupon" : "Create Coupon"}
          </button>
        </form>

        <div className="overflow-hidden rounded border border-outline-variant bg-surface xl:col-span-8">
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm">
              <thead className="border-b border-outline-variant bg-surface-container-low font-label text-[11px] uppercase text-on-surface-variant">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">Usage / Expiry</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3">
                      <div className="font-mono text-mono-sm font-semibold text-primary">
                        {c.code}
                      </div>
                      {c.description && (
                        <div className="text-[12px] text-on-surface-variant">
                          {c.description}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-mono-sm">
                      {c.discount_type === "percentage"
                        ? `${c.discount_value}% OFF`
                        : `${formatMoney(c.discount_value)} OFF`}
                      {c.min_order_cents > 0 && (
                        <div className="text-[11px] text-on-surface-variant">
                          Min {formatMoney(c.min_order_cents)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-on-surface-variant">
                      {c.usage_count}
                      {c.usage_limit ? ` / ${c.usage_limit}` : " uses"}
                      <div>
                        {c.expires_at
                          ? `Exp ${c.expires_at.slice(0, 10)}`
                          : "No expiry"}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 font-label text-[11px] uppercase ${
                          c.is_active
                            ? "bg-primary-container text-on-primary-container"
                            : "bg-surface-container text-on-surface-variant"
                        }`}
                      >
                        {c.is_active ? "Active" : "Paused"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => editCoupon(c)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant hover:text-primary"
                          aria-label={`Edit ${c.code}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant hover:text-error"
                          aria-label={`Delete ${c.code}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
