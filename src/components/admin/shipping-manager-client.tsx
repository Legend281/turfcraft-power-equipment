"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  CheckCircle2,
  Truck,
  Globe,
  Package,
  MapPin,
  X,
  Eye,
  EyeOff,
} from "lucide-react";
import { formatMoney, slugify } from "@/lib/utils";
import type { Database, ShippingClass } from "@/types/database";

type ZoneRow = Database["public"]["Tables"]["shipping_zones"]["Row"];
type MethodRow = Database["public"]["Tables"]["shipping_methods"]["Row"];

interface ShippingManagerClientProps {
  initialZones: ZoneRow[];
  initialMethods: MethodRow[];
}

function classBadgeMeta(cls: ShippingClass) {
  switch (cls) {
    case "freight_ltl":
      return {
        label: "LTL Freight",
        className: "bg-amber-100 text-amber-900",
      };
    case "local_pickup_only":
      return {
        label: "Local Pickup",
        className: "bg-primary-container/80 text-on-primary-container",
      };
    default:
      return {
        label: "Parcel",
        className: "bg-emerald-50 text-emerald-800 border border-emerald-200/70",
      };
  }
}

export function ShippingManagerClient({
  initialZones,
  initialMethods,
}: ShippingManagerClientProps) {
  const router = useRouter();
  const [zones, setZones] = useState(initialZones);
  const [methods, setMethods] = useState(initialMethods);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Method Drawer State
  const [methodDrawerOpen, setMethodDrawerOpen] = useState(false);
  const [editingMethodId, setEditingMethodId] = useState<string | null>(null);
  const [zoneId, setZoneId] = useState(initialZones[0]?.id ?? "");
  const [code, setCode] = useState("");
  const [codeLocked, setCodeLocked] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [shippingClass, setShippingClass] = useState<ShippingClass>("parcel");
  const [baseRateDollars, setBaseRateDollars] = useState("12.95");
  const [freeOverDollars, setFreeOverDollars] = useState("99.00");
  const [isPickup, setIsPickup] = useState(false);
  const [isActive, setIsActive] = useState(true);

  // Zone Drawer State
  const [zoneDrawerOpen, setZoneDrawerOpen] = useState(false);
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [zoneName, setZoneName] = useState("");
  const [zoneStates, setZoneStates] = useState("");
  const [zoneIsDefault, setZoneIsDefault] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const openCreateMethod = () => {
    setEditingMethodId(null);
    setZoneId(zones[0]?.id ?? "");
    setCode("");
    setCodeLocked(false);
    setName("");
    setDescription("");
    setShippingClass("parcel");
    setBaseRateDollars("12.95");
    setFreeOverDollars("99.00");
    setIsPickup(false);
    setIsActive(true);
    setError(null);
    setMethodDrawerOpen(true);
  };

  const openEditMethod = (m: MethodRow) => {
    setEditingMethodId(m.id);
    setZoneId(m.zone_id);
    setCode(m.code);
    setCodeLocked(true);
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
    setMethodDrawerOpen(true);
  };

  const openCreateZone = () => {
    setEditingZoneId(null);
    setZoneName("");
    setZoneStates("");
    setZoneIsDefault(zones.length === 0);
    setError(null);
    setZoneDrawerOpen(true);
  };

  const openEditZone = (z: ZoneRow) => {
    setEditingZoneId(z.id);
    setZoneName(z.name);
    setZoneStates(z.states.join(", "));
    setZoneIsDefault(z.is_default);
    setError(null);
    setZoneDrawerOpen(true);
  };

  const handleSaveMethod = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const resolvedCode =
        code.trim() || slugify(name).replace(/-/g, "_");
      const res = await fetch("/api/admin/shipping", {
        method: editingMethodId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "method",
          id: editingMethodId ?? undefined,
          zoneId,
          code: resolvedCode,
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
      setMethodDrawerOpen(false);
      showToast(`Shipping method "${saved.name}" saved and live at checkout.`);
      router.refresh();
    } catch {
      setError("Network error saving shipping method.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveZone = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/shipping", {
        method: editingZoneId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "zone",
          id: editingZoneId ?? undefined,
          name: zoneName.trim(),
          countries: ["US"],
          states: zoneStates
            .split(",")
            .map((s) => s.trim().toUpperCase())
            .filter(Boolean),
          isDefault: zoneIsDefault,
          isActive: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to save shipping zone.");
        return;
      }
      const saved = json.item as ZoneRow;
      setZones((prev) =>
        editingZoneId
          ? prev.map((z) => (z.id === saved.id ? saved : z))
          : [...prev, saved]
      );
      if (!zoneId) setZoneId(saved.id);
      setZoneDrawerOpen(false);
      showToast(`Shipping zone "${saved.name}" saved.`);
      router.refresh();
    } catch {
      setError("Network error saving shipping zone.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMethod = async (m: MethodRow) => {
    setBusyId(m.id);
    try {
      const res = await fetch("/api/admin/shipping", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "method",
          id: m.id,
          isActive: !m.is_active,
        }),
      });
      const json = await res.json();
      if (res.ok && json.item) {
        setMethods((prev) =>
          prev.map((row) =>
            row.id === m.id ? (json.item as MethodRow) : row
          )
        );
        showToast(
          `${m.name} is now ${!m.is_active ? "active at checkout" : "disabled"}.`
        );
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteMethod = async (m: MethodRow) => {
    if (!window.confirm(`Delete shipping method "${m.name}" permanently?`)) return;
    setBusyId(m.id);
    try {
      const res = await fetch(
        `/api/admin/shipping?kind=method&id=${encodeURIComponent(m.id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setMethods((prev) => prev.filter((item) => item.id !== m.id));
        showToast(`Deleted "${m.name}".`);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteZone = async (z: ZoneRow) => {
    if (
      !window.confirm(
        `Delete shipping zone "${z.name}"? Methods inside this zone will also be removed.`
      )
    ) {
      return;
    }
    setBusyId(z.id);
    try {
      const res = await fetch(
        `/api/admin/shipping?kind=zone&id=${encodeURIComponent(z.id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setZones((prev) => prev.filter((item) => item.id !== z.id));
        setMethods((prev) => prev.filter((m) => m.zone_id !== z.id));
        showToast(`Deleted shipping zone "${z.name}".`);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const zoneNameById = new Map(zones.map((z) => [z.id, z.name]));
  const activeMethodsCount = methods.filter((m) => m.is_active).length;
  const parcelCount = methods.filter((m) => m.shipping_class === "parcel").length;
  const freightCount = methods.filter(
    (m) => m.shipping_class === "freight_ltl"
  ).length;

  return (
    <div className="flex flex-col gap-5">
      {/* Clean Page Header */}
      <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-headline text-[24px] font-bold tracking-[-0.02em] text-on-surface sm:text-[28px]">
            Shipping &amp; Freight
          </h1>
          <p className="mt-1 font-body text-[13.5px] text-on-surface-variant">
            Configure live parcel rates, LTL pallet freight for mowers, and free showroom pickup shown at checkout.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreateZone}
            className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3.5 py-2 font-body text-[13px] font-semibold text-on-surface shadow-xs hover:bg-surface-container"
          >
            <Globe className="h-3.5 w-3.5 text-primary" />
            Add Zone
          </button>
          <button
            type="button"
            onClick={openCreateMethod}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-body text-[13px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] hover:bg-secondary active:scale-[0.97]"
          >
            <Plus className="h-4 w-4" />
            Add Method
          </button>
        </div>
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

      {/* Band 1: 4-Tile KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <div className="flex flex-col justify-between rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Active Methods
            </span>
            <Truck className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {activeMethodsCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            {methods.length} total configured
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Shipping Zones
            </span>
            <Globe className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {zones.length}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            US state coverage regions
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Parcel Rates
            </span>
            <Package className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {parcelCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            OEM parts &amp; accessories
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              LTL Freight
            </span>
            <MapPin className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {freightCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Complete mowers &amp; engines
          </p>
        </div>
      </div>

      {/* Band 2: Zones Cards */}
      <section className="flex flex-col gap-2.5">
        <h2 className="font-headline text-[15.5px] font-semibold text-on-surface">
          Shipping Zones
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {zones.map((z) => (
            <div
              key={z.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)]"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate font-body text-[14px] font-semibold text-on-surface">
                    {z.name}
                  </span>
                  {z.is_default && (
                    <span className="rounded-md bg-primary-container/80 px-1.5 py-0.5 font-body text-[10px] font-semibold uppercase text-on-primary-container">
                      Default
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate font-mono text-[11.5px] text-on-surface-variant">
                  {z.countries.join(", ")}
                  {z.states.length > 0
                    ? ` · ${z.states.join(", ")}`
                    : " · All States"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEditZone(z)}
                  aria-label={`Edit zone ${z.name}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-primary"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                {zones.length > 1 && (
                  <button
                    type="button"
                    disabled={busyId === z.id}
                    onClick={() => handleDeleteZone(z)}
                    aria-label={`Delete zone ${z.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:border-error/40 hover:bg-error-container hover:text-error"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Band 3: Shipping Methods (Zero-Scroll Mobile Cards + Desktop Table) */}
      <section className="flex flex-col gap-2.5">
        <h2 className="font-headline text-[15.5px] font-semibold text-on-surface">
          Shipping Methods ({methods.length})
        </h2>

        {/* Mobile Cards */}
        <div className="flex flex-col gap-3 md:hidden">
          {methods.map((m) => {
            const cls = classBadgeMeta(m.shipping_class);
            const busy = busyId === m.id;
            return (
              <div
                key={m.id}
                className="flex flex-col gap-3 rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-flex rounded-md px-2 py-0.5 font-body text-[10.5px] font-semibold ${cls.className}`}
                    >
                      {cls.label}
                    </span>
                    <h3 className="mt-1 font-body text-[14.5px] font-semibold text-on-surface">
                      {m.name}
                    </h3>
                    <p className="font-mono text-[11px] text-on-surface-variant">
                      {zoneNameById.get(m.zone_id) ?? "Zone"} · {m.code}
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <span className="block text-[14.5px] font-bold text-on-surface">
                      {m.base_rate_cents === 0
                        ? "Free"
                        : formatMoney(m.base_rate_cents)}
                    </span>
                    {m.free_over_cents != null && (
                      <span className="text-[10.5px] text-emerald-700">
                        Free ≥ {formatMoney(m.free_over_cents)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-outline-variant/70 pt-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggleMethod(m)}
                    className={`rounded-full px-2.5 py-1 font-body text-[11.5px] font-semibold ${
                      m.is_active
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-surface-container text-on-surface-variant"
                    }`}
                  >
                    {m.is_active ? "Active" : "Disabled"}
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditMethod(m)}
                      className="inline-flex items-center gap-1 rounded-lg border border-outline-variant px-3 py-1.5 font-body text-[12px] font-semibold text-on-surface"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeleteMethod(m)}
                      aria-label={`Delete ${m.name}`}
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

        {/* Desktop Table */}
        <div className="hidden overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)] md:block">
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-[13.5px]">
              <thead className="border-b border-outline-variant/80 bg-surface-container-low/70 text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                <tr>
                  <th className="px-4 py-3">Method &amp; Zone</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3 text-right">Rate</th>
                  <th className="px-4 py-3">Visibility</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/70">
                {methods.map((m) => {
                  const cls = classBadgeMeta(m.shipping_class);
                  const busy = busyId === m.id;
                  return (
                    <tr
                      key={m.id}
                      className="transition-colors hover:bg-surface-container-low/60"
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-on-surface">
                          {m.name}
                        </div>
                        <div className="font-mono text-[11px] text-on-surface-variant">
                          {m.code} · {zoneNameById.get(m.zone_id) ?? "Zone"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-md px-2 py-0.5 font-body text-[11.5px] font-semibold ${cls.className}`}
                        >
                          {cls.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        <div className="font-bold text-on-surface">
                          {m.base_rate_cents === 0
                            ? "Free"
                            : formatMoney(m.base_rate_cents)}
                        </div>
                        {m.free_over_cents != null && (
                          <div className="text-[11px] text-emerald-700">
                            Free ≥ {formatMoney(m.free_over_cents)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleToggleMethod(m)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-body text-[11.5px] font-semibold transition-colors disabled:opacity-50 ${
                            m.is_active
                              ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                              : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                          }`}
                        >
                          {m.is_active ? (
                            <Eye className="h-3 w-3" />
                          ) : (
                            <EyeOff className="h-3 w-3" />
                          )}
                          {m.is_active ? "Active" : "Disabled"}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditMethod(m)}
                            aria-label={`Edit ${m.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-primary"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteMethod(m)}
                            aria-label={`Delete ${m.name}`}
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
      </section>

      {/* Slide-Over Shipping Method Drawer */}
      {methodDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-charcoal/65 backdrop-blur-xs"
          onClick={() => setMethodDrawerOpen(false)}
        >
          <form
            onSubmit={handleSaveMethod}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col bg-surface shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-outline-variant/80 px-5 py-4">
              <div>
                <h2 className="font-headline text-[18px] font-bold text-on-surface">
                  {editingMethodId ? "Edit Shipping Method" : "Add Shipping Method"}
                </h2>
                <p className="font-body text-[12px] text-on-surface-variant">
                  Applies immediately to live checkout quotes
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMethodDrawerOpen(false)}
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
                <label className="mb-1 block font-body text-[12.5px] font-semibold">
                  Display Name *
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!codeLocked) {
                      setCode(slugify(e.target.value).replace(/-/g, "_"));
                    }
                  }}
                  placeholder="Standard Ground Shipping"
                  className="w-full rounded-lg border border-outline-variant px-3.5 py-2.5 font-body text-[14px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold">
                    Zone *
                  </label>
                  <select
                    required
                    value={zoneId}
                    onChange={(e) => setZoneId(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-[13px]"
                  >
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold">
                    Shipping Class *
                  </label>
                  <select
                    value={shippingClass}
                    onChange={(e) => {
                      const next = e.target.value as ShippingClass;
                      setShippingClass(next);
                      setIsPickup(next === "local_pickup_only");
                    }}
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-[13px]"
                  >
                    <option value="parcel">Parcel (Parts)</option>
                    <option value="freight_ltl">LTL Freight (Mowers)</option>
                    <option value="local_pickup_only">Local Pickup</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold">
                  Short Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="2–4 business days via UPS / FedEx"
                  className="w-full rounded-lg border border-outline-variant px-3.5 py-2 font-body text-[13.5px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold">
                    Base Rate ($) *
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={baseRateDollars}
                    onChange={(e) => setBaseRateDollars(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13.5px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold">
                    Free Over $ (opt.)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={freeOverDollars}
                    onChange={(e) => setFreeOverDollars(e.target.value)}
                    placeholder="99.00"
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13.5px]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-body text-[12px] font-semibold text-on-surface-variant">
                  Internal Method Code *
                </label>
                <input
                  required
                  type="text"
                  value={code}
                  onChange={(e) => {
                    setCodeLocked(true);
                    setCode(e.target.value);
                  }}
                  placeholder="standard_ground"
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-[12.5px]"
                />
              </div>

              <div className="space-y-2 border-t border-outline-variant/70 pt-3">
                <label className="flex cursor-pointer items-center gap-2 font-body text-[13px]">
                  <input
                    type="checkbox"
                    checked={isPickup}
                    onChange={(e) => setIsPickup(e.target.checked)}
                    className="rounded border-outline text-primary"
                  />
                  Local Showroom Pickup (Will-Call)
                </label>
                <label className="flex cursor-pointer items-center gap-2 font-body text-[13px]">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded border-outline text-primary"
                  />
                  Active at Checkout
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-outline-variant/80 bg-surface px-5 py-3.5">
              <button
                type="button"
                onClick={() => setMethodDrawerOpen(false)}
                className="rounded-lg border border-outline-variant px-4 py-2 font-body text-[13px] font-semibold text-on-surface hover:bg-surface-container"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2 font-body text-[13px] font-semibold text-on-primary shadow-xs hover:bg-secondary disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingMethodId ? "Save Method" : "Create Method"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Slide-Over Shipping Zone Drawer */}
      {zoneDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-charcoal/65 backdrop-blur-xs"
          onClick={() => setZoneDrawerOpen(false)}
        >
          <form
            onSubmit={handleSaveZone}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col bg-surface shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-outline-variant/80 px-5 py-4">
              <div>
                <h2 className="font-headline text-[18px] font-bold text-on-surface">
                  {editingZoneId ? "Edit Shipping Zone" : "Add Shipping Zone"}
                </h2>
                <p className="font-body text-[12px] text-on-surface-variant">
                  Group US states for custom shipping or freight rules
                </p>
              </div>
              <button
                type="button"
                onClick={() => setZoneDrawerOpen(false)}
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
                <label className="mb-1 block font-body text-[12.5px] font-semibold">
                  Zone Name *
                </label>
                <input
                  required
                  type="text"
                  value={zoneName}
                  onChange={(e) => setZoneName(e.target.value)}
                  placeholder="e.g. Contiguous US / Midwest States"
                  className="w-full rounded-lg border border-outline-variant px-3.5 py-2.5 font-body text-[14px]"
                />
              </div>

              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold">
                  US State Codes (comma-separated, leave blank for all states)
                </label>
                <input
                  type="text"
                  value={zoneStates}
                  onChange={(e) => setZoneStates(e.target.value.toUpperCase())}
                  placeholder="OH, MI, IN, PA, KY"
                  className="w-full rounded-lg border border-outline-variant px-3.5 py-2.5 font-mono text-[13px]"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 font-body text-[13px]">
                <input
                  type="checkbox"
                  checked={zoneIsDefault}
                  onChange={(e) => setZoneIsDefault(e.target.checked)}
                  className="rounded border-outline text-primary"
                />
                Use as default fallback zone
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-outline-variant/80 bg-surface px-5 py-3.5">
              <button
                type="button"
                onClick={() => setZoneDrawerOpen(false)}
                className="rounded-lg border border-outline-variant px-4 py-2 font-body text-[13px] font-semibold text-on-surface hover:bg-surface-container"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2 font-body text-[13px] font-semibold text-on-primary shadow-xs hover:bg-secondary disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingZoneId ? "Save Zone" : "Create Zone"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
