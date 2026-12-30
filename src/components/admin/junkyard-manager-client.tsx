"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  CheckCircle2,
  Search,
  Wrench,
  ExternalLink,
  Upload,
  Wand2,
  X,
  Inbox,
  ArrowUpRight,
  RotateCcw,
  Tag,
  Archive,
} from "lucide-react";
import { PaginationBar, usePagination } from "@/components/ui";
import { formatMoney } from "@/lib/utils";
import type { Database, JunkyardUnitStatus } from "@/types/database";

type JunkyardUnitRow = Database["public"]["Tables"]["junkyard_units"]["Row"];

interface JunkyardManagerClientProps {
  initialUnits: JunkyardUnitRow[];
  brandNames: string[];
  openPullRequestsCount: number;
}

const COMMON_GOOD_PARTS = [
  "Deck Shell",
  "Hydro-Gear Transaxles",
  "PTO Clutch",
  "Engine Block",
  "Spindle Assemblies",
  "Rear Turf Tires",
  "Front Caster Forks",
  "Seat Assembly",
  "Control Arms",
  "Wiring Harness",
  "Fuel Tank",
  "Front Axle",
];

const EQUIPMENT_TYPES = [
  "Zero-Turn Mower",
  "Riding Tractor",
  "Commercial Walk-Behind",
  "Stand-On Mower",
];

