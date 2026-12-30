"use client";

import { useMemo, useState } from "react";
import { Plus, Search, Sparkles, X } from "lucide-react";
import {
  getStaticModelsBySlugs,
  getStaticModelsForBrand,
} from "@/lib/data/brand-models-catalog";
import {
  detectCompatibleModelSlugs,
  inferBrandFromModelsInText,
} from "@/lib/admin/import-intelligence-shared";

interface ModelCompatibilityPickerProps {
  brandSlug: string;
  brands?: Array<{ name: string; slug: string }>;
  selectedSlugs: string[];
  onChange: (nextSlugs: string[]) => void;
  onApplyInferredBrand?: (brandSlug: string, matchedSlugs: string[]) => void;
  autoDetectContext: {
    name: string;
    mpn?: string;
    sku?: string;
    description?: string;
    specifications?: Record<string, string>;
  };
  compact?: boolean;
}

export function ModelCompatibilityPicker({
  brandSlug,
  brands = [],
  selectedSlugs,
  onChange,
  onApplyInferredBrand,
  autoDetectContext,
  compact = false,
}: ModelCompatibilityPickerProps) {
  const [search, setSearch] = useState("");
  const [openPicker, setOpenPicker] = useState(false);

  const brandModels = useMemo(
    () => (brandSlug ? getStaticModelsForBrand(brandSlug) : []),
    [brandSlug]
  );

  const selectedModels = useMemo(
    () => getStaticModelsBySlugs(selectedSlugs),
    [selectedSlugs]
  );

  const inferredSuggestion = useMemo(() => {
    if (brandSlug || brands.length === 0) return null;
    const text = `${autoDetectContext.name} ${autoDetectContext.mpn ?? ""} ${autoDetectContext.description?.slice(0, 300) ?? ""}`;
    const hit = inferBrandFromModelsInText(text, brands);
    if (!hit) return null;
    const brandObj = brands.find((b) => b.slug === hit.brandSlug);
    return {
      brandSlug: hit.brandSlug,
      brandName: brandObj?.name ?? hit.brandSlug,
      matchedSlugs: hit.matchedModelSlugs,
    };
  }, [brandSlug, brands, autoDetectContext]);

  const filteredModels = useMemo(() => {
    const q = search.trim().toLowerCase();
    const selectedSet = new Set(selectedSlugs);
    const available = brandModels.filter((m) => !selectedSet.has(m.slug));
    if (!q) return available.slice(0, 60);
    return available
      .filter(
        (m) =>
          m.modelNumber.toLowerCase().includes(q) ||
          m.modelName.toLowerCase().includes(q) ||
          m.seriesName.toLowerCase().includes(q) ||
          m.equipmentType.toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [brandModels, selectedSlugs, search]);

  function handleAutoDetect() {
    if (!brandSlug) {
      if (inferredSuggestion && onApplyInferredBrand) {
        onApplyInferredBrand(
          inferredSuggestion.brandSlug,
          inferredSuggestion.matchedSlugs
        );
      }
      return;
    }
    const detected = detectCompatibleModelSlugs({
      brandSlug,
      name: autoDetectContext.name,
      mpn: autoDetectContext.mpn,
      sku: autoDetectContext.sku,
      description: autoDetectContext.description,
      specifications: autoDetectContext.specifications,
    });
    if (detected.length > 0) {
      const merged = Array.from(new Set([...selectedSlugs, ...detected])).slice(
        0,
        30
      );
      onChange(merged);
    }
  }

  function addSlug(slug: string) {
    if (!selectedSlugs.includes(slug)) {
      onChange([...selectedSlugs, slug]);
    }
    setSearch("");
  }

  function removeSlug(slug: string) {
    onChange(selectedSlugs.filter((s) => s !== slug));
  }

  return (
    <div
      className={`rounded-lg border border-outline-variant/85 bg-surface-container-low/65 ${
        compact ? "p-3" : "p-3.5"
      } space-y-2.5`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-body text-[11.5px] font-semibold uppercase text-on-surface-variant">
            Matched Equipment Models ({selectedSlugs.length})
          </span>
          {brandModels.length > 0 ? (
            <span className="rounded bg-surface px-2 py-0.5 font-mono text-[10.5px] text-on-surface-variant border border-outline-variant/70">
              {brandModels.length} models in brand catalog
            </span>
          ) : brandSlug ? (
            <span className="rounded bg-surface px-2 py-0.5 font-mono text-[10.5px] text-on-surface-variant border border-outline-variant/70">
              Direct engine brand (no model step)
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {brandModels.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleAutoDetect}
                className="inline-flex items-center gap-1 rounded-md border border-primary/35 bg-primary-container/40 px-2.5 py-1 font-body text-[11.5px] font-semibold text-primary hover:bg-primary hover:text-white transition-colors"
              >
                <Sparkles className="h-3 w-3" />
                <span>Auto-Detect Models</span>
              </button>
              <button
                type="button"
                onClick={() => setOpenPicker((v) => !v)}
                className="inline-flex items-center gap-1 rounded-md border border-outline-variant bg-surface px-2.5 py-1 font-body text-[11.5px] font-semibold text-on-surface hover:border-primary hover:text-primary transition-colors"
              >
                <Plus className="h-3 w-3" />
                <span>{openPicker ? "Close Picker" : "Add Model"}</span>
              </button>
            </>
          )}
          {selectedSlugs.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="rounded-md px-2 py-1 font-body text-[11px] font-semibold text-on-surface-variant hover:text-error"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Reverse model-to-brand suggestion if Brand is still unassigned */}
      {!brandSlug && inferredSuggestion && onApplyInferredBrand && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/30 bg-primary-container/30 px-3 py-2">
          <span className="font-body text-[12px] text-on-surface">
            Detected brand from model code:{" "}
            <strong className="text-primary">
              {inferredSuggestion.brandName}
            </strong>{" "}
            ({inferredSuggestion.matchedSlugs.length} model
            {inferredSuggestion.matchedSlugs.length === 1 ? "" : "s"})
          </span>
          <button
            type="button"
            onClick={() =>
              onApplyInferredBrand(
                inferredSuggestion.brandSlug,
                inferredSuggestion.matchedSlugs
              )
            }
            className="rounded-md bg-primary px-2.5 py-1 font-body text-[11.5px] font-semibold text-on-primary hover:bg-secondary"
          >
            Apply Brand &amp; Models
          </button>
        </div>
      )}

      {/* Selected Model Pills */}
      {selectedModels.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {selectedModels.map((m) => (
            <span
              key={m.slug}
              className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-surface px-2.5 py-1 font-mono text-[11.5px] text-on-surface shadow-2xs"
            >
              <span className="font-semibold text-primary">{m.modelNumber}</span>
              <span className="font-body text-[10.5px] text-on-surface-variant">
                · {m.seriesName}
              </span>
              <button
                type="button"
                onClick={() => removeSlug(m.slug)}
                aria-label={`Remove model ${m.modelNumber}`}
                className="ml-0.5 rounded-full p-0.5 text-on-surface-variant hover:bg-error-container hover:text-error"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="font-body text-[12px] text-on-surface-variant">
          {brandModels.length > 0
            ? "No specific models linked yet — click Auto-Detect Models or Add Model so this product appears on the exact Brand → Model storefront page."
            : brandSlug
              ? "Engine products link directly to the Engine Brand page (/engines/[brand])."
              : "Select a Brand above to auto-match against all 1,835 equipment models."}
        </p>
      )}

      {/* Instant Searchable Model Picker */}
      {openPicker && brandModels.length > 0 && (
        <div className="space-y-2 rounded-lg border border-outline-variant bg-surface p-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-on-surface-variant" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${brandModels.length} models by code or series (e.g. Z930M, Lazer Z, XT1)...`}
              className="w-full rounded-md border border-outline-variant bg-surface-container-low py-1.5 pl-8 pr-3 font-body text-[12.5px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
            />
          </div>

          <div className="max-h-48 overflow-y-auto divide-y divide-outline-variant/50 rounded-md border border-outline-variant/70">
            {filteredModels.length === 0 ? (
              <p className="p-3 text-center font-body text-[12px] text-on-surface-variant">
                No matching models found for &ldquo;{search}&rdquo;.
              </p>
            ) : (
              filteredModels.map((m) => (
                <button
                  key={m.slug}
                  type="button"
                  onClick={() => addSlug(m.slug)}
                  className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left transition-colors hover:bg-primary-container/35"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[12px] font-semibold text-on-surface">
                      {m.modelNumber}
                    </span>
                    <span className="ml-2 font-body text-[11.5px] text-on-surface-variant">
                      {m.seriesName} · {m.equipmentType}
                    </span>
                  </div>
                  <Plus className="h-3.5 w-3.5 shrink-0 text-primary" />
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
