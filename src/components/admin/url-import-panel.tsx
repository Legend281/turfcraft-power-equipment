"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  ImageIcon,
  Link2,
  Loader2,
  Package,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import type { ProductCondition, ShippingClass } from "@/types/database";
import { detectCompatibleModelSlugs } from "@/lib/admin/import-intelligence-shared";
import { ModelCompatibilityPicker } from "./model-compatibility-picker";

interface ExtractedDraftItem {
  id: string;
  selected: boolean;
  sourceUrl: string;
  sourceHost: string;
  ok: boolean;
  blocked?: boolean;
  error?: string;
  extractionMethod?: "shopify-json" | "json-ld" | "open-graph";
  name: string;
  sku: string;
  mpn: string;
  brandSlug: string;
  brandNameDetected: string | null;
  categorySlug: string;
  condition: ProductCondition;
  status: "draft" | "published";
  priceDollars: number;
  salePriceDollars: number | null;
  shippingClass: ShippingClass;
  quantityOnHand: number;
  shortDescription: string;
  description: string;
  specifications: Record<string, string>;
  imageUrls: string[];
  compatibleModelSlugs?: string[];
  crossReferenceMpns?: string[];
  usedYear?: number | null;
  usedHours?: number | null;
  existingProduct?: { id: string; name: string; slug: string } | null;
}

type DepartmentKey =
  | "new-mowers"
  | "used-mowers"
  | "new-parts"
  | "used-parts"
  | "engines";
type DefaultDepartmentChoice = "auto" | DepartmentKey;

const MOWER_CAT_SLUGS = new Set([
  "zero-turn-riding",
  "zero-turn-mowers",
  "riding-mowers",
  "walk-behind-mowers",
  "used-equipment",
  "lawn-mowers",
]);

