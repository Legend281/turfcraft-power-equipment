"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  CheckCircle2,
  Search,
  TicketPercent,
  Copy,
  Check,
  X,
  Wand2,
  PauseCircle,
  PlayCircle,
  Clock,
  Tag,
} from "lucide-react";
import { formatMoney } from "@/lib/utils";
import type { CouponDiscountType, Database } from "@/types/database";

type CouponRow = Database["public"]["Tables"]["coupons"]["Row"];

interface CouponsManagerClientProps {
  initialCoupons: CouponRow[];
}

function isExpired(c: CouponRow) {
  return Boolean(c.expires_at && new Date(c.expires_at).getTime() < Date.now());
}

export function CouponsManagerClient({
  initialCoupons,
}: CouponsManagerClientProps) {
  const router = useRouter();
  const [coupons, setCoupons] = useState(initialCoupons);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "paused" | "expired">(
    "all"
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Slide-over drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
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

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const generateCode = () => {
    const prefixes = ["TURF", "MOWER", "PARTS", "SAVE", "SPRING", "CREW"];
    const p = prefixes[Math.floor(Math.random() * prefixes.length)] ?? "TURF";
    const num =
      discountType === "percentage"
        ? discountValue || "10"
        : String(Math.floor(10 + Math.random() * 89));
    setCode(`${p}${num}`);
  };

  const openCreateDrawer = () => {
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
    setDrawerOpen(true);
  };

  const openEditDrawer = (c: CouponRow) => {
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
    setDrawerOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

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
      maxDiscountCents:
        discountType === "percentage" && maxDiscountDollars.trim()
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
      setDrawerOpen(false);
      showToast(`Promo code ${saved.code} saved and live at checkout.`);
      router.refresh();
    } catch {
      setError("Network error while saving coupon.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (c: CouponRow) => {
    setBusyId(c.id);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: c.id, isActive: !c.is_active }),
      });
      const json = await res.json();
      if (res.ok && json.coupon) {
        setCoupons((prev) =>
          prev.map((row) => (row.id === c.id ? (json.coupon as CouponRow) : row))
        );
        showToast(
          `${c.code} is now ${!c.is_active ? "active at checkout" : "paused"}.`
        );
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (c: CouponRow) => {
    if (!window.confirm(`Delete promo code "${c.code}" permanently?`)) return;
    setBusyId(c.id);
    try {
      const res = await fetch(
        `/api/admin/coupons?id=${encodeURIComponent(c.id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setCoupons((prev) => prev.filter((item) => item.id !== c.id));
        if (editingId === c.id) setDrawerOpen(false);
        showToast(`Deleted promo code ${c.code}.`);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const copyCode = (c: CouponRow) => {
    navigator.clipboard?.writeText(c.code);
    setCopiedId(c.id);
    setTimeout(() => {
      setCopiedId((curr) => (curr === c.id ? null : curr));
    }, 1500);
  };

  // KPI metrics
  const activeCount = coupons.filter((c) => c.is_active && !isExpired(c)).length;
  const pausedCount = coupons.filter((c) => !c.is_active && !isExpired(c)).length;
  const expiredCount = coupons.filter((c) => isExpired(c)).length;
  const totalUses = coupons.reduce((sum, c) => sum + c.usage_count, 0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return coupons.filter((c) => {
      const exp = isExpired(c);
      if (filter === "active" && (!c.is_active || exp)) return false;
      if (filter === "paused" && (c.is_active || exp)) return false;
      if (filter === "expired" && !exp) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        (c.description?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [coupons, query, filter]);

  return (
    <div className="flex flex-col gap-5">
      {/* Clean Page Header */}
      <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-headline text-[24px] font-bold tracking-[-0.02em] text-on-surface sm:text-[28px]">
            Coupons
          </h1>
          <p className="mt-1 font-body text-[13.5px] text-on-surface-variant">
            Create percentage or fixed-dollar promo codes validated live at checkout.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateDrawer}
          className="inline-flex self-start items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-body text-[13px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.97] sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Create Coupon
        </button>
      </div>

      {/* Feedback Toast */}
      {toast && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary-container px-4 py-2.5 font-body text-[13px] font-medium text-on-primary-container">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {toast}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Band 1: 4 Actionable KPI Tiles (2×2 Mobile Bento, 4-col Desktop) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <button
          type="button"
          onClick={() => setFilter(filter === "active" ? "all" : "active")}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            filter === "active"
              ? "border-primary/50 ring-1 ring-primary/15"
              : "border-outline-variant/90 hover:border-primary/35"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Active Codes
            </span>
            <TicketPercent className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {activeCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Redeemable right now
          </p>
        </button>

        <div className="flex flex-col justify-between rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Total Uses
            </span>
            <Tag className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {totalUses}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Across {coupons.length} promo codes
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFilter(filter === "paused" ? "all" : "paused")}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            filter === "paused"
              ? "border-amber-500 ring-1 ring-amber-400/30"
              : "border-outline-variant/90 hover:border-amber-400"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Paused
            </span>
            <PauseCircle className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {pausedCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Temporarily turned off
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "expired" ? "all" : "expired")}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            filter === "expired"
              ? "border-error ring-1 ring-error/25"
              : "border-outline-variant/90 hover:border-error/40"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Expired
            </span>
            <Clock className="h-4 w-4 text-on-surface-variant" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {expiredCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Past end date
          </p>
        </button>
      </div>

      {/* Band 2: Search & Filter Strip */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-outline-variant/90 bg-surface p-3.5 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:flex-row sm:items-center">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search promo code or description..."
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-[13.5px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["all", "All"],
              ["active", "Active"],
              ["paused", "Paused"],
              ["expired", "Expired"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-1.5 font-body text-[12.5px] font-semibold transition-colors ${
                filter === key
                  ? "bg-charcoal text-white"
                  : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Band 3: Promo Codes List (Zero-Scroll Mobile Cards + Desktop Table) */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-outline-variant/90 bg-surface px-6 py-16 text-center">
          <TicketPercent className="h-9 w-9 text-on-surface-variant/35" />
          <p className="mt-3 font-headline text-[16px] font-semibold text-on-surface">
            {coupons.length === 0
              ? "No promo codes yet"
              : "No coupons match your filter"}
          </p>
          <p className="mt-1 max-w-sm font-body text-[13px] text-on-surface-variant">
            Create seasonal codes like SPRING10 or FLEET50 to run mower and parts promotions.
          </p>
          <button
            type="button"
            onClick={openCreateDrawer}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-body text-[12.5px] font-semibold text-on-primary hover:bg-secondary"
          >
            <Plus className="h-4 w-4" />
            Create Coupon
          </button>
        </div>
      ) : (
        <>
          {/* Mobile Coupon Cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {filtered.map((c) => {
              const exp = isExpired(c);
              const busy = busyId === c.id;
              return (
                <div
                  key={c.id}
                  className="flex flex-col gap-3 rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-primary-container/80 px-2.5 py-0.5 font-mono text-[13px] font-bold text-on-primary-container">
                          {c.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyCode(c)}
                          aria-label={`Copy ${c.code}`}
                          className="text-on-surface-variant hover:text-primary"
                        >
                          {copiedId === c.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                      {c.description && (
                        <p className="mt-1 font-body text-[12.5px] text-on-surface-variant">
                          {c.description}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 font-mono text-[14px] font-bold text-on-surface">
                      {c.discount_type === "percentage"
                        ? `${c.discount_value}% OFF`
                        : `${formatMoney(c.discount_value)} OFF`}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11.5px] text-on-surface-variant">
                    <span>
                      {c.usage_count}
                      {c.usage_limit ? ` / ${c.usage_limit}` : ""} uses
                    </span>
                    {c.min_order_cents > 0 && (
                      <span>· Min {formatMoney(c.min_order_cents)}</span>
                    )}
                    <span>
                      · {c.expires_at ? `Exp ${c.expires_at.slice(0, 10)}` : "No expiry"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-t border-outline-variant/70 pt-3">
                    <button
                      type="button"
                      disabled={busy || exp}
                      onClick={() => handleToggleActive(c)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-body text-[11.5px] font-semibold ${
                        exp
                          ? "bg-error-container text-error"
                          : c.is_active
                            ? "bg-emerald-50 text-emerald-800"
                            : "bg-surface-container text-on-surface-variant"
                      }`}
                    >
                      {exp ? "Expired" : c.is_active ? "Active" : "Paused"}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditDrawer(c)}
                        className="inline-flex items-center gap-1 rounded-lg border border-outline-variant px-3 py-1.5 font-body text-[12px] font-semibold text-on-surface"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDelete(c)}
                        aria-label={`Delete ${c.code}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:border-error/40 hover:bg-error-container hover:text-error"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Crisp Table */}
          <div className="hidden overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left font-body text-[13.5px]">
                <thead className="border-b border-outline-variant/80 bg-surface-container-low/70 text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  <tr>
                    <th className="px-4 py-3">Promo Code</th>
                    <th className="px-4 py-3">Discount &amp; Rules</th>
                    <th className="px-4 py-3">Redemptions</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/70">
                  {filtered.map((c) => {
                    const exp = isExpired(c);
                    const busy = busyId === c.id;
                    return (
                      <tr
                        key={c.id}
                        className="transition-colors hover:bg-surface-container-low/60"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-primary-container/80 px-2.5 py-0.5 font-mono text-[12.5px] font-bold text-on-primary-container">
                              {c.code}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyCode(c)}
                              aria-label={`Copy ${c.code}`}
                              className="rounded p-1 text-on-surface-variant hover:bg-surface-container hover:text-primary"
                            >
                              {copiedId === c.id ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                          {c.description && (
                            <p className="mt-0.5 text-[12px] text-on-surface-variant">
                              {c.description}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <div className="font-mono font-bold text-on-surface">
                            {c.discount_type === "percentage"
                              ? `${c.discount_value}% OFF`
                              : `${formatMoney(c.discount_value)} OFF`}
                          </div>
                          <div className="text-[11.5px] text-on-surface-variant">
                            {[
                              c.min_order_cents > 0
                                ? `Min ${formatMoney(c.min_order_cents)}`
                                : null,
                              c.max_discount_cents != null
                                ? `Cap ${formatMoney(c.max_discount_cents)}`
                                : null,
                            ]
                              .filter(Boolean)
                              .join(" · ") || "No minimum"}
                          </div>
                        </td>

                        <td className="px-4 py-3 font-mono text-[12px] text-on-surface-variant">
                          <div className="font-semibold text-on-surface">
                            {c.usage_count}
                            {c.usage_limit ? ` / ${c.usage_limit}` : " uses"}
                          </div>
                          <div>
                            {c.expires_at
                              ? `Exp ${c.expires_at.slice(0, 10)}`
                              : "No expiry"}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <button
                            type="button"
                            disabled={busy || exp}
                            onClick={() => handleToggleActive(c)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-body text-[11.5px] font-semibold transition-colors disabled:opacity-60 ${
                              exp
                                ? "bg-error-container text-error"
                                : c.is_active
                                  ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                                  : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                            }`}
                          >
                            {exp ? (
                              <Clock className="h-3 w-3" />
                            ) : c.is_active ? (
                              <PlayCircle className="h-3 w-3" />
                            ) : (
                              <PauseCircle className="h-3 w-3" />
                            )}
                            {exp ? "Expired" : c.is_active ? "Active" : "Paused"}
                          </button>
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditDrawer(c)}
                              aria-label={`Edit ${c.code}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-primary"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDelete(c)}
                              aria-label={`Delete ${c.code}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:border-error/40 hover:bg-error-container hover:text-error disabled:opacity-40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Slide-Over Create / Edit Coupon Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-charcoal/65 backdrop-blur-xs"
          onClick={() => setDrawerOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col bg-surface shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-outline-variant/80 px-5 py-4">
              <div>
                <h2 className="font-headline text-[18px] font-bold text-on-surface">
                  {editingId ? `Edit ${code}` : "Create Promo Code"}
                </h2>
                <p className="font-body text-[12px] text-on-surface-variant">
                  Works immediately on Cart &amp; Checkout
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close drawer"
                className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {error && (
                <div className="rounded-lg border border-error/30 bg-error-container px-4 py-3 font-body text-[12.5px] text-on-error-container">
                  {error}
                </div>
              )}

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="font-body text-[12.5px] font-semibold text-on-surface">
                    Coupon Code *
                  </label>
                  <button
                    type="button"
                    onClick={generateCode}
                    className="inline-flex items-center gap-1 font-body text-[11.5px] font-semibold text-primary hover:underline"
                  >
                    <Wand2 className="h-3 w-3" />
                    Generate
                  </button>
                </div>
                <input
                  required
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="SPRING10"
                  className="w-full rounded-lg border border-outline-variant px-3.5 py-2.5 font-mono text-[14px] uppercase focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                />
              </div>

              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                  Description (optional)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="10% off OEM replacement parts"
                  className="w-full rounded-lg border border-outline-variant px-3.5 py-2 font-body text-[13.5px]"
                />
              </div>

              {/* Segmented Discount Type */}
              <div>
                <label className="mb-1.5 block font-body text-[12.5px] font-semibold text-on-surface">
                  Discount Type
                </label>
                <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-surface-container-low p-1">
                  <button
                    type="button"
                    onClick={() => setDiscountType("percentage")}
                    className={`rounded-md py-2 font-body text-[13px] font-semibold transition-colors ${
                      discountType === "percentage"
                        ? "bg-surface text-on-surface shadow-xs"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    Percentage (%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDiscountType("fixed_cents")}
                    className={`rounded-md py-2 font-body text-[13px] font-semibold transition-colors ${
                      discountType === "fixed_cents"
                        ? "bg-surface text-on-surface shadow-xs"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    Fixed Dollar ($)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    {discountType === "percentage"
                      ? "Percent Off (%) *"
                      : "Amount Off ($) *"}
                  </label>
                  <input
                    required
                    type="number"
                    step={discountType === "percentage" ? "1" : "0.01"}
                    min="1"
                    max={discountType === "percentage" ? "100" : undefined}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13.5px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    Min Order ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={minOrderDollars}
                    onChange={(e) => setMinOrderDollars(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13.5px]"
                  />
                </div>
              </div>

              {discountType === "percentage" && (
                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    Max Discount Cap $ (optional)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={maxDiscountDollars}
                    onChange={(e) => setMaxDiscountDollars(e.target.value)}
                    placeholder="e.g. 250.00 max savings"
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13px]"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    Max Total Uses
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Unlimited"
                    value={usageLimit}
                    onChange={(e) => setUsageLimit(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    Expires On
                  </label>
                  <input
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13px]"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 pt-1 font-body text-[13px] font-medium text-on-surface">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-outline text-primary"
                />
                Active on Cart &amp; Checkout
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-outline-variant/80 bg-surface px-5 py-3.5">
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg border border-outline-variant px-4 py-2 font-body text-[13px] font-semibold text-on-surface hover:bg-surface-container"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2 font-body text-[13px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] hover:bg-secondary active:scale-[0.97] disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingId ? "Save Coupon" : "Create Coupon"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
