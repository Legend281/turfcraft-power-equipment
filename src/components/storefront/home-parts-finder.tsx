"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CheckCircle2,
  Cog,
  QrCode,
  ShieldCheck,
  Truck,
  Wrench,
} from "lucide-react";
import {
  DEV_BRANDS,
  DEV_PRODUCTS,
  getEffectivePriceCents,
  type StorefrontBrand,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import {
  getStaticModelsForBrand,
  type BrandModelEquipmentType,
  type StorefrontBrandModel,
} from "@/lib/data/brand-models-catalog";
import {
  getEngineDisplayName,
  getEngineFamiliesLabel,
} from "@/lib/data/engine-brands";
import { filterProductsForBrandModel } from "@/lib/data/model-matching";
import { formatMoney } from "@/lib/utils";
import { ProductImage } from "@/components/ui";

const QUICK_PRESETS: Array<{
  brandSlug: string;
  modelSlug?: string;
  label: string;
}> = [
  { brandSlug: "john-deere", modelSlug: "john-deere-z930m", label: "John Deere Z930M" },
  { brandSlug: "cub-cadet", modelSlug: "cub-cadet-xt1-lt46", label: "Cub Cadet XT1 LT46" },
  { brandSlug: "husqvarna", modelSlug: "husqvarna-mz61", label: "Husqvarna MZ61" },
  {
    brandSlug: "exmark",
    modelSlug: "exmark-lazer-z-x-series",
    label: "Exmark Lazer Z X",
  },
  { brandSlug: "kawasaki-engines", label: "Kawasaki Engines" },
];

interface HomePartsFinderProps {
  products?: StorefrontProduct[];
  brands?: StorefrontBrand[];
  engineBrands?: StorefrontBrand[];
}

export function HomePartsFinder({
  products = DEV_PRODUCTS,
  brands = DEV_BRANDS,
  engineBrands,
}: HomePartsFinderProps = {}) {
  const router = useRouter();

  const mowerBrandList = React.useMemo(() => {
    const source = brands.length > 0 ? brands : DEV_BRANDS;
    return source
      .filter((b) => b.brandKind !== "engine")
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [brands]);

  const engineBrandList = React.useMemo(() => {
    const source =
      engineBrands && engineBrands.length > 0
        ? engineBrands
        : (brands.length > 0 ? brands : DEV_BRANDS).filter(
            (b) => b.brandKind === "engine"
          );
    return [...source].sort((a, b) =>
      getEngineDisplayName(a).localeCompare(getEngineDisplayName(b))
    );
  }, [brands, engineBrands]);

  const [brandSlug, setBrandSlug] = React.useState("john-deere");
  const [equipmentType, setEquipmentType] = React.useState<string>("all");
  const [modelSlug, setModelSlug] = React.useState("john-deere-z930m");
  const [directQuery, setDirectQuery] = React.useState("");

  const selectedEngineBrand = React.useMemo(
    () => engineBrandList.find((b) => b.slug === brandSlug) ?? null,
    [engineBrandList, brandSlug]
  );

  const selectedMowerBrand = React.useMemo(
    () =>
      mowerBrandList.find((b) => b.slug === brandSlug) ??
      mowerBrandList[0] ??
      null,
    [mowerBrandList, brandSlug]
  );

  const isEngineSelection = Boolean(selectedEngineBrand);

  // Full client-verified model catalog for the selected mower brand
  const brandModels = React.useMemo<StorefrontBrandModel[]>(() => {
    if (isEngineSelection || !selectedMowerBrand) return [];
    return getStaticModelsForBrand(selectedMowerBrand.slug);
  }, [isEngineSelection, selectedMowerBrand]);

  // Real equipment types present on this brand (with model counts)
  const availableTypes = React.useMemo(() => {
    const counts = new Map<BrandModelEquipmentType, number>();
    for (const m of brandModels) {
      counts.set(m.equipmentType, (counts.get(m.equipmentType) ?? 0) + 1);
    }
    return Array.from(counts.entries());
  }, [brandModels]);

  // Models actively filtered by Dropdown 02 (Equipment Type)
  const filteredModels = React.useMemo(() => {
    if (equipmentType === "all") return brandModels;
    return brandModels.filter((m) => m.equipmentType === equipmentType);
  }, [brandModels, equipmentType]);

  // Group filtered models by Series for clean optgroups in Dropdown 03
  const modelsBySeries = React.useMemo(() => {
    const groups = new Map<string, StorefrontBrandModel[]>();
    for (const m of filteredModels) {
      const list = groups.get(m.seriesName) ?? [];
      list.push(m);
      groups.set(m.seriesName, list);
    }
    return Array.from(groups.entries());
  }, [filteredModels]);

  const selectedModel = React.useMemo(() => {
    if (isEngineSelection) return null;
    return (
      filteredModels.find((m) => m.slug === modelSlug) ??
      filteredModels[0] ??
      null
    );
  }, [isEngineSelection, filteredModels, modelSlug]);

  // Live top-3 matching products for instant preview inside the workbench
  const { previewParts, isExactMatch } = React.useMemo(() => {
    const livePool = products.length > 0 ? products : DEV_PRODUCTS;

    if (isEngineSelection && selectedEngineBrand) {
      const displayLower = getEngineDisplayName(selectedEngineBrand).toLowerCase();
      const engineMatches = livePool.filter(
        (p) =>
          p.brandSlug === selectedEngineBrand.slug ||
          p.brandName.toLowerCase().includes(displayLower) ||
          p.name.toLowerCase().includes(displayLower)
      );
      if (engineMatches.length > 0) {
        return { previewParts: engineMatches.slice(0, 3), isExactMatch: true };
      }
      const fallback = livePool.filter(
        (p) => p.categoryHint === "engine" || p.categoryHint === "part"
      );
      return { previewParts: fallback.slice(0, 3), isExactMatch: false };
    }

    if (selectedModel) {
      const partsOnly = livePool.filter((p) => p.categoryHint !== "mower");
      const exact = filterProductsForBrandModel(partsOnly, selectedModel);
      if (exact.length > 0) {
        return { previewParts: exact.slice(0, 3), isExactMatch: true };
      }
      const exactAny = filterProductsForBrandModel(livePool, selectedModel);
      if (exactAny.length > 0) {
        return { previewParts: exactAny.slice(0, 3), isExactMatch: true };
      }
      const sameBrand = livePool.filter(
        (p) => p.brandSlug === selectedModel.brandSlug
      );
      if (sameBrand.length > 0) {
        return { previewParts: sameBrand.slice(0, 3), isExactMatch: false };
      }
    }

    return {
      previewParts: livePool
        .filter((p) => p.categoryHint !== "mower")
        .slice(0, 3),
      isExactMatch: false,
    };
  }, [products, isEngineSelection, selectedEngineBrand, selectedModel]);

  function handleBrandChange(nextSlug: string) {
    setBrandSlug(nextSlug);
    setEquipmentType("all");
    const isEngine = engineBrandList.some((b) => b.slug === nextSlug);
    if (isEngine) {
      setModelSlug("");
    } else {
      const nextModels = getStaticModelsForBrand(nextSlug);
      setModelSlug(nextModels[0]?.slug ?? "");
    }
  }

  function handleEquipmentTypeChange(nextType: string) {
    setEquipmentType(nextType);
    const nextFiltered =
      nextType === "all"
        ? brandModels
        : brandModels.filter((m) => m.equipmentType === nextType);
    if (nextFiltered.length > 0 && !nextFiltered.some((m) => m.slug === modelSlug)) {
      setModelSlug(nextFiltered[0]!.slug);
    }
  }

  function selectPreset(preset: (typeof QUICK_PRESETS)[number]) {
    setDirectQuery("");
    setBrandSlug(preset.brandSlug);
    setEquipmentType("all");
    if (preset.modelSlug) {
      setModelSlug(preset.modelSlug);
    } else {
      setModelSlug("");
    }
  }

  function handleBrowse() {
    const trimmed = directQuery.trim();
    if (trimmed) {
      router.push(`/shop?q=${encodeURIComponent(trimmed)}`);
      return;
    }
    if (isEngineSelection && selectedEngineBrand) {
      router.push(`/engines/${selectedEngineBrand.slug}`);
      return;
    }
    if (selectedMowerBrand && selectedModel) {
      router.push(`/new-parts/${selectedMowerBrand.slug}/${selectedModel.slug}`);
      return;
    }
    if (selectedMowerBrand) {
      router.push(`/new-parts/${selectedMowerBrand.slug}`);
      return;
    }
    router.push("/shop");
  }

  const activeBadgeText =
    isEngineSelection && selectedEngineBrand
      ? `${getEngineDisplayName(selectedEngineBrand)} · Engine Catalog`
      : selectedMowerBrand && selectedModel
        ? `${selectedMowerBrand.name} · ${selectedModel.modelNumber}`
        : selectedMowerBrand?.name ?? "Select Equipment";

  return (
    <section
      id="parts-finder"
      className="relative overflow-hidden py-section-sm lg:py-section-lg bg-charcoal text-on-primary border-y border-secondary"
    >
      {/* Unique Atmospheric Parts Warehouse Background (scrubbed parallax via GSAP) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/banners/parts-finder-bg.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        data-gsap="parallax-bg"
        className="absolute inset-0 w-full h-full object-cover object-left will-change-transform"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#0B1E14]/92 via-[#122D1F]/84 to-[#0D2117]/88"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_20%_25%,rgba(165,199,106,0.12),transparent_50%)]"
      />

      <div className="relative z-10 max-w-[1360px] mx-auto px-gutter-md lg:px-page-margin">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          {/* Left Narrative & Credibility Column */}
          <div
            data-gsap="slide-left"
            className="lg:col-span-5 flex flex-col gap-gutter-lg"
          >
            <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-sm py-1 bg-primary/90 border border-secondary rounded-sm">
              <span className="w-2 h-2 rounded-full bg-accent" />
              <span className="font-label text-label-sm text-accent uppercase tracking-wider">
                OEM Compatibility Engine
              </span>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <h2 className="font-display text-display-md-mobile md:text-display-md text-surface text-balance">
                Find Parts for Your Mower in Seconds.
              </h2>
              <p className="font-body text-body-lg text-on-charcoal/90 text-pretty">
                Select any of our 31 mower brands &amp; 1,835+ models—or jump
                straight into 14 engine brands—to match blades, Kevlar belts,
                cast spindles, and crate replacement engines.
              </p>
            </div>

            {/* Technical Trust Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-gutter-sm pt-gutter-sm border-t border-surface/15">
              <div className="flex items-center gap-gutter-sm text-body-sm text-on-charcoal">
                <BadgeCheck
                  className="w-4 h-4 text-accent shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {mowerBrandList.length} mower brands ·{" "}
                  {engineBrandList.length} engine brands · 1,835+ models
                </span>
              </div>
              <div className="flex items-center gap-gutter-sm text-body-sm text-on-charcoal">
                <ShieldCheck
                  className="w-4 h-4 text-accent shrink-0"
                  aria-hidden="true"
                />
                <span>Supports superseded &amp; cross-referenced OEM MPNs</span>
              </div>
              <div className="flex items-center gap-gutter-sm text-body-sm text-on-charcoal">
                <Truck
                  className="w-4 h-4 text-accent shrink-0"
                  aria-hidden="true"
                />
                <span>Same-day dispatch on in-stock parts before 3 PM EST</span>
              </div>
            </div>

            {/* Popular Quick-Select Presets */}
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-accent uppercase">
                Quick-Select Popular Models &amp; Engines
              </span>
              <div className="flex flex-wrap items-center gap-gutter-xs">
                {QUICK_PRESETS.map((preset) => {
                  const isSelected = preset.modelSlug
                    ? selectedModel?.slug === preset.modelSlug
                    : brandSlug === preset.brandSlug;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => selectPreset(preset)}
                      className={`px-gutter-sm py-1.5 rounded-sm font-mono text-mono-sm border transition-all duration-state-change ease-state-change ${
                        isSelected
                          ? "bg-accent text-on-accent border-accent font-semibold"
                          : "bg-charcoal/60 text-surface border-surface/20 hover:border-accent hover:text-accent"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Precision Workbench Card */}
          <div
            data-gsap="workbench-card"
            className="lg:col-span-7 bg-surface text-on-surface rounded-md border border-outline-variant/80 shadow-[0_24px_60px_rgba(0,0,0,0.42)] overflow-hidden"
          >
            {/* Dark Industrial Workbench Header Strip */}
            <div className="bg-charcoal text-on-charcoal px-gutter-lg py-3 border-b border-secondary flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                {isEngineSelection ? (
                  <Cog className="w-4 h-4 text-accent" aria-hidden="true" />
                ) : (
                  <Wrench className="w-4 h-4 text-accent" aria-hidden="true" />
                )}
                <span className="font-label text-label-md text-surface uppercase tracking-wide">
                  OEM Fitment Workbench
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-sm bg-primary/80 border border-secondary font-mono text-mono-sm text-accent max-w-full">
                <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" />
                <span className="truncate">{activeBadgeText}</span>
              </span>
            </div>

            {/* Workbench Controls */}
            <div className="p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-md">
              {/* 3 Cascading Selectors (with proper pr-9 chevron clearance) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                <label className="flex flex-col gap-1.5 min-w-0">
                  <span className="flex items-center gap-1.5 font-label text-label-sm text-on-surface uppercase">
                    <span className="font-mono text-primary">01</span>
                    <span>Manufacturer</span>
                  </span>
                  <select
                    value={brandSlug}
                    onChange={(e) => handleBrandChange(e.target.value)}
                    className="w-full pl-3 pr-9 py-2.5 bg-surface-container-low text-on-surface font-body text-body-md border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary truncate"
                  >
                    <optgroup
                      label={`Mower Brands (${mowerBrandList.length})`}
                    >
                      {mowerBrandList.map((b) => (
                        <option key={b.slug} value={b.slug}>
                          {b.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup
                      label={`Engine Brands (${engineBrandList.length})`}
                    >
                      {engineBrandList.map((b) => (
                        <option key={b.slug} value={b.slug}>
                          {getEngineDisplayName(b)} (Engine)
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </label>

                <label className="flex flex-col gap-1.5 min-w-0">
                  <span className="flex items-center gap-1.5 font-label text-label-sm text-on-surface uppercase">
                    <span className="font-mono text-primary">02</span>
                    <span>Equipment Type</span>
                  </span>
                  {isEngineSelection ? (
                    <select
                      value="Small Engine"
                      disabled
                      className="w-full pl-3 pr-9 py-2.5 bg-surface-container text-on-surface-variant font-body text-body-md border border-outline-variant rounded cursor-not-allowed truncate"
                    >
                      <option value="Small Engine">Small Engine</option>
                    </select>
                  ) : (
                    <select
                      value={equipmentType}
                      onChange={(e) => handleEquipmentTypeChange(e.target.value)}
                      className="w-full pl-3 pr-9 py-2.5 bg-surface-container-low text-on-surface font-body text-body-md border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary truncate"
                    >
                      <option value="all">
                        All Types ({brandModels.length})
                      </option>
                      {availableTypes.map(([typeLabel, count]) => (
                        <option key={typeLabel} value={typeLabel}>
                          {typeLabel} ({count})
                        </option>
                      ))}
                    </select>
                  )}
                </label>

                <label className="flex flex-col gap-1.5 min-w-0">
                  <span className="flex items-center gap-1.5 font-label text-label-sm text-on-surface uppercase">
                    <span className="font-mono text-primary">03</span>
                    <span>Model Number</span>
                  </span>
                  {isEngineSelection && selectedEngineBrand ? (
                    <select
                      value=""
                      disabled
                      className="w-full pl-3 pr-9 py-2.5 bg-surface-container text-on-surface-variant font-mono text-mono-sm border border-outline-variant rounded cursor-not-allowed truncate"
                    >
                      <option value="">All Engine Products (Direct)</option>
                    </select>
                  ) : (
                    <select
                      value={selectedModel?.slug ?? ""}
                      onChange={(e) => setModelSlug(e.target.value)}
                      disabled={filteredModels.length === 0}
                      className="w-full pl-3 pr-9 py-2.5 bg-surface-container-low text-on-surface font-mono text-mono-sm border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary truncate"
                    >
                      {modelsBySeries.map(([series, seriesModels]) => (
                        <optgroup key={series} label={series}>
                          {seriesModels.map((m) => (
                            <option key={m.slug} value={m.slug}>
                              {m.modelNumber}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  )}
                </label>
              </div>

              {/* Direct MPN / Model Search Row */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
                <label className="flex-1 flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    Or Enter OEM / Superseded Part Number Directly
                  </span>
                  <div className="relative flex items-center">
                    <QrCode
                      className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={directQuery}
                      onChange={(e) => setDirectQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleBrowse();
                      }}
                      placeholder="e.g. 918-04822B, KT735, Z930M, FX730V..."
                      className="w-full pl-9 pr-3 py-2.5 bg-surface-container-low text-on-surface font-mono text-mono-sm placeholder:text-on-surface-variant border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </label>

                <button
                  type="button"
                  onClick={handleBrowse}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 bg-primary text-on-primary font-label text-label-lg rounded hover:bg-secondary active:scale-[0.98] transition-all duration-state-change ease-state-change shrink-0"
                >
                  <span>
                    {directQuery.trim()
                      ? "Search Catalog"
                      : isEngineSelection
                        ? "Browse Engine Catalog"
                        : "Browse Model Parts"}
                  </span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Verified Active Machine / Engine Spec Bar + Department Shortcuts */}
              <div className="px-gutter-md py-2.5 bg-surface-container border border-outline-variant rounded flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm font-body text-body-sm text-on-primary-container min-w-0">
                    <CheckCircle2
                      className="w-4 h-4 text-primary shrink-0"
                      aria-hidden="true"
                    />
                    {isEngineSelection && selectedEngineBrand ? (
                      <span className="truncate">
                        <strong className="font-title text-on-surface">
                          {getEngineDisplayName(selectedEngineBrand)} Engines
                        </strong>{" "}
                        <span className="text-on-surface-variant">
                          · {getEngineFamiliesLabel(selectedEngineBrand)}
                        </span>
                      </span>
                    ) : selectedMowerBrand && selectedModel ? (
                      <span className="truncate">
                        <strong className="font-title text-on-surface">
                          {selectedMowerBrand.name} {selectedModel.modelNumber}
                        </strong>{" "}
                        <span className="text-on-surface-variant">
                          · {selectedModel.seriesName} ·{" "}
                          {selectedModel.equipmentType}
                        </span>
                      </span>
                    ) : null}
                  </div>
                  <span className="font-mono text-mono-sm text-primary uppercase shrink-0">
                    {isExactMatch ? "Exact Match" : "Catalog Ready"}
                  </span>
                </div>

                {/* Direct Department Jump Links for the Selected Model */}
                {!isEngineSelection && selectedMowerBrand && selectedModel && (
                  <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-outline-variant/60">
                    <span className="font-label text-[11px] uppercase tracking-wider text-on-surface-variant">
                      Jump to:
                    </span>
                    {[
                      {
                        label: "New Parts",
                        href: `/new-parts/${selectedMowerBrand.slug}/${selectedModel.slug}`,
                      },
                      {
                        label: "Used Parts",
                        href: `/used-parts/${selectedMowerBrand.slug}/${selectedModel.slug}`,
                      },
                      {
                        label: "New Mowers",
                        href: `/new-mowers/${selectedMowerBrand.slug}/${selectedModel.slug}`,
                      },
                      {
                        label: "Used Mowers",
                        href: `/used-mowers/${selectedMowerBrand.slug}/${selectedModel.slug}`,
                      },
                    ].map((dept) => (
                      <Link
                        key={dept.label}
                        href={dept.href}
                        className="inline-flex items-center gap-1 rounded-sm bg-surface px-2 py-0.5 font-label text-[11px] text-primary border border-outline-variant hover:border-primary hover:bg-primary hover:text-on-primary transition-colors"
                      >
                        <span>{dept.label}</span>
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Live Top-3 Matching Products with Real Thumbnails */}
              {previewParts.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                  {previewParts.map((part) => (
                    <Link
                      key={part.id}
                      href={`/products/${part.slug}`}
                      className="group p-2.5 bg-surface-container-low border border-outline-variant rounded hover:border-primary hover:bg-surface transition-all duration-state-change flex items-center gap-2.5 min-w-0"
                    >
                      <div className="w-12 h-12 rounded border border-outline-variant overflow-hidden bg-surface shrink-0">
                        <ProductImage
                          src={part.imageUrl}
                          alt={part.name}
                          label={part.brandName}
                          categoryHint={part.categoryHint}
                        />
                      </div>
                      <div className="min-w-0 flex-1 flex flex-col">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-[11px] text-primary truncate">
                            {part.mpn}
                          </span>
                          <ArrowUpRight
                            className="w-3.5 h-3.5 text-on-surface-variant group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0"
                            aria-hidden="true"
                          />
                        </div>
                        <span className="font-title text-title-sm text-on-surface truncate leading-snug">
                          {part.categoryName}
                        </span>
                        <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                          {formatMoney(getEffectivePriceCents(part))} ·{" "}
                          {part.stockQty > 0 ? "In Stock" : "Check Stock"}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
