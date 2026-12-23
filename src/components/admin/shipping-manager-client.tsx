"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Loader2, CheckCircle2 } from "lucide-react";
import { formatMoney } from "@/lib/utils";
import type { Database, ShippingClass } from "@/types/database";

type ZoneRow = Database["public"]["Tables"]["shipping_zones"]["Row"];
type MethodRow = Database["public"]["Tables"]["shipping_methods"]["Row"];

interface ShippingManagerClientProps {
  initialZones: ZoneRow[];
  initialMethods: MethodRow[];
}

export function ShippingManagerClient({
  initialZones,
  initialMethods,
}: ShippingManagerClientProps) {
  const router = useRouter();
  const [zones, setZones] = useState(initialZones);
  const [methods, setMethods] = useState(initialMethods);

  // Method editor state
  const [editingMethodId, setEditingMethodId] = useState<string | null>(null);
  const [zoneId, setZoneId] = useState(initialZones[0]?.id ?? "");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [shippingClass, setShippingClass] = useState<ShippingClass>("parcel");
  const [baseRateDollars, setBaseRateDollars] = useState("12.95");
  const [freeOverDollars, setFreeOverDollars] = useState("99.00");
  const [isPickup, setIsPickup] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const resetMethodForm = () => {
    setEditingMethodId(null);
    setZoneId(zones[0]?.id ?? "");
    setCode("");
    setName("");
    setDescription("");
    setShippingClass("parcel");
    setBaseRateDollars("12.95");
    setFreeOverDollars("");
    setIsPickup(false);
    setIsActive(true);
    setError(null);
  };

  const startEditMethod = (m: MethodRow) => {
    setEditingMethodId(m.id);
    setZoneId(m.zone_id);
    setCode(m.code);
    setName(m.name);
    setDescription(m.description ?? "");
    setShippingClass(m.shipping_class);
    setBaseRateDollars((m.base_rate_cents / 100).toFixed(2));
    setFreeOverDollars(
      m.free_over_cents != null ? (m.free_over_cents / 100).toFixed(2) : ""
    );
    setIsPickup(m.is_pickup);
    setIsActive(m.is_active);
    setError(null);
    setNotice(null);
  };

  const handleSaveMethod = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/shipping", {
        method: editingMethodId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "method",
          id: editingMethodId ?? undefined,
          zoneId,
          code,
          name,
          description: description.trim() || null,
          shippingClass,
          baseRateCents: Math.round((Number(baseRateDollars) || 0) * 100),
          freeOverCents: freeOverDollars.trim()
            ? Math.round(Number(freeOverDollars) * 100)
            : null,
          isPickup,
          isActive,
          sortOrder: 0,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to save shipping method.");
        return;
      }
      const saved = json.item as MethodRow;
      setMethods((prev) =>
        editingMethodId
          ? prev.map((m) => (m.id === saved.id ? saved : m))
          : [...prev, saved]
      );
      setNotice(`Shipping method "${saved.name}" saved and active at checkout.`);
      resetMethodForm();
      router.refresh();
    } catch {
      setError("Network error saving shipping method.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMethod = async (m: MethodRow) => {
    if (!window.confirm(`Delete shipping method "${m.name}"?`)) return;
    const res = await fetch(
      `/api/admin/shipping?kind=method&id=${encodeURIComponent(m.id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setMethods((prev) => prev.filter((item) => item.id !== m.id));
      if (editingMethodId === m.id) resetMethodForm();
      router.refresh();
    }
  };

  const handleAddZone = async () => {
    const zName = window.prompt("New shipping zone name (e.g. Alaska & Hawaii):");
    if (!zName || !zName.trim()) return;
    const statesRaw = window.prompt(
      "Comma-separated 2-letter US state codes (leave blank for all states):",
      ""
    );
    const res = await fetch("/api/admin/shipping", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "zone",
        name: zName.trim(),
        countries: ["US"],
        states: (statesRaw ?? "")
          .split(",")
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean),
        isDefault: zones.length === 0,
        isActive: true,
      }),
    });
    const json = await res.json();
    if (res.ok && json.item) {
      setZones((prev) => [...prev, json.item as ZoneRow]);
      if (!zoneId) setZoneId((json.item as ZoneRow).id);
      router.refresh();
    } else {
      setError(json.error ?? "Could not add shipping zone.");
    }
  };

  const zoneNameById = new Map(zones.map((z) => [z.id, z.name]));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="font-label text-label-sm uppercase tracking-wider text-primary">
            Fulfillment &amp; Freight Rates
          </span>
          <h1 className="mt-0.5 font-headline text-headline-lg text-on-surface">
            Shipping Zones &amp; Methods
          </h1>
          <p className="mt-1 font-body text-body-sm text-on-surface-variant">
            Rates configured here drive live Checkout quotes immediately — zero
            hardcoded shipping fees.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddZone}
          className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface px-4 py-2 font-label text-label-md hover:border-primary hover:text-primary self-start"
        >
          <Plus className="h-4 w-4" />
          Add Shipping Zone
        </button>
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

      {/* Zones strip */}
      <div className="flex flex-wrap gap-3">
        {zones.map((z) => (
          <div
            key={z.id}
            className="rounded border border-outline-variant bg-surface px-4 py-2.5 text-body-sm"
          >
            <span className="font-title text-title-sm text-on-surface">
              {z.name}
            </span>
            {z.is_default && (
              <span className="ml-2 rounded bg-primary-container px-1.5 py-0.5 font-label text-[10px] uppercase text-on-primary-container">
                Default
              </span>
            )}
            <div className="font-mono text-[11px] text-on-surface-variant">
              {z.countries.join(", ")}
              {z.states.length > 0 ? ` · ${z.states.join(", ")}` : " · All States"}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <form
          onSubmit={handleSaveMethod}
          className="flex flex-col gap-3.5 rounded border border-outline-variant bg-surface p-6 xl:col-span-4 xl:self-start"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">
              {editingMethodId ? "Edit Method" : "Add Shipping Method"}
            </h2>
            {editingMethodId && (
              <button
                type="button"
                onClick={resetMethodForm}
                className="font-label text-label-sm text-primary hover:underline"
              >
                + New
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block font-label text-label-sm">Zone *</label>
            <select
              required
              value={zoneId}
              onChange={(e) => setZoneId(e.target.value)}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
            >
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Code *
              </label>
              <input
                required
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="standard_ground"
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Class *
              </label>
              <select
                value={shippingClass}
                onChange={(e) =>
                  setShippingClass(e.target.value as ShippingClass)
                }
                className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
              >
                <option value="parcel">Parcel</option>
                <option value="freight_ltl">LTL Freight</option>
                <option value="local_pickup_only">Local Pickup</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-label text-label-sm">
              Display Name *
            </label>
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Standard Ground Shipping"
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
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
              placeholder="2-4 business days via UPS/FedEx"
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Base Rate ($)
              </label>
              <input
                required
                type="number"
                step="0.01"
                min="0"
                value={baseRateDollars}
                onChange={(e) => setBaseRateDollars(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Free Over $ (opt.)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={freeOverDollars}
                onChange={(e) => setFreeOverDollars(e.target.value)}
                placeholder="99.00"
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="flex items-center gap-2 text-body-sm">
              <input
                type="checkbox"
                checked={isPickup}
                onChange={(e) => setIsPickup(e.target.checked)}
                className="rounded border-outline text-primary"
              />
              Local Counter Pickup (Will-Call)
            </label>
            <label className="flex items-center gap-2 text-body-sm">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-outline text-primary"
              />
              Active at Checkout
            </label>
          </div>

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
            {editingMethodId ? "Update Method" : "Add Method"}
          </button>
        </form>

        <div className="overflow-hidden rounded border border-outline-variant bg-surface xl:col-span-8">
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm">
              <thead className="border-b border-outline-variant bg-surface-container-low font-label text-[11px] uppercase text-on-surface-variant">
                <tr>
                  <th className="px-4 py-3">Method &amp; Zone</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3 text-right">Rate</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {methods.map((m) => (
                  <tr key={m.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3">
                      <div className="font-title text-title-sm text-on-surface">
                        {m.name}
                      </div>
                      <div className="font-mono text-[11px] text-on-surface-variant">
                        {m.code} · {zoneNameById.get(m.zone_id) ?? "Zone"}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-surface-container px-2 py-0.5 font-label text-[11px] uppercase">
                        {m.shipping_class.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      <div>
                        {m.base_rate_cents === 0
                          ? "Free"
                          : formatMoney(m.base_rate_cents)}
                      </div>
                      {m.free_over_cents != null && (
                        <div className="text-[11px] text-success">
                          Free &ge; {formatMoney(m.free_over_cents)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 font-label text-[11px] uppercase ${
                          m.is_active
                            ? "bg-primary-container text-on-primary-container"
                            : "bg-surface-container text-on-surface-variant"
                        }`}
                      >
                        {m.is_active ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEditMethod(m)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant hover:text-primary"
                          aria-label={`Edit ${m.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMethod(m)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant hover:text-error"
                          aria-label={`Delete ${m.name}`}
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
