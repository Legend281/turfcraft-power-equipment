"use client";

import {
  useMemo,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  Recycle,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { getStaticModelsForBrand } from "@/lib/data/brand-models-catalog";
import {
  extractImagesFromClipboardHtml,
  type JunkyardDonorDraft,
} from "@/lib/admin/import-intelligence-shared";

interface JunkyardImportPanelProps {
  brands: Array<{ name: string; slug: string }>;
}

const EQUIPMENT_TYPES = [
  "Zero-Turn Mower",
  "Riding Lawn Tractor",
  "Walk-Behind Mower",
  "Stand-On Mower",
];

const QUICK_PART_SUGGESTIONS = [
  "Fabricated Deck Shell",
  "Hydro-Gear Transaxles",
  "Electric PTO Clutch",
  "Spindle Assemblies",
  "Running Engine Assembly",
  "Front Caster Forks",
  "Rear Turf Tires & Rims",
  "Seat & Suspension Assembly",
  "Steering Control Arms",
  "Fuel Tank",
  "Wiring Harness & Switch Panel",
];

const ENGINE_ONLY_SLUGS = new Set([
  "kawasaki-engines",
  "kohler-engines",
  "briggs-stratton",
  "vanguard",
  "honda-engines",
  "kubota-engines",
  "yanmar",
  "yamaha-engines",
  "subaru-robin",
  "mtd-powermore",
  "loncin",
  "tecumseh",
  "onan",
  "predator",
]);

export function JunkyardImportPanel({ brands }: JunkyardImportPanelProps) {
  const router = useRouter();
  const mowerBrands = useMemo(
    () => brands.filter((b) => !ENGINE_ONLY_SLUGS.has(b.slug)),
    [brands]
  );

  const [inputMode, setInputMode] = useState<"paste" | "url">("paste");
  const [sourceUrl, setSourceUrl] = useState("");
  const [rawText, setRawText] = useState("");
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [aiEnhancing, setAiEnhancing] = useState(false);
  const [clipboardPhotoNotice, setClipboardPhotoNotice] = useState<string | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<JunkyardDonorDraft | null>(null);
  const [partInput, setPartInput] = useState("");
  const [savedNotice, setSavedNotice] = useState<{
    yardStockNumber: string;
    label: string;
  } | null>(null);

  const brandModels = useMemo(
    () => (draft?.brandSlug ? getStaticModelsForBrand(draft.brandSlug) : []),
    [draft?.brandSlug]
  );

  async function uploadDonorFile(file: File) {
    setUploadingPhoto(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "junkyard");
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json.url) {
        setError(json.error ?? "Could not upload donor photo.");
        return;
      }
      if (draft) {
        setDraft({
          ...draft,
          imageUrls: [json.url, ...draft.imageUrls.filter((u) => u !== json.url)].slice(0, 4),
        });
      } else {
        setUploadedPhotoUrl(json.url);
      }
    } catch {
      setError("Network error while uploading donor photo.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await uploadDonorFile(file);
  }

  async function handleRichPaste(e: ClipboardEvent<HTMLElement>) {
    for (const item of Array.from(e.clipboardData?.items ?? [])) {
      if (item.type.startsWith("image/")) {
        const f = item.getAsFile();
        if (f) {
          e.preventDefault();
          await uploadDonorFile(f);
          setClipboardPhotoNotice("Uploaded donor screenshot straight from clipboard!");
          return;
        }
      }
    }
    const html = e.clipboardData?.getData("text/html") ?? "";
    if (html) {
      const imgs = extractImagesFromClipboardHtml(html);
      if (imgs[0]) {
        setUploadedPhotoUrl(imgs[0]);
        setClipboardPhotoNotice(
          `Auto-captured donor photo from pasted listing!`
        );
      }
    }
  }

  async function handleAiEnhanceDonor() {
    if (!draft) return;
    setError(null);
    setAiEnhancing(true);
    try {
      const res = await fetch("/api/admin/products/ai-enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "junkyard",
          rawText,
          year: draft.year,
          brandName: draft.brandName,
          model: draft.model,
          equipmentType: draft.equipmentType,
          deckSize: draft.deckSize,
          engineInfo: draft.engineInfo,
          donorReason: draft.donorReason,
          goodParts: draft.goodParts,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.donor) {
        setError(json.error ?? "AI Donor Enhance failed.");
        return;
      }
      setDraft({
        ...draft,
        ...json.donor,
      });
    } catch {
      setError("Network error while running AI Donor Enhance.");
    } finally {
      setAiEnhancing(false);
    }
  }

  async function handleAnalyze() {
    setError(null);
    setSavedNotice(null);

    if (inputMode === "url" && !sourceUrl.trim().startsWith("http")) {
      setError("Paste a valid donor listing URL starting with https://.");
      return;
    }
    if (inputMode === "paste" && rawText.trim().length < 10) {
      setError(
        "Paste donor machine details (year, brand, model, deck size, engine status, what is good/damaged)."
      );
      return;
    }

    setAnalyzing(true);
    try {
      const payload =
        inputMode === "url"
          ? { action: "preview-url", url: sourceUrl.trim() }
          : {
              action: "parse-text",
              rawText,
              imageUrls: uploadedPhotoUrl ? [uploadedPhotoUrl] : [],
            };

      const res = await fetch("/api/admin/junkyard/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.donor) {
        setError(json.error ?? "Could not analyze donor machine.");
        if (json.blocked) setInputMode("paste");
        return;
      }
      setDraft(json.donor as JunkyardDonorDraft);
    } catch {
      setError("Network error while analyzing donor listing.");
    } finally {
      setAnalyzing(false);
    }
  }

  function addGoodPart(part: string) {
    if (!draft) return;
    const clean = part.trim();
    if (!clean) return;
    if (draft.goodParts.some((p) => p.toLowerCase() === clean.toLowerCase())) {
      return;
    }
    setDraft({ ...draft, goodParts: [...draft.goodParts, clean] });
  }

  function handlePartKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addGoodPart(partInput);
      setPartInput("");
    }
  }

  async function handleSaveDonor() {
    if (!draft) return;
    setError(null);
    if (!draft.yardStockNumber.trim() || !draft.model.trim()) {
      setError("Yard Stock # and Model are required.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/junkyard/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "commit",
          mirrorImage: true,
          unit: {
            yardStockNumber: draft.yardStockNumber.trim().toUpperCase(),
            year: Number(draft.year) || new Date().getFullYear() - 5,
            brandSlug: draft.brandSlug,
            brandName: draft.brandName,
            model: draft.model.trim(),
            equipmentType: draft.equipmentType,
            deckSize: draft.deckSize.trim() || '52" Deck',
            engineInfo: draft.engineInfo.trim() || "Inspect engine",
            donorReason: draft.donorReason.trim(),
            yardRow: draft.yardRow.trim() || "Main Yard",
            goodParts: draft.goodParts,
            wholeChassisPriceDollars: draft.wholeChassisPriceDollars,
            imageUrl: draft.imageUrls[0] ?? "",
            status: "active",
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to publish donor machine.");
        return;
      }

      setSavedNotice({
        yardStockNumber: draft.yardStockNumber.trim().toUpperCase(),
        label: `${draft.year} ${draft.brandName} ${draft.model}`,
      });
      setDraft(null);
      setRawText("");
      setSourceUrl("");
      setUploadedPhotoUrl("");
      router.refresh();
    } catch {
      setError("Network error while saving donor machine.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Step 1: URL or Smart Paste Intake */}
      <section className="rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-charcoal text-accent">
              <Recycle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                1. Import Salvage Donor Machine to /junkyard
              </h2>
              <p className="mt-0.5 font-body text-[12.5px] text-on-surface-variant">
                Paste a Marketplace/auction/dealer listing URL or raw notes — TurfCraft auto-detects Year, Brand (31 mower brands), Model (1,835+ catalog), Deck Size, Engine, Salvageable Parts, and assigns the next Yard Stock #.
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-lg border border-outline-variant bg-surface-container-low p-0.5">
            <button
              type="button"
              onClick={() => setInputMode("paste")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-body text-[12px] font-semibold transition-colors ${
                inputMode === "paste"
                  ? "bg-primary text-white"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              <span>Smart Paste Text</span>
            </button>
            <button
              type="button"
              onClick={() => setInputMode("url")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-body text-[12px] font-semibold transition-colors ${
                inputMode === "url"
                  ? "bg-primary text-white"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>Listing URL</span>
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {inputMode === "url" ? (
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-[12px] font-semibold uppercase text-on-surface-variant">
                Partner / Auction Listing URL
              </span>
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://partner-dealer.com/used/2019-exmark-lazer-z-60-parts-mower"
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-mono text-[13px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
              />
            </label>
          ) : (
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-[12px] font-semibold uppercase text-on-surface-variant">
                Paste Donor Machine Details (Marketplace, Dealer Sheet, or WhatsApp — Ctrl+V also captures photos!)
              </span>
              <textarea
                rows={5}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                onPaste={handleRichPaste}
                placeholder={`Example:\n2020 Exmark Lazer Z E-Series 60" Zero-Turn — $950 whole chassis\nKawasaki FX751V 24.5HP blown engine (thrown rod), clean 60" fabricated deck shell, strong Hydro-Gear ZT-3400 transaxles, good Ogura PTO clutch, spindles, seat, and rear turf tires.`}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low p-3 font-body text-[13px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
              />
            </label>
          )}
          {clipboardPhotoNotice && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-body text-[12px] font-semibold text-emerald-800">
              ✓ {clipboardPhotoNotice}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-[12.5px] font-semibold text-primary hover:border-primary">
                {uploadingPhoto ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImagePlus className="h-4 w-4" />
                )}
                <span>
                  {uploadedPhotoUrl ? "Photo Attached (Replace)" : "Upload Donor Photo"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  disabled={uploadingPhoto}
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </label>
              {uploadedPhotoUrl && (
                <span className="font-mono text-[11px] text-emerald-700">
                  Ready to attach
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={analyzing}
              onClick={handleAnalyze}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-body text-[13.5px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] hover:bg-secondary active:scale-[0.97] disabled:opacity-50"
            >
              {analyzing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 text-accent" />
              )}
              <span>
                {analyzing ? "Analyzing Donor Unit..." : "Analyze & Build Donor Listing"}
              </span>
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-error/35 bg-error-container/40 px-4 py-3 text-error">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="font-body text-[13px]">{error}</p>
        </div>
      )}

      {savedNotice && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3.5 text-emerald-950">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            <p className="font-body text-[13.5px]">
              Published{" "}
              <strong className="font-mono">{savedNotice.yardStockNumber}</strong>{" "}
              — <strong>{savedNotice.label}</strong> to live Junkyard!
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/admin/junkyard"
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-400 bg-white px-3 py-1.5 font-body text-[12px] font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              <span>Manage Junkyard</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/junkyard"
              target="_blank"
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 font-body text-[12px] font-semibold text-white hover:bg-emerald-800"
            >
              <span>View Live /junkyard</span>
            </Link>
          </div>
        </div>
      )}

      {/* Step 2: Structured Donor Machine Review Card */}
      {draft && (
        <section className="overflow-hidden rounded-xl border border-primary/35 bg-surface shadow-[0_10px_32px_rgba(12,26,18,0.08)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/80 bg-surface-container-low/65 px-5 py-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-headline text-[17px] font-bold text-on-surface">
                2. Review Salvage Donor Unit
              </h2>
              <span className="rounded bg-charcoal px-2.5 py-0.5 font-mono text-[11px] font-semibold text-accent">
                Goes to: /junkyard ({draft.yardStockNumber})
              </span>
              {draft.detectedModelSlugs.length > 0 && (
                <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-800">
                  Catalog model matched
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={aiEnhancing || saving}
                onClick={handleAiEnhanceDonor}
                className="inline-flex items-center gap-1.5 rounded-lg bg-charcoal px-4 py-2.5 font-body text-[13px] font-semibold text-accent shadow-xs hover:bg-primary hover:text-white disabled:opacity-50"
              >
                {aiEnhancing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wand2 className="h-4 w-4" />
                )}
                <span>
                  {aiEnhancing ? "Cleaning with AI..." : "AI Clean & Enrich Parts"}
                </span>
              </button>

              <button
                type="button"
                disabled={saving || aiEnhancing}
                onClick={handleSaveDonor}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-body text-[13.5px] font-semibold text-on-primary shadow-xs hover:bg-secondary disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                <span>{saving ? "Publishing..." : "Publish Donor to /junkyard"}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-4 p-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <label className="flex flex-col gap-1 sm:col-span-3">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Yard Stock # *
                </span>
                <input
                  type="text"
                  value={draft.yardStockNumber}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      yardStockNumber: e.target.value.toUpperCase(),
                    })
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-[13px] font-semibold text-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Year *
                </span>
                <input
                  type="number"
                  min={1960}
                  max={2100}
                  value={draft.year}
                  onChange={(e) =>
                    setDraft({ ...draft, year: Number(e.target.value) || 2020 })
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-[13px] text-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1 sm:col-span-3">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Mower Brand *
                </span>
                <select
                  value={draft.brandSlug}
                  onChange={(e) => {
                    const b = mowerBrands.find((x) => x.slug === e.target.value);
                    setDraft({
                      ...draft,
                      brandSlug: e.target.value,
                      brandName: b?.name ?? draft.brandName,
                    });
                  }}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[13px] text-on-surface"
                >
                  <option value="">Select Brand...</option>
                  {mowerBrands.map((b) => (
                    <option key={b.slug} value={b.slug}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 sm:col-span-4">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Model * (or pick from catalog)
                </span>
                <input
                  type="text"
                  list="junkyard-brand-models"
                  value={draft.model}
                  onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[13px] font-semibold text-on-surface"
                />
                {brandModels.length > 0 && (
                  <datalist id="junkyard-brand-models">
                    {brandModels.slice(0, 250).map((m) => (
                      <option
                        key={m.slug}
                        value={
                          m.modelName &&
                          m.modelName.toLowerCase() !==
                            m.modelNumber.toLowerCase()
                            ? `${m.modelName} (${m.modelNumber})`
                            : m.modelNumber
                        }
                      />
                    ))}
                  </datalist>
                )}
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <label className="flex flex-col gap-1 sm:col-span-3">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Equipment Type
                </span>
                <select
                  value={draft.equipmentType}
                  onChange={(e) =>
                    setDraft({ ...draft, equipmentType: e.target.value })
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[13px] text-on-surface"
                >
                  {EQUIPMENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 sm:col-span-3">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Deck Size
                </span>
                <input
                  type="text"
                  value={draft.deckSize}
                  onChange={(e) =>
                    setDraft({ ...draft, deckSize: e.target.value })
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[13px] text-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1 sm:col-span-4">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Engine Info
                </span>
                <input
                  type="text"
                  value={draft.engineInfo}
                  onChange={(e) =>
                    setDraft({ ...draft, engineInfo: e.target.value })
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[13px] text-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Chassis Price ($)
                </span>
                <input
                  type="number"
                  min={0}
                  step="1"
                  placeholder="Optional"
                  value={draft.wholeChassisPriceDollars ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      wholeChassisPriceDollars: e.target.value
                        ? Number(e.target.value)
                        : null,
                    })
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-[13px] text-on-surface"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <label className="flex flex-col gap-1 sm:col-span-9">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Donor Reason / Condition Summary
                </span>
                <input
                  type="text"
                  value={draft.donorReason}
                  onChange={(e) =>
                    setDraft({ ...draft, donorReason: e.target.value })
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[13px] text-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1 sm:col-span-3">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Yard Row / Bay
                </span>
                <input
                  type="text"
                  value={draft.yardRow}
                  onChange={(e) =>
                    setDraft({ ...draft, yardRow: e.target.value })
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[13px] text-on-surface"
                />
              </label>
            </div>

            {/* Good Salvageable Parts Chips */}
            <div className="space-y-2 rounded-lg border border-outline-variant/80 bg-surface-container-low/60 p-3.5">
              <span className="font-body text-[11.5px] font-semibold uppercase text-on-surface-variant">
                Good Salvageable Parts ({draft.goodParts.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {draft.goodParts.map((part) => (
                  <span
                    key={part}
                    className="inline-flex items-center gap-1 rounded-md border border-primary/30 bg-surface px-2.5 py-1 font-body text-[12px] font-medium text-on-surface"
                  >
                    <span>{part}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          goodParts: draft.goodParts.filter((p) => p !== part),
                        })
                      }
                      aria-label={`Remove ${part}`}
                      className="rounded-full p-0.5 text-on-surface-variant hover:text-error"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  type="text"
                  value={partInput}
                  onChange={(e) => setPartInput(e.target.value)}
                  onKeyDown={handlePartKeyDown}
                  placeholder="Add salvageable part & press Enter..."
                  className="min-w-[220px] flex-1 rounded-md border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12.5px] text-on-surface"
                />
                <button
                  type="button"
                  onClick={() => {
                    addGoodPart(partInput);
                    setPartInput("");
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12px] font-semibold text-primary hover:border-primary"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Part</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1 pt-1">
                {QUICK_PART_SUGGESTIONS.filter(
                  (s) => !draft.goodParts.includes(s)
                )
                  .slice(0, 6)
                  .map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => addGoodPart(s)}
                      className="rounded border border-outline-variant/80 bg-surface px-2 py-0.5 font-body text-[11px] text-on-surface-variant hover:border-primary hover:text-primary"
                    >
                      + {s}
                    </button>
                  ))}
              </div>
            </div>

            {/* Photo Preview & Upload */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/80 pt-3">
              <div className="flex items-center gap-3">
                {draft.imageUrls[0] ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={draft.imageUrls[0]}
                    alt="Donor preview"
                    className="h-16 w-24 rounded-lg border border-outline-variant object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-24 items-center justify-center rounded-lg border border-dashed border-outline-variant bg-surface-container-low text-[11px] text-on-surface-variant">
                    Default Yard Img
                  </div>
                )}
                <div className="text-[12px] text-on-surface-variant">
                  <p className="font-semibold text-on-surface">Donor Photo</p>
                  <p>External URLs are mirrored into Supabase Storage on publish.</p>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12px] font-semibold text-primary hover:border-primary">
                {uploadingPhoto ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ImagePlus className="h-3.5 w-3.5" />
                )}
                <span>Upload / Replace Photo</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  disabled={uploadingPhoto}
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </label>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