export function JunkyardManagerClient({
  initialUnits,
  brandNames,
  openPullRequestsCount,
}: JunkyardManagerClientProps) {
  const router = useRouter();
  const [units, setUnits] = useState(initialUnits);
  const [statusFilter, setStatusFilter] = useState<
    "all" | JunkyardUnitStatus
  >("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const listTopRef = useRef<HTMLDivElement>(null);

  // Slide-over drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [yardStockNumber, setYardStockNumber] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear() - 5));
  const [brandName, setBrandName] = useState(brandNames[0] ?? "John Deere");
  const [model, setModel] = useState("");
  const [equipmentType, setEquipmentType] = useState("Zero-Turn Mower");
  const [deckSize, setDeckSize] = useState('54" Fabricated');
  const [engineInfo, setEngineInfo] = useState("");
  const [donorReason, setDonorReason] = useState("");
  const [goodParts, setGoodParts] = useState<string[]>([]);
  const [partInput, setPartInput] = useState("");
  const [wholeChassisDollars, setWholeChassisDollars] = useState("");
  const [imageUrl, setImageUrl] = useState(
    "/images/banners/junkyard-hero-yard.jpg"
  );
  const [status, setStatus] = useState<JunkyardUnitStatus>("active");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const generateStockNumber = () => {
    const yr = new Date().getFullYear();
    const prefix = `JY-${yr}-`;
    let maxNum = 0;
    for (const u of units) {
      const m = u.yard_stock_number.match(/(\d+)$/);
      if (m) {
        maxNum = Math.max(maxNum, Number(m[1]));
      }
    }
    const nextNum = String(maxNum + 1).padStart(2, "0");
    setYardStockNumber(`${prefix}${nextNum}`);
  };

  const openCreateDrawer = () => {
    setEditingId(null);
    const yr = new Date().getFullYear();
    let maxNum = 0;
    for (const u of units) {
      const m = u.yard_stock_number.match(/(\d+)$/);
      if (m) maxNum = Math.max(maxNum, Number(m[1]));
    }
    setYardStockNumber(`JY-${yr}-${String(maxNum + 1).padStart(2, "0")}`);
    setYear(String(yr - 4));
    setBrandName(brandNames[0] ?? "John Deere");
    setModel("");
    setEquipmentType("Zero-Turn Mower");
    setDeckSize('54" Fabricated');
    setEngineInfo("");
    setDonorReason("");
    setGoodParts([]);
    setPartInput("");
    setWholeChassisDollars("");
    setImageUrl("/images/banners/junkyard-hero-yard.jpg");
    setStatus("active");
    setError(null);
    setDrawerOpen(true);
  };

  const openEditDrawer = (u: JunkyardUnitRow) => {
    setEditingId(u.id);
    setYardStockNumber(u.yard_stock_number);
    setYear(String(u.year));
    setBrandName(u.brand_name_snapshot);
    setModel(u.model);
    setEquipmentType(u.equipment_type);
    setDeckSize(u.deck_size);
    setEngineInfo(u.engine_info);
    setDonorReason(u.donor_reason);
    setGoodParts(u.good_parts ?? []);
    setPartInput("");
    setWholeChassisDollars(
      u.whole_chassis_price_cents != null
        ? (u.whole_chassis_price_cents / 100).toFixed(2)
        : ""
    );
    setImageUrl(u.image_url);
    setStatus(u.status);
    setError(null);
    setDrawerOpen(true);
  };

  const addGoodPart = (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    setGoodParts((prev) =>
      prev.some((p) => p.toLowerCase() === clean.toLowerCase())
        ? prev
        : [...prev, clean]
    );
  };

  const handlePartKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addGoodPart(partInput);
      setPartInput("");
    }
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "junkyard");
      fd.append("altText", `${year} ${brandName} ${model}`.trim() || file.name);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? "Photo upload failed.");
      }
      setImageUrl(json.url as string);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Photo upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    // Include any un-submitted text typed in the good-parts box
    const finalParts = [...goodParts];
    if (partInput.trim()) {
      for (const piece of partInput.split(",")) {
        const clean = piece.trim();
        if (
          clean &&
          !finalParts.some((p) => p.toLowerCase() === clean.toLowerCase())
        ) {
          finalParts.push(clean);
        }
      }
    }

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
      yardRow: "Main Yard",
      goodParts: finalParts,
      wholeChassisPriceCents: wholeChassisDollars.trim()
        ? Math.round(Number(wholeChassisDollars) * 100)
        : null,
      imageUrl: imageUrl.trim() || "/images/banners/junkyard-hero-yard.jpg",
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
      setDrawerOpen(false);
      showToast(
        editingId
          ? `Updated ${saved.yard_stock_number} (${saved.year} ${saved.brand_name_snapshot} ${saved.model}).`
          : `Added ${saved.yard_stock_number} to the live Mower Junkyard.`
      );
      router.refresh();
    } catch {
      setError("Network error while saving donor unit.");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (
    u: JunkyardUnitRow,
    nextStatus: JunkyardUnitStatus
  ) => {
    setBusyId(u.id);
    try {
      const res = await fetch("/api/admin/junkyard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: u.id, status: nextStatus }),
      });
      const json = await res.json();
      if (res.ok && json.unit) {
        const updated = json.unit as JunkyardUnitRow;
        setUnits((prev) => prev.map((item) => (item.id === u.id ? updated : item)));
        showToast(
          `${u.yard_stock_number} marked as ${
            nextStatus === "active"
              ? "Active in Yard"
              : nextStatus === "sold"
                ? "Sold / Stripped"
                : "Archived"
          }.`
        );
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (u: JunkyardUnitRow) => {
    if (
      !window.confirm(
        `Delete donor unit ${u.yard_stock_number} (${u.year} ${u.brand_name_snapshot} ${u.model}) permanently?`
      )
    ) {
      return;
    }
    setBusyId(u.id);
    try {
      const res = await fetch(`/api/admin/junkyard?id=${encodeURIComponent(u.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setUnits((prev) => prev.filter((item) => item.id !== u.id));
        if (editingId === u.id) setDrawerOpen(false);
        showToast(`Deleted donor unit ${u.yard_stock_number}.`);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  // KPI metrics
  const counts = useMemo(() => {
    let active = 0;
    let sold = 0;
    let archived = 0;
    let wholeChassisActive = 0;
    for (const u of units) {
      if (u.status === "active") {
        active += 1;
        if (u.whole_chassis_price_cents != null) wholeChassisActive += 1;
      } else if (u.status === "sold") {
        sold += 1;
      } else {
        archived += 1;
      }
    }
    return { active, sold, archived, wholeChassisActive, all: units.length };
  }, [units]);

  // Filtered units
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return units.filter((u) => {
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      if (typeFilter !== "all" && u.equipment_type !== typeFilter) return false;
      if (!q) return true;
      return (
        u.yard_stock_number.toLowerCase().includes(q) ||
        u.brand_name_snapshot.toLowerCase().includes(q) ||
        u.model.toLowerCase().includes(q) ||
        String(u.year).includes(q) ||
        u.engine_info.toLowerCase().includes(q) ||
        u.deck_size.toLowerCase().includes(q) ||
        (u.good_parts ?? []).some((p) => p.toLowerCase().includes(q))
      );
    });
  }, [units, statusFilter, typeFilter, query]);

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
    resetPage,
  } = usePagination(filtered, 18);

  useEffect(() => {
    resetPage();
  }, [statusFilter, typeFilter, query, resetPage]);

  return (
    <div className="flex flex-col gap-5">
      {/* Clean Page Header */}
      <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-headline text-[24px] font-bold tracking-[-0.02em] text-on-surface sm:text-[28px]">
            Mower Junkyard
          </h1>
          <p className="mt-1 font-body text-[13.5px] text-on-surface-variant">
            List salvage donor mowers for custom OEM part pulls or as-is whole chassis sales.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/junkyard"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3.5 py-2 font-body text-[13px] font-semibold text-on-surface shadow-xs hover:bg-surface-container"
          >
            <ExternalLink className="h-3.5 w-3.5 text-on-surface-variant" />
            <span>View Live Yard</span>
          </Link>
          <Link
            href="/admin/products/import?tab=junkyard"
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary-container/40 px-3.5 py-2 font-body text-[13px] font-semibold text-primary shadow-xs hover:bg-primary hover:text-white transition-colors"
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span>Smart Import Donor</span>
          </Link>
          <button
            type="button"
            onClick={openCreateDrawer}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-body text-[13px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.97]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Donor Machine</span>
          </button>
        </div>
      </div>

      {/* Live Toast */}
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
          onClick={() =>
            setStatusFilter(statusFilter === "active" ? "all" : "active")
          }
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            statusFilter === "active"
              ? "border-primary/50 ring-1 ring-primary/15"
              : "border-outline-variant/90 hover:border-primary/35"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Active in Yard
            </span>
            <Wrench className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {counts.active}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Live on /junkyard storefront
          </p>
        </button>

        <div className="flex flex-col justify-between rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Whole Chassis Listed
            </span>
            <Tag className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {counts.wholeChassisActive}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            {counts.active - counts.wholeChassisActive} parts-only donors
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setStatusFilter(statusFilter === "sold" ? "all" : "sold")
          }
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            statusFilter === "sold"
              ? "border-amber-500 ring-1 ring-amber-400/30"
              : "border-outline-variant/90 hover:border-amber-400"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Sold / Stripped
            </span>
            <Archive className="h-4 w-4 text-on-surface-variant" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {counts.sold}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Hidden from public yard
          </p>
        </button>

        <Link
          href="/admin/inquiries"
          className="group flex flex-col justify-between rounded-xl border border-outline-variant/90 bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 hover:border-primary/45 active:scale-[0.99] sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Open Pull Requests
            </span>
            <Inbox className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-primary sm:text-[30px]">
            {openPullRequestsCount}
          </p>
          <span className="mt-2 inline-flex items-center gap-1 font-body text-[11.5px] font-semibold text-primary group-hover:underline">
            Open Pull Desk
            <ArrowUpRight className="h-3 w-3" />
          </span>
        </Link>
      </div>

      {/* Band 2: Status Tabs + Search & Equipment Filter */}
      <div ref={listTopRef} className="flex flex-col gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              ["all", "All Units", counts.all],
              ["active", "Active in Yard", counts.active],
              ["sold", "Sold / Stripped", counts.sold],
              ["archived", "Archived", counts.archived],
            ] as const
          ).map(([key, label, count]) => {
            const active = statusFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 font-body text-[13px] font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.98] ${
                  active
                    ? "bg-primary text-white shadow-xs"
                    : "border border-outline-variant/90 bg-surface text-on-surface-variant hover:border-primary/35 hover:text-on-surface"
                }`}
              >
                <span>{label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-surface-container text-on-surface-variant"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-xl border border-outline-variant/90 bg-surface p-3.5 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:flex-row sm:items-center">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by stock #, brand, model, engine, or pullable part..."
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-[13.5px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by equipment type"
            className="rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-[13px] font-medium text-on-surface"
          >
            <option value="all">All Equipment Types</option>
            {EQUIPMENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Band 3: Visual Donor Unit Cards Grid (Responsive 1 → 2 → 3 columns, Zero Sideways Scroll) */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-outline-variant/90 bg-surface px-6 py-16 text-center">
          <Wrench className="h-9 w-9 text-on-surface-variant/35" />
          <p className="mt-3 font-headline text-[16px] font-semibold text-on-surface">
            No donor machines match your filter
          </p>
          <p className="mt-1 max-w-sm font-body text-[13px] text-on-surface-variant">
            {units.length === 0
              ? "Add your first salvage donor mower to make it visible on the public Mower Junkyard page."
              : "Try clearing your search or switching status filters."}
          </p>
          <div className="mt-4 flex gap-2">
            {(query || statusFilter !== "all" || typeFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setStatusFilter("all");
                  setTypeFilter("all");
                }}
                className="rounded-lg border border-outline-variant px-3.5 py-2 font-body text-[12.5px] font-semibold text-on-surface hover:bg-surface-container"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={openCreateDrawer}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-body text-[12.5px] font-semibold text-on-primary hover:bg-secondary"
            >
              <Plus className="h-4 w-4" />
              Add Donor Machine
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {paginatedItems.map((u) => {
            const parts = u.good_parts ?? [];
            const busy = busyId === u.id;
            const isActive = u.status === "active";

            return (
              <article
                key={u.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,box-shadow] duration-150 hover:border-primary/40 hover:shadow-sm"
              >
                {/* Photo Header */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-container">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={u.image_url || "/images/banners/junkyard-hero-yard.jpg"}
                    alt={`${u.year} ${u.brand_name_snapshot} ${u.model}`}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/25" />

                  <div className="absolute left-3 top-3 flex items-center gap-1.5">
                    <span className="rounded-md bg-charcoal/85 px-2 py-0.5 font-mono text-[11px] font-semibold text-accent backdrop-blur-xs">
                      {u.yard_stock_number}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 font-body text-[11px] font-semibold capitalize backdrop-blur-xs ${
                        isActive
                          ? "bg-emerald-600/90 text-white"
                          : u.status === "sold"
                            ? "bg-amber-600/90 text-white"
                            : "bg-stone-700/90 text-white"
                      }`}
                    >
                      {isActive ? "Active in Yard" : u.status}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 text-white">
                    <span className="rounded-md bg-black/55 px-2 py-0.5 font-body text-[11px] font-medium backdrop-blur-xs">
                      {u.equipment_type} · {u.deck_size}
                    </span>
                    <span className="rounded-md bg-white/95 px-2.5 py-0.5 font-mono text-[12px] font-bold text-charcoal shadow-xs">
                      {u.whole_chassis_price_cents != null
                        ? formatMoney(u.whole_chassis_price_cents)
                        : "Parts Only"}
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div>
                    <h3 className="font-headline text-[16.5px] font-bold leading-snug text-on-surface">
                      {u.year} {u.brand_name_snapshot} {u.model}
                    </h3>
                    <p className="mt-0.5 font-body text-[12.5px] font-medium text-on-surface-variant">
                      {u.engine_info}
                    </p>
                  </div>

                  <p className="line-clamp-2 rounded-lg bg-surface-container-low px-3 py-2 font-body text-[12px] text-on-surface-variant">
                    {u.donor_reason}
                  </p>

                  {parts.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {parts.slice(0, 4).map((part) => (
                        <span
                          key={part}
                          className="rounded-md border border-outline-variant/80 bg-surface px-2 py-0.5 font-body text-[11px] font-medium text-on-surface"
                        >
                          {part}
                        </span>
                      ))}
                      {parts.length > 4 && (
                        <span className="rounded-md bg-surface-container px-2 py-0.5 font-mono text-[11px] text-on-surface-variant">
                          +{parts.length - 4} more
                        </span>
                      )}
                    </div>
                  )}

                  {/* Footer Actions */}
                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-outline-variant/70 pt-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleQuickStatus(u, isActive ? "sold" : "active")
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-body text-[12px] font-semibold transition-colors disabled:opacity-50 ${
                        isActive
                          ? "bg-amber-50 text-amber-900 hover:bg-amber-100"
                          : "bg-primary-container/70 text-on-primary-container hover:bg-primary-container"
                      }`}
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isActive ? (
                        <Archive className="h-3.5 w-3.5" />
                      ) : (
                        <RotateCcw className="h-3.5 w-3.5" />
                      )}
                      <span>{isActive ? "Mark Sold" : "Restore Active"}</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditDrawer(u)}
                        className="inline-flex items-center gap-1 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12px] font-semibold text-on-surface hover:border-primary hover:text-primary"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDelete(u)}
                        aria-label={`Delete ${u.yard_stock_number}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:border-error/40 hover:bg-error-container hover:text-error disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
          </div>
          <div className="rounded-xl border border-outline-variant/90 bg-surface px-4 py-3 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
            <PaginationBar
              page={page}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[12, 18, 36]}
              itemLabel="donor machines"
              scrollTargetRef={listTopRef}
              alwaysShow
            />
          </div>
        </div>
      )}

      {/* Slide-Over Add / Edit Donor Machine Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-charcoal/65 backdrop-blur-xs"
          onClick={() => setDrawerOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-xl flex-col bg-surface shadow-2xl"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-outline-variant/80 px-5 py-4">
              <div>
                <h2 className="font-headline text-[18px] font-bold text-on-surface">
                  {editingId ? `Edit ${yardStockNumber}` : "Add Donor Machine"}
                </h2>
                <p className="font-body text-[12px] text-on-surface-variant">
                  Published units appear immediately on /junkyard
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

            {/* Scrollable Form Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {error && (
                <div className="rounded-lg border border-error/30 bg-error-container px-4 py-3 font-body text-[12.5px] text-on-error-container">
                  {error}
                </div>
              )}

              {/* Direct Photo Upload */}
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-body text-[12.5px] font-semibold text-on-surface">
                    Donor Machine Photo
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 font-body text-[12px] font-semibold text-on-primary shadow-xs hover:bg-secondary">
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{uploading ? "Uploading..." : "Upload Photo"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      disabled={uploading}
                      onChange={handlePhotoUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-outline-variant bg-surface-container-low">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl || "/images/banners/junkyard-hero-yard.jpg"}
                    alt="Donor preview"
                    className="h-full w-full object-cover"
                  />
                </div>

                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Or paste photo URL..."
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 font-mono text-[12px] text-on-surface-variant"
                />
              </div>

              {/* Core Machine Details */}
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="font-body text-[12.5px] font-semibold text-on-surface">
                      Yard Stock # *
                    </label>
                    <button
                      type="button"
                      onClick={generateStockNumber}
                      className="inline-flex items-center gap-1 font-body text-[11px] font-semibold text-primary hover:underline"
                    >
                      <Wand2 className="h-3 w-3" />
                      Auto
                    </button>
                  </div>
                  <input
                    required
                    type="text"
                    value={yardStockNumber}
                    onChange={(e) =>
                      setYardStockNumber(e.target.value.toUpperCase())
                    }
                    placeholder="JY-2026-07"
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13px] focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    Model Year *
                  </label>
                  <input
                    required
                    type="number"
                    min="1960"
                    max="2100"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13px]"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    Brand *
                  </label>
                  <input
                    required
                    list="junkyard-brands-list"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    placeholder="John Deere, Exmark..."
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-body text-[13.5px]"
                  />
                  <datalist id="junkyard-brands-list">
                    {brandNames.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    Model *
                  </label>
                  <input
                    required
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="Z335E / Lazer Z"
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-body text-[13.5px]"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    Equipment Type
                  </label>
                  <select
                    value={equipmentType}
                    onChange={(e) => setEquipmentType(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-[13.5px]"
                  >
                    {EQUIPMENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    Deck Size *
                  </label>
                  <input
                    required
                    type="text"
                    value={deckSize}
                    onChange={(e) => setDeckSize(e.target.value)}
                    placeholder='54" Fabricated'
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-body text-[13.5px]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                  Engine Info *
                </label>
                <input
                  required
                  type="text"
                  value={engineInfo}
                  onChange={(e) => setEngineInfo(e.target.value)}
                  placeholder="Kawasaki FR691V 23HP (Good Compression)"
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 font-body text-[13.5px]"
                />
              </div>

              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                  Condition / Why It&apos;s In The Yard *
                </label>
                <textarea
                  required
                  rows={2}
                  value={donorReason}
                  onChange={(e) => setDonorReason(e.target.value)}
                  placeholder="Bent frame rail — 54-in deck shell, spindles & Hydro-Gear transaxles intact"
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 font-body text-[13.5px]"
                />
              </div>

              {/* Interactive Good Pullable Parts Builder */}
              <div className="flex flex-col gap-2.5 rounded-xl border border-outline-variant/80 bg-surface-container-low/60 p-3.5">
                <label className="font-body text-[12.5px] font-semibold text-on-surface">
                  Good Pullable Parts ({goodParts.length})
                </label>

                {goodParts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {goodParts.map((part) => (
                      <span
                        key={part}
                        className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 font-body text-[12px] font-medium text-white"
                      >
                        {part}
                        <button
                          type="button"
                          onClick={() =>
                            setGoodParts((prev) =>
                              prev.filter((p) => p !== part)
                            )
                          }
                          aria-label={`Remove ${part}`}
                          className="ml-0.5 opacity-80 hover:opacity-100"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={partInput}
                    onChange={(e) => setPartInput(e.target.value)}
                    onKeyDown={handlePartKeyDown}
                    placeholder="Type a part name and press Enter..."
                    className="flex-1 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 font-body text-[13px]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      addGoodPart(partInput);
                      setPartInput("");
                    }}
                    className="rounded-lg border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12.5px] font-semibold text-on-surface hover:border-primary hover:text-primary"
                  >
                    Add
                  </button>
                </div>

                {/* Quick-Tap Common Parts */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {COMMON_GOOD_PARTS.filter(
                    (c) =>
                      !goodParts.some(
                        (g) => g.toLowerCase() === c.toLowerCase()
                      )
                  ).map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => addGoodPart(chip)}
                      className="rounded-md border border-outline-variant bg-surface px-2 py-0.5 font-body text-[11px] font-medium text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
                    >
                      + {chip}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pricing & Visibility */}
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    Whole Chassis Price ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={wholeChassisDollars}
                    onChange={(e) => setWholeChassisDollars(e.target.value)}
                    placeholder="Leave blank = Parts Only"
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    Yard Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as JunkyardUnitStatus)
                    }
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-[13px]"
                  >
                    <option value="active">Active (Live on /junkyard)</option>
                    <option value="sold">Sold / Stripped</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Sticky Drawer Footer */}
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
                disabled={saving || uploading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2 font-body text-[13px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] hover:bg-secondary active:scale-[0.97] disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {editingId ? "Save Donor Unit" : "Publish to Junkyard"}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