function inferItemDepartment(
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

function getDepartmentLabel(dept: DepartmentKey): string {
  switch (dept) {
    case "new-mowers":
      return "New Mowers";
    case "used-mowers":
      return "Used Mowers";
    case "new-parts":
      return "New Parts";
    case "used-parts":
      return "Used Parts";
    case "engines":
      return "Engines";
  }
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

  const categorySlug = !currentIsMower && currentCategorySlug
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

interface UrlImportPanelProps {
  brands: Array<{ name: string; slug: string }>;
  categories: Array<{ name: string; slug: string }>;
  onSwitchToSmartPaste?: () => void;
}

function extractUrlsFromText(input: string): string[] {
  const matches = input.match(/https?:\/\/[^\s,;"'<>()]+/gi) ?? [];
  const cleaned = matches
    .map((u) => u.replace(/[.,;]+$/, "").trim())
    .filter((u) => u.length >= 8);
  return Array.from(new Set(cleaned));
}

export function UrlImportPanel({
  brands,
  categories,
  onSwitchToSmartPaste,
}: UrlImportPanelProps) {
  const router = useRouter();
  const [urlText, setUrlText] = useState("");
  const [defaultDepartment, setDefaultDepartment] =
    useState<DefaultDepartmentChoice>("auto");
  const [defaultBrandSlug, setDefaultBrandSlug] = useState<string>("auto");
  const [defaultStatus, setDefaultStatus] = useState<"draft" | "published">(
    "draft"
  );
  const [priceAdjustPercent, setPriceAdjustPercent] = useState<string>("0");
  const [defaultStock, setDefaultStock] = useState<string>("5");
  const [mirrorImages, setMirrorImages] = useState(true);

  const [fetching, setFetching] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<ExtractedDraftItem[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<"all" | "ready" | "issues">(
    "all"
  );
  const [commitResult, setCommitResult] = useState<{
    createdCount: number;
    updatedCount: number;
    mirroredImageCount: number;
    errors: Array<{ sku: string; name: string; error: string }>;
  } | null>(null);

  const parsedUrls = useMemo(() => extractUrlsFromText(urlText), [urlText]);
  const overLimit = parsedUrls.length > 50;

  const readyDrafts = useMemo(() => drafts.filter((d) => d.ok), [drafts]);
  const issueDrafts = useMemo(() => drafts.filter((d) => !d.ok), [drafts]);
  const selectedDrafts = useMemo(
    () => drafts.filter((d) => d.ok && d.selected),
    [drafts]
  );

  const visibleDrafts = useMemo(() => {
    if (filterMode === "ready") return readyDrafts;
    if (filterMode === "issues") return issueDrafts;
    return drafts;
  }, [drafts, readyDrafts, issueDrafts, filterMode]);

  async function handleFetchPreview() {
    setError(null);
    setCommitResult(null);
    if (parsedUrls.length === 0) {
      setError(
        "Paste at least one product URL (starting with https://) to fetch."
      );
      return;
    }

    const batch = parsedUrls.slice(0, 50);
    const pct = Number(priceAdjustPercent) || 0;
    const stock = Math.max(0, Math.round(Number(defaultStock) || 0));

    setFetching(true);
    try {
      const inferredCondition: ProductCondition =
        defaultDepartment === "used-mowers" || defaultDepartment === "used-parts"
          ? "used"
          : "new";

      const res = await fetch("/api/admin/products/import-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "preview",
          urls: batch,
          defaults: {
            department: defaultDepartment,
            condition: inferredCondition,
            status: defaultStatus,
            priceAdjustPercent: pct,
            defaultStock: stock,
          },
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to fetch product URLs.");
        return;
      }

      const items: ExtractedDraftItem[] = (json.items ?? []).map(
        (item: Omit<ExtractedDraftItem, "id" | "selected">, idx: number) => ({
          ...item,
          brandSlug:
            defaultBrandSlug !== "auto" ? defaultBrandSlug : item.brandSlug,
          id: `${idx}-${item.sourceUrl}`,
          selected: Boolean(item.ok),
        })
      );
      setDrafts(items);
      setFilterMode("all");
      setExpandedId(null);
    } catch {
      setError("Network error while fetching partner product pages.");
    } finally {
      setFetching(false);
    }
  }

  function updateDraft(id: string, patch: Partial<ExtractedDraftItem>) {
    setDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...patch } : d))
    );
  }

  function toggleAllSelected(checked: boolean) {
    setDrafts((prev) =>
      prev.map((d) => (d.ok ? { ...d, selected: checked } : d))
    );
  }

  function applyDepartmentToItem(id: string, dept: DepartmentKey) {
    setDrafts((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const next = resolveCategoryForDepartment(
          dept,
          d.categorySlug,
          categories
        );
        return { ...d, ...next };
      })
    );
  }

  function applyDepartmentToAllSelected(dept: DepartmentKey) {
    setDrafts((prev) =>
      prev.map((d) => {
        if (!d.ok || !d.selected) return d;
        const next = resolveCategoryForDepartment(
          dept,
          d.categorySlug,
          categories
        );
        return { ...d, ...next };
      })
    );
  }

  function applyBrandToAllSelected(brandSlug: string) {
    if (!brandSlug) return;
    const resolved = brandSlug === "__clear__" ? "" : brandSlug;
    setDrafts((prev) =>
      prev.map((d) => {
        if (!d.ok || !d.selected) return d;
        const nextModels = resolved
          ? detectCompatibleModelSlugs({
              brandSlug: resolved,
              name: d.name,
              mpn: d.mpn,
              sku: d.sku,
              description: d.description,
              specifications: d.specifications,
            })
          : [];
        return { ...d, brandSlug: resolved, compatibleModelSlugs: nextModels };
      })
    );
  }

  async function handleCommitImport() {
    if (selectedDrafts.length === 0) return;
    setError(null);
    setCommitResult(null);

    const invalidItem = selectedDrafts.find(
      (d) => d.name.trim().length < 3 || d.sku.trim().length < 2
    );
    if (invalidItem) {
      setError(
        `Check "${invalidItem.name || invalidItem.sourceHost}" — product name (min 3 chars) and SKU (min 2 chars) are required.`
      );
      return;
    }

    setCommitting(true);
    try {
      const res = await fetch("/api/admin/products/import-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "commit",
          mirrorImages,
          items: selectedDrafts.map((d) => ({
            sourceUrl: d.sourceUrl,
            name: d.name.trim(),
            sku: d.sku.trim().toUpperCase(),
            mpn: d.mpn.trim() || d.sku.trim().toUpperCase(),
            brandSlug: d.brandSlug,
            categorySlug: d.categorySlug,
            condition: d.condition,
            status: d.status,
            priceDollars: Number(d.priceDollars) || 0,
            salePriceDollars: d.salePriceDollars,
            shippingClass: d.shippingClass,
            quantityOnHand: Math.max(0, Math.round(Number(d.quantityOnHand) || 0)),
            shortDescription: d.shortDescription.trim(),
            description: d.description.trim(),
            specifications: d.specifications,
            imageUrls: d.imageUrls,
            compatibleModelSlugs: d.compatibleModelSlugs ?? [],
            crossReferenceMpns: d.crossReferenceMpns ?? [],
            usedYear: d.usedYear ?? null,
            usedHours: d.usedHours ?? null,
          })),
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to import selected products.");
        return;
      }

      setCommitResult({
        createdCount: json.createdCount ?? 0,
        updatedCount: json.updatedCount ?? 0,
        mirroredImageCount: json.mirroredImageCount ?? 0,
        errors: json.errors ?? [],
      });
      router.refresh();
    } catch {
      setError("Network error while saving imported products.");
    } finally {
      setCommitting(false);
    }
  }

  function resetAll() {
    setUrlText("");
    setDrafts([]);
    setCommitResult(null);
    setError(null);
    setExpandedId(null);
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Step 1: Paste URLs & Import Defaults */}
      <section className="overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/80 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-accent">
              <Link2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-headline text-[16px] font-bold text-on-surface">
                1. Paste Partner Product Links (1 to 50 URLs)
              </h2>
              <p className="font-body text-[12.5px] text-on-surface-variant">
                Auto-captures title, price, SKU/MPN, brand, description, specs, and photos from partner dealer, Shopify, or WooCommerce product pages.
              </p>
            </div>
          </div>

          <span
            className={`rounded-md px-2.5 py-1 font-mono text-[12px] font-semibold tabular-nums ${
              overLimit
                ? "bg-error-container text-error"
                : parsedUrls.length > 0
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-surface-container text-on-surface-variant"
            }`}
          >
            {parsedUrls.length} / 50 URLs
          </span>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <label className="flex flex-col gap-1.5">
            <span className="font-body text-[12.5px] font-semibold text-on-surface">
              Product Links (one URL per line — you can mix different partner sites)
            </span>
            <textarea
              rows={6}
              value={urlText}
              onChange={(e) => setUrlText(e.target.value)}
              disabled={fetching || committing}
              placeholder={
                "https://partner-site.com/products/exmark-lazer-z-60-zero-turn\nhttps://another-supplier.com/product/kohler-7000-series-24hp-engine\nhttps://dealer-parts.com/products/cub-cadet-54-deck-rebuild-kit"
              }
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low p-3.5 font-mono text-[12.5px] leading-relaxed text-on-surface placeholder:text-on-surface-variant/55 focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </label>

          {overLimit && (
            <p className="font-body text-[12.5px] text-amber-800">
              You pasted {parsedUrls.length} links — the first 50 unique links will be fetched in this batch.
            </p>
          )}

          {/* Defaults Grid */}
          <div className="grid grid-cols-1 gap-3 border-t border-outline-variant/70 pt-4 sm:grid-cols-2 lg:grid-cols-5">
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
                Default Brand
              </span>
              <select
                value={defaultBrandSlug}
                onChange={(e) => setDefaultBrandSlug(e.target.value)}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[13px] text-on-surface"
              >
                <option value="auto">Auto-Detect from Page</option>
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
                <option value="draft">Draft (Review Before Live)</option>
                <option value="published">Published (Live Immediately)</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-body text-[12px] font-semibold text-on-surface-variant">
                Price Adjustment (%)
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  step="1"
                  min={-90}
                  max={500}
                  value={priceAdjustPercent}
                  onChange={(e) => setPriceAdjustPercent(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-[13px] text-on-surface"
                />
                <span className="font-mono text-[12px] text-on-surface-variant">
                  %
                </span>
              </div>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-body text-[12px] font-semibold text-on-surface-variant">
                Starting Stock Qty
              </span>
              <input
                type="number"
                min={0}
                max={9999}
                value={defaultStock}
                onChange={(e) => setDefaultStock(e.target.value)}
                className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-mono text-[13px] text-on-surface"
              />
            </label>
          </div>

          <div className="flex flex-col justify-between gap-3 border-t border-outline-variant/70 pt-4 sm:flex-row sm:items-center">
            <label className="inline-flex cursor-pointer items-center gap-2.5 font-body text-[13px] text-on-surface">
              <input
                type="checkbox"
                checked={mirrorImages}
                onChange={(e) => setMirrorImages(e.target.checked)}
                className="h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary"
              />
              <span>
                Save product photos into our Supabase Storage{" "}
                <span className="text-on-surface-variant">
                  (recommended — prevents broken partner images)
                </span>
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-2">
              {(urlText.trim() || drafts.length > 0) &&
                !fetching &&
                !committing && (
                  <button
                    type="button"
                    onClick={resetAll}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-[13px] font-semibold text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Clear
                  </button>
                )}

              <button
                type="button"
                disabled={fetching || committing || parsedUrls.length === 0}
                onClick={handleFetchPreview}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-body text-[13.5px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.97] disabled:opacity-50"
              >
                {fetching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4 text-accent" />
                )}
                <span>
                  {fetching
                    ? `Fetching ${Math.min(parsedUrls.length, 50)} URLs...`
                    : `Fetch & Preview (${Math.min(parsedUrls.length, 50)})`}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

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

      {/* Commit Complete Banner */}
      {commitResult && (
        <div className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary-container/80 p-5 text-on-primary-container">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-headline text-[17px] font-bold">
              <CheckCircle2 className="h-5 w-5" />
              Partner Products Imported to Catalog
            </div>
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-body text-[13px] font-semibold text-white hover:bg-secondary"
            >
              View Products
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <p className="font-body text-[13.5px]">
            Created <strong>{commitResult.createdCount}</strong> new{" "}
            {commitResult.createdCount === 1 ? "product" : "products"}, updated{" "}
            <strong>{commitResult.updatedCount}</strong> existing{" "}
            {commitResult.updatedCount === 1 ? "product" : "products"}, and
            saved <strong>{commitResult.mirroredImageCount}</strong>{" "}
            {commitResult.mirroredImageCount === 1 ? "photo" : "photos"} to
            Supabase Storage.
          </p>
          {commitResult.errors.length > 0 && (
            <div className="rounded-lg border border-error/25 bg-surface/90 p-3 text-error">
              <p className="font-body text-[12.5px] font-semibold">
                {commitResult.errors.length} item(s) could not be saved:
              </p>
              <ul className="mt-1 list-disc pl-5 font-body text-[12px]">
                {commitResult.errors.map((e) => (
                  <li key={`${e.sku}-${e.name}`}>
                    {e.name} ({e.sku}): {e.error}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Step 2: Editable Preview & Bulk Commit */}
      {drafts.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
          <div className="flex flex-col justify-between gap-4 border-b border-outline-variant/80 p-5 lg:flex-row lg:items-center">
            <div>
              <h2 className="font-headline text-[17px] font-bold text-on-surface">
                2. Review &amp; Edit Captured Products ({drafts.length})
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFilterMode("all")}
                  className={`rounded-md px-2.5 py-1 font-body text-[12px] font-semibold transition-colors ${
                    filterMode === "all"
                      ? "bg-charcoal text-white"
                      : "bg-surface-container text-on-surface-variant"
                  }`}
                >
                  All ({drafts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode("ready")}
                  className={`rounded-md px-2.5 py-1 font-body text-[12px] font-semibold transition-colors ${
                    filterMode === "ready"
                      ? "bg-primary text-white"
                      : "bg-emerald-50 text-emerald-800"
                  }`}
                >
                  Ready ({readyDrafts.length})
                </button>
                {issueDrafts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setFilterMode("issues")}
                    className={`rounded-md px-2.5 py-1 font-body text-[12px] font-semibold transition-colors ${
                      filterMode === "issues"
                        ? "bg-error text-white"
                        : "bg-error-container text-error"
                    }`}
                  >
                    Blocked / Issues ({issueDrafts.length})
                  </button>
                )}

                {readyDrafts.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      toggleAllSelected(
                        selectedDrafts.length < readyDrafts.length
                      )
                    }
                    className="ml-1 font-body text-[12px] font-semibold text-primary hover:underline"
                  >
                    {selectedDrafts.length < readyDrafts.length
                      ? "Select All Ready"
                      : "Deselect All"}
                  </button>
                )}
              </div>

              {selectedDrafts.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-body text-[11.5px] font-semibold text-on-surface-variant">
                      Move all {selectedDrafts.length} selected to:
                    </span>
                    {(
                      [
                        "new-mowers",
                        "used-mowers",
                        "new-parts",
                        "used-parts",
                        "engines",
                      ] as const
                    ).map((dept) => (
                      <button
                        key={dept}
                        type="button"
                        onClick={() => applyDepartmentToAllSelected(dept)}
                        className="rounded-md border border-outline-variant bg-surface-container-low px-2.5 py-1 font-body text-[11.5px] font-semibold text-on-surface transition-colors hover:border-primary hover:bg-primary-container/50 hover:text-primary"
                      >
                        {getDepartmentLabel(dept)}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 border-l border-outline-variant pl-2">
                    <span className="font-body text-[11.5px] font-semibold text-on-surface-variant">
                      Brand:
                    </span>
                    <select
                      aria-label="Set brand for all selected products"
                      value=""
                      onChange={(e) => applyBrandToAllSelected(e.target.value)}
                      className="rounded-md border border-outline-variant bg-surface-container-low px-2.5 py-1 font-body text-[11.5px] font-semibold text-on-surface hover:border-primary"
                    >
                      <option value="">Set brand for all ({selectedDrafts.length})...</option>
                      {brands.map((b) => (
                        <option key={b.slug} value={b.slug}>
                          {b.name}
                        </option>
                      ))}
                      <option value="__clear__">Clear brand (Unassigned)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={committing || selectedDrafts.length === 0}
              onClick={handleCommitImport}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-body text-[13.5px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] hover:bg-secondary active:scale-[0.97] disabled:opacity-50"
            >
              {committing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>
                {committing
                  ? "Saving Products & Photos..."
                  : `Import ${selectedDrafts.length} Selected ${
                      selectedDrafts.length === 1 ? "Product" : "Products"
                    }`}
              </span>
            </button>
          </div>

          <div className="divide-y divide-outline-variant/75">
            {visibleDrafts.map((item) => {
              if (!item.ok) {
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-2 bg-error-container/20 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-error-container text-error">
                        <ShieldAlert className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-error-container px-2 py-0.5 font-mono text-[10.5px] font-semibold uppercase text-error">
                            {item.blocked ? "Protected Site" : "Fetch Failed"}
                          </span>
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-full items-center gap-1 truncate font-mono text-[12px] text-on-surface hover:text-primary hover:underline"
                          >
                            <span className="truncate">{item.sourceUrl}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        </div>
                        <p className="mt-1 font-body text-[12.5px] text-error">
                          {item.error}
                        </p>
                      </div>
                    </div>
                    {onSwitchToSmartPaste && (
                      <button
                        type="button"
                        onClick={onSwitchToSmartPaste}
                        className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-primary/35 bg-surface px-3 py-1.5 font-body text-[12px] font-semibold text-primary hover:bg-primary hover:text-white sm:self-center"
                      >
                        <span>Use Smart Paste</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              }

              const isExpanded = expandedId === item.id;
              const currentDept = inferItemDepartment(
                item.categorySlug,
                item.condition
              );
              const targetPath = item.brandSlug
                ? `/${currentDept}/${item.brandSlug}`
                : `/${currentDept}`;
              return (
                <div
                  key={item.id}
                  className={`p-4 transition-colors sm:p-5 ${
                    item.selected ? "bg-surface" : "bg-surface-container-low/50 opacity-75"
                  }`}
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                    {/* Left: Checkbox + Image Thumbnail */}
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onChange={(e) =>
                          updateDraft(item.id, { selected: e.target.checked })
                        }
                        aria-label={`Select ${item.name}`}
                        className="mt-1 h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary"
                      />
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low">
                        {item.imageUrls[0] ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={item.imageUrls[0]}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-on-surface-variant">
                            <Package className="h-6 w-6" />
                          </div>
                        )}
                        <span className="absolute bottom-1 right-1 inline-flex items-center gap-0.5 rounded bg-charcoal/85 px-1.5 py-0.5 font-mono text-[10px] text-white">
                          <ImageIcon className="h-2.5 w-2.5 text-accent" />
                          {item.imageUrls.length}
                        </span>
                      </div>
                    </div>

                    {/* Right: Inline Editable Fields */}
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-primary-container/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
                            Goes to: {targetPath}
                          </span>
                          {item.existingProduct ? (
                            <span
                              title={`Matches existing product "${item.existingProduct.name}"`}
                              className="rounded bg-amber-100 px-2 py-0.5 font-mono text-[10.5px] font-semibold uppercase text-amber-900"
                            >
                              Updates Existing SKU
                            </span>
                          ) : (
                            <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[10.5px] font-semibold uppercase text-emerald-800">
                              New Product
                            </span>
                          )}
                          {(item.compatibleModelSlugs?.length ?? 0) > 0 && (
                            <span className="rounded bg-sky-50 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-sky-900">
                              {item.compatibleModelSlugs!.length} model
                              {item.compatibleModelSlugs!.length === 1 ? "" : "s"} linked
                            </span>
                          )}
                          {item.usedYear && (
                            <span className="rounded bg-surface-container px-2 py-0.5 font-mono text-[10.5px] text-on-surface">
                              {item.usedYear}
                              {item.usedHours != null ? ` · ${item.usedHours} hrs` : ""}
                            </span>
                          )}
                          <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[10.5px] font-semibold uppercase text-emerald-800">
                            {item.extractionMethod ?? "extracted"}
                          </span>
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[11.5px] text-on-surface-variant hover:text-primary hover:underline"
                          >
                            <span>{item.sourceHost}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                          {item.brandNameDetected && !item.brandSlug && (
                            <span className="rounded bg-amber-100 px-2 py-0.5 font-body text-[11px] text-amber-900">
                              Detected brand: {item.brandNameDetected}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : item.id)
                          }
                          className="inline-flex items-center gap-1 font-body text-[12px] font-semibold text-primary hover:underline"
                        >
                          <span>
                            {isExpanded
                              ? "Hide Description & Photos"
                              : "Edit Description & Photos"}
                          </span>
                          <ChevronDown
                            className={`h-3.5 w-3.5 transition-transform ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                        <label className="flex flex-col gap-1 sm:col-span-6">
                          <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                            Product Title
                          </span>
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) =>
                              updateDraft(item.id, { name: e.target.value })
                            }
                            className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 font-body text-[13px] font-semibold text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
                          />
                        </label>

                        <label className="flex flex-col gap-1 sm:col-span-3">
                          <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                            SKU / MPN
                          </span>
                          <input
                            type="text"
                            value={item.sku}
                            onChange={(e) =>
                              updateDraft(item.id, {
                                sku: e.target.value.toUpperCase(),
                                mpn: e.target.value.toUpperCase(),
                              })
                            }
                            className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 font-mono text-[12.5px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
                          />
                        </label>

                        <label className="flex flex-col gap-1 sm:col-span-3">
                          <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                            Price ($)
                          </span>
                          <input
                            type="number"
                            step="0.01"
                            min={0}
                            value={item.priceDollars}
                            onChange={(e) =>
                              updateDraft(item.id, {
                                priceDollars: Number(e.target.value) || 0,
                              })
                            }
                            className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 font-mono text-[13px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6">
                        <label className="flex flex-col gap-1">
                          <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                            Storefront Page
                          </span>
                          <select
                            value={currentDept}
                            onChange={(e) =>
                              applyDepartmentToItem(
                                item.id,
                                e.target.value as DepartmentKey
                              )
                            }
                            className="rounded-lg border border-primary/40 bg-primary-container/25 px-2.5 py-1.5 font-body text-[12.5px] font-semibold text-primary"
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
                            value={item.brandSlug}
                            onChange={(e) => {
                              const nextBrand = e.target.value;
                              const nextModels = nextBrand
                                ? detectCompatibleModelSlugs({
                                    brandSlug: nextBrand,
                                    name: item.name,
                                    mpn: item.mpn,
                                    sku: item.sku,
                                    description: item.description,
                                    specifications: item.specifications,
                                  })
                                : [];
                              updateDraft(item.id, {
                                brandSlug: nextBrand,
                                compatibleModelSlugs: nextModels,
                              });
                            }}
                            className="rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1.5 font-body text-[12.5px] text-on-surface"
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
                            value={item.categorySlug}
                            onChange={(e) =>
                              updateDraft(item.id, {
                                categorySlug: e.target.value,
                              })
                            }
                            className="rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1.5 font-body text-[12.5px] text-on-surface"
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
                            Condition
                          </span>
                          <select
                            value={item.condition}
                            onChange={(e) =>
                              updateDraft(item.id, {
                                condition: e.target.value as ProductCondition,
                              })
                            }
                            className="rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1.5 font-body text-[12.5px] text-on-surface"
                          >
                            <option value="new">New</option>
                            <option value="used">Used</option>
                            <option value="refurbished">Refurbished</option>
                          </select>
                        </label>

                        <label className="flex flex-col gap-1">
                          <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                            Shipping
                          </span>
                          <select
                            value={item.shippingClass}
                            onChange={(e) =>
                              updateDraft(item.id, {
                                shippingClass: e.target.value as ShippingClass,
                              })
                            }
                            className="rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1.5 font-body text-[12.5px] text-on-surface"
                          >
                            <option value="parcel">Parcel</option>
                            <option value="freight_ltl">LTL Freight</option>
                            <option value="local_pickup_only">
                              Local Pickup
                            </option>
                          </select>
                        </label>

                        <label className="flex flex-col gap-1">
                          <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                            Stock Qty
                          </span>
                          <input
                            type="number"
                            min={0}
                            value={item.quantityOnHand}
                            onChange={(e) =>
                              updateDraft(item.id, {
                                quantityOnHand: Number(e.target.value) || 0,
                              })
                            }
                            className="rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1.5 font-mono text-[12.5px] text-on-surface"
                          />
                        </label>
                      </div>

                      {/* Inline Interactive Equipment Model Compatibility Picker */}
                      <ModelCompatibilityPicker
                        compact
                        brandSlug={item.brandSlug}
                        brands={brands}
                        selectedSlugs={item.compatibleModelSlugs ?? []}
                        onChange={(nextSlugs) =>
                          updateDraft(item.id, {
                            compatibleModelSlugs: nextSlugs,
                          })
                        }
                        onApplyInferredBrand={(inferredBrand, matchedSlugs) =>
                          updateDraft(item.id, {
                            brandSlug: inferredBrand,
                            compatibleModelSlugs: matchedSlugs,
                          })
                        }
                        autoDetectContext={{
                          name: item.name,
                          mpn: item.mpn,
                          sku: item.sku,
                          description: item.description,
                          specifications: item.specifications,
                        }}
                      />

                      {isExpanded && (
                        <div className="space-y-3 rounded-lg border border-outline-variant/80 bg-surface-container-low/70 p-3.5">
                          <label className="flex flex-col gap-1">
                            <span className="font-body text-[11.5px] font-semibold uppercase text-on-surface-variant">
                              Captured Description
                            </span>
                            <textarea
                              rows={4}
                              value={item.description}
                              onChange={(e) =>
                                updateDraft(item.id, {
                                  description: e.target.value,
                                  shortDescription: e.target.value.slice(0, 260),
                                })
                              }
                              className="w-full rounded-lg border border-outline-variant bg-surface p-2.5 font-body text-[12.5px] text-on-surface focus:border-primary focus:outline-none"
                            />
                          </label>

                          {item.imageUrls.length > 0 && (
                            <div>
                              <span className="font-body text-[11.5px] font-semibold uppercase text-on-surface-variant">
                                Captured Photos (up to 4 saved on import)
                              </span>
                              <div className="mt-2 flex flex-wrap gap-2">
                                {item.imageUrls.slice(0, 6).map((imgUrl, idx) => (
                                  <div
                                    key={`${imgUrl}-${idx}`}
                                    className="group relative h-16 w-16 overflow-hidden rounded-md border border-outline-variant bg-surface"
                                  >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={imgUrl}
                                      alt=""
                                      className="h-full w-full object-cover"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateDraft(item.id, {
                                          imageUrls: item.imageUrls.filter(
                                            (_, i) => i !== idx
                                          ),
                                        })
                                      }
                                      aria-label="Remove photo"
                                      className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-charcoal/85 text-white opacity-90 hover:bg-error"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {Object.keys(item.specifications).length > 0 && (
                            <div>
                              <span className="font-body text-[11.5px] font-semibold uppercase text-on-surface-variant">
                                Extracted Specifications (
                                {Object.keys(item.specifications).length})
                              </span>
                              <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                {Object.entries(item.specifications).map(
                                  ([k, v]) => (
                                    <div
                                      key={k}
                                      className="flex items-center justify-between gap-2 rounded border border-outline-variant/70 bg-surface px-2.5 py-1 text-[12px]"
                                    >
                                      <span className="font-semibold text-on-surface-variant">
                                        {k}
                                      </span>
                                      <span className="truncate font-mono text-on-surface">
                                        {v}
                                      </span>
                                    </div>
                                  )
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
