"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CheckCircle2,
  QrCode,
  ShieldCheck,
  Truck,
  Wrench,
} from "lucide-react";
import {
  DEV_EQUIPMENT_MODELS,
  DEV_PRODUCTS,
  getEffectivePriceCents,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import { formatMoney } from "@/lib/utils";
import { ProductImage } from "@/components/ui";

export function HomePartsFinder({
  products = DEV_PRODUCTS,
}: {
  products?: StorefrontProduct[];
} = {}) {
  const router = useRouter();
  const [brandSlug, setBrandSlug] = React.useState("cub-cadet");
  const [equipmentType, setEquipmentType] = React.useState("Zero-Turn Mower");
  const [modelSlug, setModelSlug] = React.useState("cub-cadet-zt1-54");
  const [directQuery, setDirectQuery] = React.useState("");

  const brands = Array.from(
    new Map(
      DEV_EQUIPMENT_MODELS.map((m) => [m.brandSlug, m.brandName])
    ).entries()
  );

  const filteredModels = DEV_EQUIPMENT_MODELS.filter(
    (m) => m.brandSlug === brandSlug
  );

  const selectedModel =
    DEV_EQUIPMENT_MODELS.find((m) => m.slug === modelSlug) ??
    filteredModels[0] ??
    DEV_EQUIPMENT_MODELS[0]!;

  // Live top matching OEM parts for instant preview inside the workbench
  const previewParts = React.useMemo(() => {
    const livePool = products.length > 0 ? products : DEV_PRODUCTS;
    const exact = livePool.filter((p) =>
      p.compatibleModelSlugs.includes(selectedModel.slug)
    );
    const sameBrandParts = livePool.filter(
      (p) => p.categoryHint !== "mower" && p.brandSlug === selectedModel.brandSlug
    );
    const pool =
      exact.length > 0
        ? exact
        : sameBrandParts.length > 0
          ? sameBrandParts
          : livePool.filter((p) => p.categoryHint !== "mower");
    return pool.slice(0, 3);
  }, [products, selectedModel.slug, selectedModel.brandSlug]);

  function handleBrandChange(nextBrand: string) {
    setBrandSlug(nextBrand);
    const firstModel = DEV_EQUIPMENT_MODELS.find(
      (m) => m.brandSlug === nextBrand
    );
    if (firstModel) {
      setEquipmentType(firstModel.equipmentType);
      setModelSlug(firstModel.slug);
    }
  }

  function selectPreset(slug: string) {
    const found = DEV_EQUIPMENT_MODELS.find((m) => m.slug === slug);
    if (!found) return;
    setBrandSlug(found.brandSlug);
    setEquipmentType(found.equipmentType);
    setModelSlug(found.slug);
  }

  function handleBrowse() {
    const params = new URLSearchParams();
    params.set("category", "mower-engine-parts");
    if (selectedModel.brandSlug) {
      params.set("brand", selectedModel.brandSlug);
    }
    if (directQuery.trim()) {
      params.set("q", directQuery.trim());
    }
    router.push(`/shop?${params.toString()}`);
  }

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
                Match exact OEM blades, Kevlar deck belts, cast spindles,
                hydrostatic filters, and replacement crate engines directly to
                your machine&apos;s model plate.
              </p>
            </div>

            {/* Technical Trust Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-gutter-sm pt-gutter-sm border-t border-surface/15">
              <div className="flex items-center gap-gutter-sm text-body-sm text-on-charcoal">
                <BadgeCheck
                  className="w-4 h-4 text-accent shrink-0"
                  aria-hidden="true"
                />
                <span>Model-plate verified exact fitment across 26+ brands</span>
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
                Quick-Select Popular Models
              </span>
              <div className="flex flex-wrap items-center gap-gutter-xs">
                {[
                  { slug: "cub-cadet-zt1-54", label: "Cub Cadet ZT1-54" },
                  { slug: "john-deere-z335e", label: "John Deere Z335E" },
                  { slug: "husqvarna-mz61", label: "Husqvarna MZ61" },
                  { slug: "exmark-lazer-z-e-60", label: "Exmark Lazer Z 60\"" },
                ].map((preset) => {
                  const isSelected = selectedModel.slug === preset.slug;
                  return (
                    <button
                      key={preset.slug}
                      type="button"
                      onClick={() => selectPreset(preset.slug)}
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
                <Wrench className="w-4 h-4 text-accent" aria-hidden="true" />
                <span className="font-label text-label-md text-surface uppercase tracking-wide">
                  OEM Fitment Workbench
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-sm bg-primary/80 border border-secondary font-mono text-mono-sm text-accent">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                <span>
                  {selectedModel.brandName} · {selectedModel.modelNumber}
                </span>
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
                    {brands.map(([slug, name]) => (
                      <option key={slug} value={slug}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5 min-w-0">
                  <span className="flex items-center gap-1.5 font-label text-label-sm text-on-surface uppercase">
                    <span className="font-mono text-primary">02</span>
                    <span>Equipment Type</span>
                  </span>
                  <select
                    value={equipmentType}
                    onChange={(e) => setEquipmentType(e.target.value)}
                    className="w-full pl-3 pr-9 py-2.5 bg-surface-container-low text-on-surface font-body text-body-md border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary truncate"
                  >
                    <option value="Zero-Turn Mower">Zero-Turn Mower</option>
                    <option value="Riding Lawn Tractor">
                      Riding Lawn Tractor
                    </option>
                    <option value="Walk-Behind Mower">Walk-Behind Mower</option>
                    <option value="Small Engine">Small Engine</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1.5 min-w-0">
                  <span className="flex items-center gap-1.5 font-label text-label-sm text-on-surface uppercase">
                    <span className="font-mono text-primary">03</span>
                    <span>Model Number</span>
                  </span>
                  <select
                    value={selectedModel.slug}
                    onChange={(e) => setModelSlug(e.target.value)}
                    className="w-full pl-3 pr-9 py-2.5 bg-surface-container-low text-on-surface font-mono text-mono-sm border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary truncate"
                  >
                    {(filteredModels.length > 0
                      ? filteredModels
                      : DEV_EQUIPMENT_MODELS
                    ).map((m) => (
                      <option key={m.slug} value={m.slug}>
                        {m.modelNumber} ({m.deckSpec.split(" ")[0]})
                      </option>
                    ))}
                  </select>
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
                      placeholder="e.g. 918-04822B, KT735, 954-04329A..."
                      className="w-full pl-9 pr-3 py-2.5 bg-surface-container-low text-on-surface font-mono text-mono-sm placeholder:text-on-surface-variant border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </label>

                <button
                  type="button"
                  onClick={handleBrowse}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 bg-primary text-on-primary font-label text-label-lg rounded hover:bg-secondary active:scale-[0.98] transition-all duration-state-change ease-state-change shrink-0"
                >
                  <span>Browse All Matches</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Verified Active Machine Spec Bar */}
              <div className="px-gutter-md py-2.5 bg-surface-container border border-outline-variant rounded flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm font-body text-body-sm text-on-primary-container">
                  <CheckCircle2
                    className="w-4 h-4 text-primary shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-title text-on-surface">
                      {selectedModel.brandName} {selectedModel.modelName}
                    </strong>{" "}
                    <span className="text-on-surface-variant">
                      · {selectedModel.engineSpec} · {selectedModel.transaxleSpec}
                    </span>
                  </span>
                </div>
                <span className="font-mono text-mono-sm text-primary uppercase">
                  Exact Fit
                </span>
              </div>

              {/* Live Top-3 OEM Matching Parts with Real Product Thumbnails */}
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
                        {formatMoney(getEffectivePriceCents(part))} · In Stock
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
