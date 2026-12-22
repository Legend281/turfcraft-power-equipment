"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Loader2, CheckCircle2 } from "lucide-react";
import { formatMoney } from "@/lib/utils";
import type { Database, JunkyardUnitStatus } from "@/types/database";

type JunkyardUnitRow = Database["public"]["Tables"]["junkyard_units"]["Row"];

interface JunkyardManagerClientProps {
  initialUnits: JunkyardUnitRow[];
  brandNames: string[];
}

export function JunkyardManagerClient({
  initialUnits,
  brandNames,
}: JunkyardManagerClientProps) {
  const router = useRouter();
  const [units, setUnits] = useState(initialUnits);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [yardStockNumber, setYardStockNumber] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear() - 5));
  const [brandName, setBrandName] = useState(brandNames[0] ?? "John Deere");
  const [model, setModel] = useState("");
  const [equipmentType, setEquipmentType] = useState("Zero-Turn Mower");
  const [deckSize, setDeckSize] = useState('54" Fabricated');
  const [engineInfo, setEngineInfo] = useState("");
  const [donorReason, setDonorReason] = useState("");
  const [yardRow, setYardRow] = useState("Row B · Bay 4");
  const [goodPartsText, setGoodPartsText] = useState("");
  const [wholeChassisDollars, setWholeChassisDollars] = useState("");
  const [imageUrl, setImageUrl] = useState(
    "/images/banners/junkyard-hero-yard.jpg"
  );
  const [status, setStatus] = useState<JunkyardUnitStatus>("active");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setYardStockNumber("");
    setYear(String(new Date().getFullYear() - 5));
    setBrandName(brandNames[0] ?? "John Deere");
    setModel("");
    setEquipmentType("Zero-Turn Mower");
    setDeckSize('54" Fabricated');
    setEngineInfo("");
    setDonorReason("");
    setYardRow("Row B · Bay 4");
    setGoodPartsText("");
    setWholeChassisDollars("");
    setImageUrl("/images/banners/junkyard-hero-yard.jpg");
    setStatus("active");
    setError(null);
  };

  const startEdit = (u: JunkyardUnitRow) => {
    setEditingId(u.id);
    setYardStockNumber(u.yard_stock_number);
    setYear(String(u.year));
    setBrandName(u.brand_name_snapshot);
    setModel(u.model);
    setEquipmentType(u.equipment_type);
    setDeckSize(u.deck_size);
    setEngineInfo(u.engine_info);
    setDonorReason(u.donor_reason);
    setYardRow(u.yard_row);
    setGoodPartsText((u.good_parts ?? []).join(", "));
    setWholeChassisDollars(
      u.whole_chassis_price_cents != null
        ? (u.whole_chassis_price_cents / 100).toFixed(2)
        : ""
    );
    setImageUrl(u.image_url);
    setStatus(u.status);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    const payload = {
      id: editingId ?? undefined,
      yardStockNumber,
      year: Number(year),
      brandName,
      model,
      equipmentType,
      deckSize,
      engineInfo,
      donorReason,
      yardRow,
      goodParts: goodPartsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      wholeChassisPriceCents: wholeChassisDollars.trim()
        ? Math.round(Number(wholeChassisDollars) * 100)
        : null,
      imageUrl,
      status,
    };

    try {
      const res = await fetch("/api/admin/junkyard", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to save donor unit.");
        return;
      }
      const saved = json.unit as JunkyardUnitRow;
      setUnits((prev) =>
        editingId
          ? prev.map((u) => (u.id === saved.id ? saved : u))
          : [saved, ...prev]
      );
      setNotice(`Donor unit ${saved.yard_stock_number} saved.`);
      resetForm();
      router.refresh();
    } catch {
      setError("Network error while saving donor unit.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (u: JunkyardUnitRow) => {
    if (!window.confirm(`Delete donor unit ${u.yard_stock_number}?`)) return;
    const res = await fetch(`/api/admin/junkyard?id=${encodeURIComponent(u.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setUnits((prev) => prev.filter((item) => item.id !== u.id));
      if (editingId === u.id) resetForm();
      router.refresh();
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <span className="font-label text-label-sm uppercase tracking-wider text-primary">
          Salvage &amp; Donor Yard
        </span>
        <h1 className="mt-0.5 font-headline text-headline-lg text-on-surface">
          Mower Junkyard Units ({units.length})
        </h1>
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

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-3 rounded border border-outline-variant bg-surface p-6 xl:col-span-4 xl:self-start"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">
              {editingId ? "Edit Donor Unit" : "Add Donor Machine"}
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Yard Stock # *
              </label>
              <input
                required
                type="text"
                value={yardStockNumber}
                onChange={(e) => setYardStockNumber(e.target.value.toUpperCase())}
                placeholder="JY-2026-07"
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Year *
              </label>
              <input
                required
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Brand *
              </label>
              <input
                required
                list="junkyard-brands"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
              />
              <datalist id="junkyard-brands">
                {brandNames.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Model *
              </label>
              <input
                required
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="Z335E / Lazer Z"
                className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Equipment Type
              </label>
              <select
                value={equipmentType}
                onChange={(e) => setEquipmentType(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
              >
                <option value="Zero-Turn Mower">Zero-Turn Mower</option>
                <option value="Riding Tractor">Riding Tractor</option>
                <option value="Commercial Walk-Behind">
                  Commercial Walk-Behind
                </option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Deck Size *
              </label>
              <input
                required
                type="text"
                value={deckSize}
                onChange={(e) => setDeckSize(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-label text-label-sm">
              Engine Info *
            </label>
            <input
              required
              type="text"
              value={engineInfo}
              onChange={(e) => setEngineInfo(e.target.value)}
              placeholder="Kawasaki FR691V 23HP (Good Compression)"
              className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-label text-label-sm">
              Why It&apos;s In The Yard *
            </label>
            <input
              required
              type="text"
              value={donorReason}
              onChange={(e) => setDonorReason(e.target.value)}
              placeholder="Bent frame rail — deck shell & hydros intact"
              className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-label text-label-sm">
              Good Pullable Parts (comma-separated)
            </label>
            <textarea
              rows={2}
              value={goodPartsText}
              onChange={(e) => setGoodPartsText(e.target.value)}
              placeholder="54-in Deck Shell, Dual Hydro-Gear ZT-3100s, PTO Clutch, Rear Tires"
              className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Yard Row / Location
              </label>
              <input
                type="text"
                value={yardRow}
                onChange={(e) => setYardRow(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Whole Chassis $ (opt.)
              </label>
              <input
                type="number"
                step="0.01"
                value={wholeChassisDollars}
                onChange={(e) => setWholeChassisDollars(e.target.value)}
                placeholder="650.00"
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as JunkyardUnitStatus)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
              >
                <option value="active">Active (Live in Yard)</option>
                <option value="sold">Sold / Stripped</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Image URL
              </label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-1 inline-flex items-center justify-center gap-2 rounded bg-primary px-4 py-2.5 font-label text-label-md text-on-primary hover:bg-secondary disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            {editingId ? "Save Donor Unit" : "Add Donor Machine"}
          </button>
        </form>

        <div className="overflow-hidden rounded border border-outline-variant bg-surface xl:col-span-8">
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm">
              <thead className="border-b border-outline-variant bg-surface-container-low font-label text-[11px] uppercase text-on-surface-variant">
                <tr>
                  <th className="px-4 py-3">Stock # / Machine</th>
                  <th className="px-4 py-3">Location &amp; Good Parts</th>
                  <th className="px-4 py-3">Chassis</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {units.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3">
                      <div className="font-mono text-mono-sm font-semibold text-primary">
                        {u.yard_stock_number}
                      </div>
                      <div className="font-title text-title-sm text-on-surface">
                        {u.year} {u.brand_name_snapshot} {u.model}
                      </div>
                      <div className="text-[11px] text-on-surface-variant">
                        {u.deck_size} · {u.engine_info}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-on-surface">
                        {u.yard_row}
                      </div>
                      <div className="line-clamp-2 text-[11px] text-on-surface-variant">
                        {(u.good_parts ?? []).join(" · ")}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-mono-sm">
                      {u.whole_chassis_price_cents != null
                        ? formatMoney(u.whole_chassis_price_cents)
                        : "Parts Only"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 font-label text-[11px] uppercase ${
                          u.status === "active"
                            ? "bg-primary-container text-on-primary-container"
                            : "bg-surface-container text-on-surface-variant"
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(u)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant hover:bg-surface-container hover:text-primary"
                          aria-label={`Edit ${u.yard_stock_number}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(u)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant hover:border-error/40 hover:bg-error-container hover:text-error"
                          aria-label={`Delete ${u.yard_stock_number}`}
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
