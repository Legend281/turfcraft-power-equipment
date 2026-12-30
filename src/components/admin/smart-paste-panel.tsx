"use client";

import { useState, type ChangeEvent, type ClipboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Star,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import type { ProductCondition, ShippingClass } from "@/types/database";
import {
  detectCompatibleModelSlugs,
  extractImagesFromClipboardHtml,
  generateTurfcraftSku,
} from "@/lib/admin/import-intelligence-shared";
import { ModelCompatibilityPicker } from "./model-compatibility-picker";

type DepartmentKey =
  | "new-mowers"
  | "used-mowers"
  | "new-parts"
  | "used-parts"
  | "engines";
type DefaultDepartmentChoice = "auto" | DepartmentKey;

interface SmartPasteDraft {
  name: string;
  sku: string;
  mpn: string;
  brandSlug: string;
  categorySlug: string;
  condition: ProductCondition;
  status: "draft" | "published";
  priceDollars: number;
  salePriceDollars: number | null;
  shippingClass: ShippingClass;
  quantityOnHand: number;
  shortDescription: string;
  description: string;
  specRows: Array<{ key: string; value: string }>;
  imageUrls: string[];
  compatibleModelSlugs: string[];
  crossReferenceMpns: string[];
  usedYear: number | null;
  usedHours: number | null;
  existingProduct: { id: string; name: string; slug: string } | null;
  aiEnhanced?: boolean;
}

interface SmartPastePanelProps {
  brands: Array<{ name: string; slug: string }>;
  categories: Array<{ name: string; slug: string }>;
}

const MOWER_CAT_SLUGS = new Set([
  "zero-turn-riding",
  "zero-turn-mowers",
  "riding-mowers",
  "walk-behind-mowers",
  "used-equipment",
  "lawn-mowers",
]);

function inferDepartment(
  categorySlug: string,
  condition: ProductCondition
): DepartmentKey {
  const s = categorySlug.toLowerCase();
  if (s === "replacement-engines") return "engines";
  const isMower =
    MOWER_CAT_SLUGS.has(s) || (s.includes("mower") && !s.includes("part"));
  if (isMower) return condition === "new" ? "new-mowers" : "used-mowers";
  return condition === "new" ? "new-parts" : "used-parts";
}

function resolveCategoryForDepartment(
  dept: DepartmentKey,
  currentCategorySlug: string,
  categories: Array<{ name: string; slug: string }>
): {
  categorySlug: string;
  condition: ProductCondition;
  shippingClass: ShippingClass;
} {
  const hasCat = (slug: string) => categories.some((c) => c.slug === slug);
  const currentIsMower = MOWER_CAT_SLUGS.has(currentCategorySlug.toLowerCase());

  if (dept === "new-mowers") {
    const categorySlug =
      currentIsMower && currentCategorySlug !== "used-equipment"
        ? currentCategorySlug
        : hasCat("zero-turn-mowers")
          ? "zero-turn-mowers"
          : hasCat("lawn-mowers")
            ? "lawn-mowers"
            : currentCategorySlug;
    return { categorySlug, condition: "new", shippingClass: "freight_ltl" };
  }
  if (dept === "used-mowers") {
    const categorySlug = hasCat("used-equipment")
      ? "used-equipment"
      : currentIsMower
        ? currentCategorySlug
        : hasCat("zero-turn-mowers")
          ? "zero-turn-mowers"
          : currentCategorySlug;
    return { categorySlug, condition: "used", shippingClass: "freight_ltl" };
  }
  if (dept === "engines") {
    const categorySlug = hasCat("replacement-engines")
      ? "replacement-engines"
      : hasCat("mower-engine-parts")
        ? "mower-engine-parts"
        : currentCategorySlug;
    return {
      categorySlug,
      condition: "new",
      shippingClass:
        categorySlug === "replacement-engines" ? "freight_ltl" : "parcel",
    };
  }
  const categorySlug =
    !currentIsMower && currentCategorySlug
      ? currentCategorySlug
      : hasCat("mower-engine-parts")
        ? "mower-engine-parts"
        : categories.find((c) => !MOWER_CAT_SLUGS.has(c.slug))?.slug ??
          currentCategorySlug;
  return {
    categorySlug,
    condition: dept === "new-parts" ? "new" : "used",
    shippingClass:
      categorySlug === "replacement-engines" ? "freight_ltl" : "parcel",
  };
}

export function SmartPastePanel({ brands, categories }: SmartPastePanelProps) {
  const router = useRouter();
  const [rawText, setRawText] = useState("");
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [defaultDepartment, setDefaultDepartment] =
    useState<DefaultDepartmentChoice>("auto");
  const [defaultBrandSlug, setDefaultBrandSlug] = useState("auto");
  const [defaultStatus, setDefaultStatus] = useState<"draft" | "published">(
    "published"
  );
  const [defaultStock, setDefaultStock] = useState("5");

  const [analyzing, setAnalyzing] = useState(false);
  const [aiEnhancing, setAiEnhancing] = useState(false);
  const [clipboardPhotoNotice, setClipboardPhotoNotice] = useState<string | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<SmartPasteDraft | null>(null);
  const [savedNotice, setSavedNotice] = useState<{
    name: string;
    sku: string;
    mirroredImageCount: number;
  } | null>(null);

  async function uploadSelectedFiles(files: File[]) {
    if (files.length === 0) return;

    setUploadingPhoto(true);
    setError(null);
    try {
      const nextUrls: string[] = [];
      for (const file of files.slice(0, 4)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", "products");
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: fd,
        });
        const json = await res.json();
        if (res.ok && json.url) {
          nextUrls.push(json.url);
        } else {
          setError(json.error ?? `Could not upload ${file.name}.`);
        }
      }
      if (nextUrls.length > 0) {
        if (draft) {
          setDraft((prev) =>
            prev
              ? {
                  ...prev,
                  imageUrls: [...prev.imageUrls, ...nextUrls].slice(0, 6),
                }
              : prev
          );
        } else {
          setUploadedUrls((prev) => [...prev, ...nextUrls].slice(0, 6));
        }
      }
    } catch {
      setError("Network error while uploading image.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    await uploadSelectedFiles(files);
  }

  async function handleRichPaste(e: ClipboardEvent<HTMLElement>) {
    // 1. Check if user pasted a direct screenshot / image file via Ctrl+V
    const imageFiles: File[] = [];
    for (const item of Array.from(e.clipboardData?.items ?? [])) {
      if (item.type.startsWith("image/")) {
        const f = item.getAsFile();
        if (f) imageFiles.push(f);
      }
    }
    if (imageFiles.length > 0) {
      e.preventDefault();
      await uploadSelectedFiles(imageFiles);
      setClipboardPhotoNotice(
        `Uploaded ${imageFiles.length} pasted screenshot${
          imageFiles.length === 1 ? "" : "s"
        } straight from clipboard!`
      );
      return;
    }

    // 2. Check copied webpage HTML for hidden product photos!
    const html = e.clipboardData?.getData("text/html") ?? "";
    if (html) {
      const foundImgs = extractImagesFromClipboardHtml(html);
      if (foundImgs.length > 0) {
        const existing = imageUrlInput
          .split(/[\s,]+/)
          .map((u) => u.trim())
          .filter((u) => /^https?:\/\//i.test(u));
        const merged = Array.from(new Set([...existing, ...foundImgs])).slice(
          0,
          6
        );
        setImageUrlInput(merged.join(", "));
        setClipboardPhotoNotice(
          `Auto-captured ${foundImgs.length} product photo${
            foundImgs.length === 1 ? "" : "s"
          } from the copied webpage!`
        );
      }
    }
  }

  async function handleAiEnhanceDraft() {
    if (!draft) return;
    setError(null);
    setAiEnhancing(true);
    try {
      const specObj: Record<string, string> = {};
      for (const r of draft.specRows) {
        if (r.key.trim() && r.value.trim()) {
          specObj[r.key.trim()] = r.value.trim();
        }
      }

      const res = await fetch("/api/admin/products/ai-enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "product",
          items: [
            {
              name: draft.name,
              brandSlug: draft.brandSlug,
              department: inferDepartment(draft.categorySlug, draft.condition),
              condition: draft.condition,
              sku: draft.sku,
              mpn: draft.mpn,
              priceDollars: draft.priceDollars,
              description: draft.description || rawText,
              specifications: specObj,
              compatibleModelSlugs: draft.compatibleModelSlugs,
            },
          ],
        }),
      });

      const json = await res.json();
      const enhanced = json.items?.[0];
      if (!res.ok || !enhanced) {
        setError(json.error ?? "AI SEO Enhance failed.");
        return;
      }

      const nextSpecs = Object.entries(
        (enhanced.specifications ?? {}) as Record<string, string>
      ).map(([key, value]) => ({ key, value }));

      setDraft({
        ...draft,
        name: enhanced.name || draft.name,
        brandSlug: enhanced.brandSlug || draft.brandSlug,
        shortDescription: enhanced.shortDescription || draft.shortDescription,
        description: enhanced.description || draft.description,
        specRows: nextSpecs.length > 0 ? nextSpecs : draft.specRows,
        crossReferenceMpns:
          Array.isArray(enhanced.crossReferenceMpns) &&
          enhanced.crossReferenceMpns.length > 0
            ? enhanced.crossReferenceMpns
            : draft.crossReferenceMpns,
        compatibleModelSlugs:
          Array.isArray(enhanced.compatibleModelSlugs) &&
          enhanced.compatibleModelSlugs.length > 0
            ? enhanced.compatibleModelSlugs
            : draft.compatibleModelSlugs,
        usedYear: enhanced.usedYear ?? draft.usedYear,
        usedHours: enhanced.usedHours ?? draft.usedHours,
        aiEnhanced: true,
      });
    } catch {
      setError("Network error while running AI SEO Enhance.");
    } finally {
      setAiEnhancing(false);
    }
  }

  async function handleAnalyze() {
    setError(null);
    setSavedNotice(null);
    if (rawText.trim().length < 15) {
      setError(
        "Copy & paste the product details from the partner page first (title, price, description, and specs)."
      );
      return;
    }

    const pastedImgUrls = imageUrlInput
      .split(/[\s,]+/)
      .map((u) => u.trim())
      .filter((u) => /^https?:\/\//i.test(u));
    const combinedImages = Array.from(
      new Set([...uploadedUrls, ...pastedImgUrls])
    ).slice(0, 6);

    setAnalyzing(true);
    try {
      const res = await fetch("/api/admin/products/import-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "parse-text",
          rawText,
          imageUrls: combinedImages,
          defaults: {
            department: defaultDepartment,
            brandSlug: defaultBrandSlug,
            condition:
              defaultDepartment === "used-mowers" ||
              defaultDepartment === "used-parts"
                ? "used"
                : "new",
            status: defaultStatus,
            priceAdjustPercent: 0,
            defaultStock: Math.max(0, Math.round(Number(defaultStock) || 0)),
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.item) {
        setError(json.error ?? "Unable to analyze pasted product text.");
        return;
      }

      const item = json.item;
      const specEntries = Object.entries(
        (item.specifications ?? {}) as Record<string, string>
      ).map(([key, value]) => ({ key, value }));

      setDraft({
        name: item.name ?? "",
        sku: item.sku ?? "",
        mpn: item.mpn ?? item.sku ?? "",
        brandSlug: item.brandSlug ?? "",
        categorySlug: item.categorySlug ?? "",
        condition: item.condition ?? "new",
        status: item.status ?? defaultStatus,
        priceDollars: Number(item.priceDollars) || 0,
        salePriceDollars:
          item.salePriceDollars != null ? Number(item.salePriceDollars) : null,
        shippingClass: item.shippingClass ?? "parcel",
        quantityOnHand: Number(item.quantityOnHand) || 0,
        shortDescription: item.shortDescription ?? "",
        description: item.description ?? "",
        specRows: specEntries,
        imageUrls: Array.isArray(item.imageUrls) ? item.imageUrls : [],
        compatibleModelSlugs: Array.isArray(item.compatibleModelSlugs)
          ? item.compatibleModelSlugs
          : [],
        crossReferenceMpns: Array.isArray(item.crossReferenceMpns)
          ? item.crossReferenceMpns
          : [],
        usedYear: item.usedYear != null ? Number(item.usedYear) : null,
        usedHours: item.usedHours != null ? Number(item.usedHours) : null,
        existingProduct: item.existingProduct ?? null,
      });
    } catch {
      setError("Network error while analyzing pasted text.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSaveDraft() {
    if (!draft) return;
    setError(null);
    if (draft.name.trim().length < 3 || draft.sku.trim().length < 2) {
      setError("Product title (min 3 chars) and SKU (min 2 chars) are required.");
      return;
    }

    const specifications: Record<string, string> = {};
    for (const row of draft.specRows) {
      const k = row.key.trim();
      const v = row.value.trim();
      if (k && v) specifications[k] = v;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/products/import-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "commit",
          mirrorImages: true,
          items: [
            {
              sourceUrl: "smart-paste",
              name: draft.name.trim(),
              sku: draft.sku.trim().toUpperCase(),
              mpn: draft.mpn.trim() || draft.sku.trim().toUpperCase(),
              brandSlug: draft.brandSlug,
              categorySlug: draft.categorySlug,
              condition: draft.condition,
              status: draft.status,
              priceDollars: Number(draft.priceDollars) || 0,
              salePriceDollars: draft.salePriceDollars,
              shippingClass: draft.shippingClass,
              quantityOnHand: Math.max(
                0,
                Math.round(Number(draft.quantityOnHand) || 0)
              ),
              shortDescription: draft.shortDescription.trim(),
              description: draft.description.trim(),
              specifications,
              imageUrls: draft.imageUrls,
              compatibleModelSlugs: draft.compatibleModelSlugs,
              crossReferenceMpns: draft.crossReferenceMpns,
              usedYear: draft.usedYear,
              usedHours: draft.usedHours,
            },
          ],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to save product.");
        return;
      }
      if (json.errors?.length > 0) {
        setError(json.errors[0].error);
        return;
      }

      setSavedNotice({
        name: draft.name.trim(),
        sku: draft.sku.trim().toUpperCase(),
        mirroredImageCount: json.mirroredImageCount ?? 0,
      });
      setDraft(null);
      setRawText("");
      setImageUrlInput("");
      setUploadedUrls([]);
      router.refresh();
    } catch {
      setError("Network error while saving product to catalog.");
    } finally {
      setSaving(false);
    }
  }

  const currentDept = draft
    ? inferDepartment(draft.categorySlug, draft.condition)
    : "new-mowers";
  const targetPath = draft
    ? draft.brandSlug
      ? `/${currentDept}/${draft.brandSlug}`
      : `/${currentDept}`
    : "";

  return (
    <div className="flex flex-col gap-5">
      {/* Saved Success Banner */}
      {savedNotice && (
        <div className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary-container/80 p-5 text-on-primary-container">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-headline text-[17px] font-bold">
              <CheckCircle2 className="h-5 w-5" />
              Saved &ldquo;{savedNotice.name}&rdquo; ({savedNotice.sku})
            </div>
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-body text-[13px] font-semibold text-white hover:bg-secondary"
            >
              View Products
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <p className="font-body text-[13px]">
            Ready to paste your next product below!
          </p>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-error/30 bg-error-container px-4 py-3 font-body text-[13px] text-on-error-container">
          <span className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </span>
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

      {/* Step 1: Raw Copy-Paste Box */}
      <section className="overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/80 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-accent">
              <ClipboardPaste className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-headline text-[16px] font-bold text-on-surface">
                1. Copy &amp; Paste Any Blocked Partner Product Page
              </h2>
              <p className="font-body text-[12.5px] text-on-surface-variant">
                For sites behind Cloudflare or login walls: highlight &amp; copy the title, price, features, and specs right from your browser, paste below, and we automatically organize every field.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <label className="flex flex-col gap-1.5">
            <span className="font-body text-[12.5px] font-semibold text-on-surface">
              Raw Product Text (Ctrl+A / Ctrl+C from partner page — Ctrl+V also auto-captures photos &amp; screenshots!)
            </span>
            <textarea
              rows={8}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              onPaste={handleRichPaste}
              disabled={analyzing || saving}
              placeholder={
                'Paste everything here — e.g.\nHustler Super Z HyperDrive 60" (943977)\n$18,799.00  Was $21,460.00\nKey Features\n• 16 mph Top Speed – Exceptional productivity...\nSpecifications\nEngine: Kawasaki FX1000 EFI\nCutting Width: 60" Side Discharge...'
              }
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low p-3.5 font-body text-[13px] leading-relaxed text-on-surface placeholder:text-on-surface-variant/55 focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </label>
          {clipboardPhotoNotice && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-body text-[12px] font-semibold text-emerald-800">
              ✓ {clipboardPhotoNotice}
            </p>
          )}

          {/* Photos Upload OR Paste Image URLs */}
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-outline-variant/80 bg-surface-container-low/50 p-3.5 lg:grid-cols-12">
            <div className="flex flex-col gap-1.5 lg:col-span-7">
              <span className="font-body text-[12px] font-semibold text-on-surface">
                Product Image URLs (Optional — right-click photo → Copy Image Address)
              </span>
              <input
                type="text"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="https://partner-site.com/image1.jpg, https://partner-site.com/image2.jpg"
                className="rounded-lg border border-outline-variant bg-surface px-3 py-2 font-mono text-[12px] text-on-surface focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col justify-end gap-1.5 lg:col-span-5">
              <span className="font-body text-[12px] font-semibold text-on-surface">
                Or Upload Saved Photos Directly
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3.5 py-2 font-body text-[12.5px] font-semibold text-on-surface transition-colors hover:border-primary hover:text-primary">
                  {uploadingPhoto ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImagePlus className="h-4 w-4 text-primary" />
                  )}
                  <span>
                    {uploadingPhoto ? "Uploading..." : "Upload Photos"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    multiple
                    disabled={uploadingPhoto}
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
                {uploadedUrls.length > 0 && (
                  <span className="rounded bg-emerald-50 px-2 py-1 font-mono text-[11px] font-semibold text-emerald-800">
                    {uploadedUrls.length} uploaded
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Defaults Bar */}
          <div className="grid grid-cols-1 gap-3 border-t border-outline-variant/70 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex flex-col gap-1">
              <span className="font-body text-[12px] font-semibold text-on-surface-variant">
                Target Storefront Page
              </span>
              <select
                value={defaultDepartment}
                onChange={(e) =>
                  setDefaultDepartment(e.target.value as DefaultDepartmentChoice)
                }
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[13px] font-semibold text-on-surface"
              >
                <option value="auto">Auto-Detect (Smart)</option>
                <option value="new-mowers">New Mowers (/new-mowers)</option>
                <option value="used-mowers">Used Mowers (/used-mowers)</option>
                <option value="new-parts">New Parts (/new-parts)</option>
                <option value="used-parts">Used Parts (/used-parts)</option>
                <option value="engines">Engines (/engines)</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-body text-[12px] font-semibold text-on-surface-variant">
                Brand
              </span>
              <select
                value={defaultBrandSlug}
                onChange={(e) => setDefaultBrandSlug(e.target.value)}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[13px] text-on-surface"
              >
                <option value="auto">Auto-Detect from Text</option>
                {brands.map((b) => (
                  <option key={b.slug} value={b.slug}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-body text-[12px] font-semibold text-on-surface-variant">
                Import Status
              </span>
              <select
                value={defaultStatus}
                onChange={(e) =>
                  setDefaultStatus(e.target.value as "draft" | "published")
                }
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[13px] text-on-surface"
              >
                <option value="published">Published (Live Immediately)</option>
                <option value="draft">Draft (Review Before Live)</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-body text-[12px] font-semibold text-on-surface-variant">
                Starting Stock Qty
              </span>
              <input
                type="number"
                min={0}
                value={defaultStock}
                onChange={(e) => setDefaultStock(e.target.value)}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-[13px] text-on-surface"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-outline-variant/70 pt-4">
            {(rawText || draft) && (
              <button
                type="button"
                onClick={() => {
                  setRawText("");
                  setImageUrlInput("");
                  setUploadedUrls([]);
                  setDraft(null);
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-[13px] font-semibold text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
            <button
              type="button"
              disabled={analyzing || rawText.trim().length < 15}
              onClick={handleAnalyze}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-body text-[13.5px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.97] disabled:opacity-50"
            >
              {analyzing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 text-accent" />
              )}
              <span>
                {analyzing ? "Organizing Product..." : "Analyze & Organize Product"}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Step 2: Organized Product Review & Edit Card */}
      {draft && (
        <section className="overflow-hidden rounded-xl border border-primary/35 bg-surface shadow-[0_10px_32px_rgba(12,26,18,0.08)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/80 bg-surface-container-low/65 px-5 py-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-headline text-[17px] font-bold text-on-surface">
                2. Review Organized Product
              </h2>
              <span className="rounded bg-primary-container px-2.5 py-0.5 font-mono text-[11px] font-semibold text-primary">
                Goes to: {targetPath}
              </span>
              {draft.existingProduct ? (
                <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-900">
                  Updates Existing SKU
                </span>
              ) : (
                <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-800">
                  New Product
                </span>
              )}
              {draft.compatibleModelSlugs.length > 0 && (
                <span className="rounded bg-sky-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-900">
                  {draft.compatibleModelSlugs.length} model
                  {draft.compatibleModelSlugs.length === 1 ? "" : "s"} linked
                </span>
              )}
              <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-800">
                {draft.specRows.length} specs extracted
              </span>
              {draft.aiEnhanced && (
                <span className="rounded bg-charcoal px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-accent">
                  AI SEO Enhanced
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={aiEnhancing || saving}
                onClick={handleAiEnhanceDraft}
                className="inline-flex items-center gap-1.5 rounded-lg bg-charcoal px-4 py-2.5 font-body text-[13px] font-semibold text-accent shadow-xs hover:bg-primary hover:text-white disabled:opacity-50"
              >
                {aiEnhancing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wand2 className="h-4 w-4" />
                )}
                <span>
                  {aiEnhancing
                    ? "Rewriting with AI..."
                    : draft.aiEnhanced
                      ? "Re-run AI SEO"
                      : "AI Enhance & SEO Rewrite"}
                </span>
              </button>

              <button
                type="button"
                disabled={saving || aiEnhancing}
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-body text-[13.5px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] hover:bg-secondary active:scale-[0.97] disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                <span>
                  {saving ? "Saving to Catalog..." : "Import Product to Catalog"}
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-5 p-5">
            {/* Core Product Fields */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <label className="flex flex-col gap-1 sm:col-span-6">
                <span className="font-body text-[11.5px] font-semibold uppercase text-on-surface-variant">
                  Product Title *
                </span>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[13.5px] font-semibold text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
                />
              </label>

              <div className="flex flex-col gap-1 sm:col-span-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-body text-[11.5px] font-semibold uppercase text-on-surface-variant">
                    TurfCraft SKU *
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const gen = generateTurfcraftSku({
                        department: currentDept,
                        brandSlug: draft.brandSlug,
                        mpn: draft.mpn,
                        title: draft.name,
                        randomSuffix: true,
                      });
                      setDraft({
                        ...draft,
                        sku: gen.sku,
                        mpn: draft.mpn || gen.mpn,
                      });
                    }}
                    className="inline-flex items-center gap-0.5 font-body text-[10.5px] font-semibold text-primary hover:underline"
                  >
                    <Wand2 className="h-2.5 w-2.5" />
                    Gen
                  </button>
                </div>
                <input
                  type="text"
                  value={draft.sku}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sku: e.target.value.toUpperCase(),
                    })
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-[12.5px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
                />
              </div>

              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-body text-[11.5px] font-semibold uppercase text-on-surface-variant">
                  Regular Price ($)
                </span>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={draft.priceDollars}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      priceDollars: Number(e.target.value) || 0,
                    })
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-[13px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-body text-[11.5px] font-semibold uppercase text-on-surface-variant">
                  Sale Price ($)
                </span>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={draft.salePriceDollars ?? ""}
                  placeholder="Optional"
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      salePriceDollars: e.target.value
                        ? Number(e.target.value)
                        : null,
                    })
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-[13px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
                />
              </label>
            </div>

            {/* Department, Brand, Category, Shipping, Stock */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <label className="flex flex-col gap-1">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Storefront Page
                </span>
                <select
                  value={currentDept}
                  onChange={(e) => {
                    const nextDept = e.target.value as DepartmentKey;
                    const next = resolveCategoryForDepartment(
                      nextDept,
                      draft.categorySlug,
                      categories
                    );
                    const gen = generateTurfcraftSku({
                      department: nextDept,
                      brandSlug: draft.brandSlug,
                      mpn: draft.mpn,
                      title: draft.name,
                    });
                    setDraft({
                      ...draft,
                      ...next,
                      sku: draft.sku.startsWith("TC-") ? gen.sku : draft.sku,
                    });
                  }}
                  className="rounded-lg border border-primary/40 bg-primary-container/25 px-2.5 py-2 font-body text-[12.5px] font-semibold text-primary"
                >
                  <option value="new-mowers">New Mowers</option>
                  <option value="used-mowers">Used Mowers</option>
                  <option value="new-parts">New Parts</option>
                  <option value="used-parts">Used Parts</option>
                  <option value="engines">Engines</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Brand
                </span>
                <select
                  value={draft.brandSlug}
                  onChange={(e) => {
                    const nextBrand = e.target.value;
                    const specObj: Record<string, string> = {};
                    for (const r of draft.specRows) {
                      if (r.key.trim() && r.value.trim()) {
                        specObj[r.key.trim()] = r.value.trim();
                      }
                    }
                    const nextModels = nextBrand
                      ? detectCompatibleModelSlugs({
                          brandSlug: nextBrand,
                          name: draft.name,
                          mpn: draft.mpn,
                          sku: draft.sku,
                          description: draft.description,
                          specifications: specObj,
                        })
                      : [];
                    const gen = generateTurfcraftSku({
                      department: currentDept,
                      brandSlug: nextBrand,
                      mpn: draft.mpn,
                      title: draft.name,
                    });
                    setDraft({
                      ...draft,
                      brandSlug: nextBrand,
                      compatibleModelSlugs: nextModels,
                      sku: draft.sku.startsWith("TC-") ? gen.sku : draft.sku,
                    });
                  }}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-2 font-body text-[12.5px] text-on-surface"
                >
                  <option value="">Unassigned</option>
                  {brands.map((b) => (
                    <option key={b.slug} value={b.slug}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Category
                </span>
                <select
                  value={draft.categorySlug}
                  onChange={(e) =>
                    setDraft({ ...draft, categorySlug: e.target.value })
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-2 font-body text-[12.5px] text-on-surface"
                >
                  <option value="">Unassigned</option>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Shipping
                </span>
                <select
                  value={draft.shippingClass}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      shippingClass: e.target.value as ShippingClass,
                    })
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-2 font-body text-[12.5px] text-on-surface"
                >
                  <option value="parcel">Parcel</option>
                  <option value="freight_ltl">LTL Freight</option>
                  <option value="local_pickup_only">Local Pickup</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Stock Qty
                </span>
                <input
                  type="number"
                  min={0}
                  value={draft.quantityOnHand}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      quantityOnHand: Number(e.target.value) || 0,
                    })
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-2 font-mono text-[12.5px] text-on-surface"
                />
              </label>
            </div>

            {/* Interactive Equipment Model Compatibility Picker */}
            <ModelCompatibilityPicker
              brandSlug={draft.brandSlug}
              brands={brands}
              selectedSlugs={draft.compatibleModelSlugs}
              onChange={(nextSlugs) =>
                setDraft({ ...draft, compatibleModelSlugs: nextSlugs })
              }
              onApplyInferredBrand={(inferredBrand, matchedSlugs) =>
                setDraft({
                  ...draft,
                  brandSlug: inferredBrand,
                  compatibleModelSlugs: matchedSlugs,
                })
              }
              autoDetectContext={{
                name: draft.name,
                mpn: draft.mpn,
                sku: draft.sku,
                description: draft.description,
                specifications: Object.fromEntries(
                  draft.specRows
                    .filter((r) => r.key.trim() && r.value.trim())
                    .map((r) => [r.key.trim(), r.value.trim()])
                ),
              }}
            />

            {/* Auto-Detected Used Equipment & Cross-Reference OEM Part Metadata */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <label className="flex flex-col gap-1 sm:col-span-6">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Cross-Reference / Replaced OEM MPNs (comma-separated)
                </span>
                <input
                  type="text"
                  value={draft.crossReferenceMpns.join(", ")}
                  placeholder="e.g. 116-1620, 109-9282 (auto-detected if present)"
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      crossReferenceMpns: e.target.value
                        .split(",")
                        .map((s) => s.trim().toUpperCase())
                        .filter(Boolean),
                    })
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 font-mono text-[12px] text-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1 sm:col-span-3">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Equipment Year (Used)
                </span>
                <input
                  type="number"
                  min={1960}
                  max={2100}
                  placeholder="Optional"
                  value={draft.usedYear ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      usedYear: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 font-mono text-[12.5px] text-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1 sm:col-span-3">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  Operating Hours (Used)
                </span>
                <input
                  type="number"
                  min={0}
                  max={50000}
                  placeholder="Optional"
                  value={draft.usedHours ?? ""}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      usedHours: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 font-mono text-[12.5px] text-on-surface"
                />
              </label>
            </div>

            {/* Organized Description + Editable Technical Specifications Split */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="flex flex-col gap-2 lg:col-span-7">
                <span className="font-body text-[12px] font-semibold uppercase text-on-surface-variant">
                  Organized Description (uses ## Headings &amp; - Feature Bullets)
                </span>
                <textarea
                  rows={12}
                  value={draft.description}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      description: e.target.value,
                      shortDescription: e.target.value
                        .replace(/^##\s+.*$/gm, "")
                        .replace(/^-\s+/gm, "")
                        .trim()
                        .slice(0, 240),
                    })
                  }
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low p-3 font-body text-[13px] leading-relaxed text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-2 lg:col-span-5">
                <div className="flex items-center justify-between">
                  <span className="font-body text-[12px] font-semibold uppercase text-on-surface-variant">
                    Technical Specifications ({draft.specRows.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        specRows: [...draft.specRows, { key: "", value: "" }],
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-outline-variant bg-surface px-2.5 py-1 font-body text-[11.5px] font-semibold text-primary hover:border-primary"
                  >
                    <Plus className="h-3 w-3" />
                    Add Spec
                  </button>
                </div>

                <div className="flex max-h-[310px] flex-col gap-2 overflow-y-auto rounded-lg border border-outline-variant bg-surface-container-low/60 p-3">
                  {draft.specRows.length === 0 ? (
                    <p className="py-4 text-center font-body text-[12.5px] text-on-surface-variant">
                      No specs detected — click &ldquo;Add Spec&rdquo; to add rows manually.
                    </p>
                  ) : (
                    draft.specRows.map((row, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={row.key}
                          placeholder="Spec (e.g. Engine)"
                          onChange={(e) => {
                            const next = [...draft.specRows];
                            next[idx] = { ...row, key: e.target.value };
                            setDraft({ ...draft, specRows: next });
                          }}
                          className="w-2/5 rounded-md border border-outline-variant bg-surface px-2.5 py-1.5 font-body text-[12px] font-semibold text-on-surface"
                        />
                        <input
                          type="text"
                          value={row.value}
                          placeholder="Value (e.g. 38.5 HP)"
                          onChange={(e) => {
                            const next = [...draft.specRows];
                            next[idx] = { ...row, value: e.target.value };
                            setDraft({ ...draft, specRows: next });
                          }}
                          className="flex-1 rounded-md border border-outline-variant bg-surface px-2.5 py-1.5 font-mono text-[12px] text-on-surface"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              specRows: draft.specRows.filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          aria-label="Remove spec row"
                          className="rounded p-1 text-on-surface-variant hover:text-error"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Photos Preview & Direct Upload */}
            <div
              onPaste={handleRichPaste}
              className="flex flex-col gap-2 border-t border-outline-variant/80 pt-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-body text-[12px] font-semibold uppercase text-on-surface-variant">
                  Product Photos ({draft.imageUrls.length} · click ★ to set Cover · Ctrl+V pastes screenshots)
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12px] font-semibold text-primary hover:border-primary">
                  {uploadingPhoto ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="h-3.5 w-3.5" />
                  )}
                  <span>Add Photos</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    multiple
                    disabled={uploadingPhoto}
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
              </div>
              {draft.imageUrls.length > 0 && (
                <div className="flex flex-wrap gap-2.5">
                  {draft.imageUrls.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className={`relative h-20 w-20 overflow-hidden rounded-lg border bg-surface ${
                        idx === 0
                          ? "border-primary ring-2 ring-primary/25"
                          : "border-outline-variant"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                      {idx === 0 ? (
                        <span className="absolute bottom-1 left-1 rounded bg-primary px-1 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                          Cover
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            const chosen = draft.imageUrls[idx];
                            if (!chosen) return;
                            setDraft({
                              ...draft,
                              imageUrls: [
                                chosen,
                                ...draft.imageUrls.filter((_, i) => i !== idx),
                              ],
                            });
                          }}
                          title="Set as Main Cover Photo"
                          className="absolute bottom-1 left-1 flex h-5 w-5 items-center justify-center rounded-full bg-charcoal/85 text-accent hover:bg-primary hover:text-white"
                        >
                          <Star className="h-3 w-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            imageUrls: draft.imageUrls.filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                        aria-label="Remove photo"
                        className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-charcoal/85 text-white hover:bg-error"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
