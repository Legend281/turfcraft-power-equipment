"use client";

import { useState, type FormEvent, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Upload,
  Plus,
  Trash2,
  Star,
  Globe,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { slugify } from "@/lib/utils";
import type {
  ProductCondition,
  ProductStatus,
  ShippingClass,
} from "@/types/database";

export interface ProductEditorInitialData {
  id?: string;
  sku: string;
  mpn: string;
  crossReferenceMpns: string[];
  name: string;
  slug: string;
  brandId: string;
  categoryId: string;
  condition: ProductCondition;
  status: ProductStatus;
  shortDescription: string;
  description: string;
  specifications: Array<{ key: string; value: string }>;
  priceDollars: string;
  salePriceDollars: string;
  costDollars: string;
  shippingClass: ShippingClass;
  weightLbs: string;
  isFeatured: boolean;
  isBestseller: boolean;
  moonpayEligible: boolean;
  usedYear: string;
  usedHours: string;
  usedInspectionNotes: string;
  seoTitle: string;
  seoDescription: string;
  quantityOnHand: number;
  reorderPoint: number;
  warehouseBin: string;
  images: Array<{ url: string; altText: string; isPrimary: boolean }>;
  compatibleModelIds: string[];
}

interface ProductEditorClientProps {
  mode: "create" | "edit";
  initialData: ProductEditorInitialData;
  brands: Array<{ id: string; name: string }>;
  categories: Array<{ id: string; name: string }>;
  equipmentModels: Array<{
    id: string;
    brandName: string;
    modelNumber: string;
    modelName: string;
  }>;
}

export function ProductEditorClient({
  mode,
  initialData,
  brands,
  categories,
  equipmentModels,
}: ProductEditorClientProps) {
  const router = useRouter();
  const [form, setForm] = useState<ProductEditorInitialData>(initialData);
  const [crossRefInput, setCrossRefInput] = useState(
    initialData.crossReferenceMpns.join(", ")
  );
  const [manualImageUrl, setManualImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [slugLocked, setSlugLocked] = useState(mode === "edit");

  const handleNameChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      name: value,
      slug: slugLocked ? prev.slug : slugify(value),
    }));
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", "products");
        fd.append("altText", form.name || file.name);
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: fd,
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error ?? "Upload failed.");
        }
        setForm((prev) => ({
          ...prev,
          images: [
            ...prev.images,
            {
              url: json.url as string,
              altText: prev.name || file.name,
              isPrimary: prev.images.length === 0,
            },
          ],
        }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const addManualImage = () => {
    const url = manualImageUrl.trim();
    if (!url) return;
    setForm((prev) => ({
      ...prev,
      images: [
        ...prev.images,
        {
          url,
          altText: prev.name || "Product image",
          isPrimary: prev.images.length === 0,
        },
      ],
    }));
    setManualImageUrl("");
  };

  const setPrimaryImage = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((img, i) => ({
        ...img,
        isPrimary: i === idx,
      })),
    }));
  };

  const removeImage = (idx: number) => {
    setForm((prev) => {
      const next = prev.images.filter((_, i) => i !== idx);
      const first = next[0];
      if (first && !next.some((img) => img.isPrimary)) {
        next[0] = { ...first, isPrimary: true };
      }
      return { ...prev, images: next };
    });
  };

  const toggleModel = (modelId: string) => {
    setForm((prev) => ({
      ...prev,
      compatibleModelIds: prev.compatibleModelIds.includes(modelId)
        ? prev.compatibleModelIds.filter((id) => id !== modelId)
        : [...prev.compatibleModelIds, modelId],
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedNotice(null);

    const priceNum = Number(form.priceDollars);
    const saleNum = form.salePriceDollars.trim()
      ? Number(form.salePriceDollars)
      : null;
    const costNum = form.costDollars.trim() ? Number(form.costDollars) : null;

    if (Number.isNaN(priceNum) || priceNum < 0) {
      setError("Enter a valid regular price.");
      setSaving(false);
      return;
    }

    const specsRecord: Record<string, string> = {};
    for (const pair of form.specifications) {
      if (pair.key.trim() && pair.value.trim()) {
        specsRecord[pair.key.trim()] = pair.value.trim();
      }
    }

    const payload = {
      sku: form.sku.trim(),
      mpn: form.mpn.trim() || null,
      crossReferenceMpns: crossRefInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      name: form.name.trim(),
      slug: form.slug.trim() || slugify(form.name),
      brandId: form.brandId || null,
      categoryId: form.categoryId || null,
      condition: form.condition,
      status: form.status,
      shortDescription: form.shortDescription.trim() || null,
      description: form.description.trim() || null,
      specifications: specsRecord,
      priceCents: Math.round(priceNum * 100),
      salePriceCents: saleNum !== null ? Math.round(saleNum * 100) : null,
      costCents: costNum !== null ? Math.round(costNum * 100) : null,
      shippingClass: form.shippingClass,
      weightLbs: form.weightLbs.trim() ? Number(form.weightLbs) : null,
      isFeatured: form.isFeatured,
      isBestseller: form.isBestseller,
      moonpayEligible: form.moonpayEligible,
      usedYear: form.usedYear.trim() ? Number(form.usedYear) : null,
      usedHours: form.usedHours.trim() ? Number(form.usedHours) : null,
      usedInspectionNotes: form.usedInspectionNotes.trim() || null,
      seoTitle: form.seoTitle.trim() || null,
      seoDescription: form.seoDescription.trim() || null,
      quantityOnHand: Number(form.quantityOnHand) || 0,
      reorderPoint: Number(form.reorderPoint) || 0,
      warehouseBin: form.warehouseBin.trim() || null,
      images: form.images,
      compatibleModelIds: form.compatibleModelIds,
    };

    try {
      const endpoint =
        mode === "create"
          ? "/api/admin/products"
          : `/api/admin/products/${form.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to save product.");
        return;
      }

      if (mode === "create" && json.product?.id) {
        router.push(`/admin/products/${json.product.id}`);
        router.refresh();
        return;
      }

      setSavedNotice("Product changes saved to live database.");
      router.refresh();
    } catch {
      setError("Network error while saving product.");
    } finally {
      setSaving(false);
    }
  };

  const previewTitle =
    form.seoTitle.trim() ||
    `${form.name || "Product Title"} | TurfCraft Power Equipment`;
  const previewDesc =
    form.seoDescription.trim() ||
    form.shortDescription.trim() ||
    "Shop genuine OEM lawn mower parts, commercial zero-turn mowers, and replacement engines at TurfCraft Power Equipment.";

  const effectivePrice = form.salePriceDollars.trim()
    ? Number(form.salePriceDollars)
    : Number(form.priceDollars);
  const costValue = form.costDollars.trim() ? Number(form.costDollars) : null;
  const marginPct =
    costValue != null && effectivePrice > 0
      ? Math.round(((effectivePrice - costValue) / effectivePrice) * 100)
      : null;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {/* Header Bar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Products
          </Link>
          <h1 className="mt-1 font-headline text-headline-lg text-on-surface">
            {mode === "create" ? "Add New Product" : `Edit: ${form.name}`}
          </h1>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary transition-colors hover:bg-secondary disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>
            {saving
              ? "Saving..."
              : mode === "create"
                ? "Create Product"
                : "Save Changes"}
          </span>
        </button>
      </div>

      {error && (
        <div className="rounded border border-error/30 bg-error-container px-4 py-3 font-body text-body-sm text-on-error-container">
          {error}
        </div>
      )}
      {savedNotice && (
        <div className="flex items-center gap-2 rounded border border-primary/30 bg-primary-container px-4 py-3 font-body text-body-sm text-on-primary-container">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {savedNotice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left Main Column */}
        <div className="flex flex-col gap-6 xl:col-span-8">
          {/* Core Identity */}
          <section className="flex flex-col gap-4 rounded border border-outline-variant bg-surface p-6">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Product Identity &amp; OEM Numbers
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block font-label text-label-sm text-on-surface">
                  Product Title *
                </label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder='e.g. Cub Cadet Ultima ZT1 54" Fabricated Deck Zero-Turn'
                  className="w-full rounded border border-outline-variant bg-surface px-3 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-label text-label-sm text-on-surface">
                  URL Slug *
                </label>
                <input
                  required
                  type="text"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugLocked(true);
                    setForm((p) => ({ ...p, slug: e.target.value }));
                  }}
                  className="w-full rounded border border-outline-variant bg-surface px-3 py-2 font-mono text-mono-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-label text-label-sm text-on-surface">
                  Store SKU *
                </label>
                <input
                  required
                  type="text"
                  value={form.sku}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, sku: e.target.value.toUpperCase() }))
                  }
                  placeholder="TC-ZT-CUB-54"
                  className="w-full rounded border border-outline-variant bg-surface px-3 py-2 font-mono text-mono-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-label text-label-sm text-on-surface">
                  Manufacturer Part Number (MPN)
                </label>
                <input
                  type="text"
                  value={form.mpn}
                  onChange={(e) => setForm((p) => ({ ...p, mpn: e.target.value }))}
                  placeholder="e.g. 918-04822B or KT735-3031"
                  className="w-full rounded border border-outline-variant bg-surface px-3 py-2 font-mono text-mono-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-label text-label-sm text-on-surface">
                  Cross-Reference / Replaces MPNs (comma-separated)
                </label>
                <input
                  type="text"
                  value={crossRefInput}
                  onChange={(e) => setCrossRefInput(e.target.value)}
                  placeholder="618-04822A, 918-04889A"
                  className="w-full rounded border border-outline-variant bg-surface px-3 py-2 font-mono text-mono-sm text-on-surface focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-label text-label-sm text-on-surface">
                  Brand / Manufacturer
                </label>
                <select
                  value={form.brandId}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, brandId: e.target.value }))
                  }
                  className="w-full rounded border border-outline-variant bg-surface px-3 py-2 font-body text-body-md text-on-surface"
                >
                  <option value="">— Select Brand —</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-label text-label-sm text-on-surface">
                  Category
                </label>
                <select
                  value={form.categoryId}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, categoryId: e.target.value }))
                  }
                  className="w-full rounded border border-outline-variant bg-surface px-3 py-2 font-body text-body-md text-on-surface"
                >
                  <option value="">— Select Category —</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-label text-label-sm text-on-surface">
                  Short Summary (Cards &amp; Quick Spec)
                </label>
                <textarea
                  rows={2}
                  value={form.shortDescription}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, shortDescription: e.target.value }))
                  }
                  className="w-full rounded border border-outline-variant bg-surface px-3 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-label text-label-sm text-on-surface">
                  Full Product Description
                </label>
                <textarea
                  rows={5}
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  className="w-full rounded border border-outline-variant bg-surface px-3 py-2 font-body text-body-md text-on-surface focus:border-primary focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Multi-Image Gallery & Supabase Storage Upload */}
          <section className="flex flex-col gap-4 rounded border border-outline-variant bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Product Photography ({form.images.length})
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Upload high-resolution photos straight to Supabase Storage (
                  <code className="font-mono">product-media</code>) or paste a
                  hosted image path.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-primary px-3.5 py-2 font-label text-label-sm text-on-primary hover:bg-secondary">
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                <span>{uploading ? "Uploading..." : "Upload Photos"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  multiple
                  disabled={uploading}
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={manualImageUrl}
                onChange={(e) => setManualImageUrl(e.target.value)}
                placeholder="/images/products/example.jpg or https://..."
                className="flex-1 rounded border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-body-sm text-on-surface"
              />
              <button
                type="button"
                onClick={addManualImage}
                className="rounded border border-outline-variant px-3.5 py-2 font-label text-label-sm text-on-surface hover:bg-surface-container"
              >
                Add URL
              </button>
            </div>

            {form.images.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {form.images.map((img, idx) => (
                  <div
                    key={`${img.url}-${idx}`}
                    className={`flex flex-col overflow-hidden rounded border ${
                      img.isPrimary
                        ? "border-primary ring-1 ring-primary"
                        : "border-outline-variant"
                    }`}
                  >
                    <div className="relative aspect-square bg-surface-container-low">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.url}
                        alt={img.altText || form.name}
                        className="h-full w-full object-cover"
                      />
                      {img.isPrimary && (
                        <span className="absolute left-2 top-2 rounded bg-primary px-1.5 py-0.5 font-label text-[10px] uppercase text-on-primary">
                          Primary
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-1 bg-surface p-2">
                      <button
                        type="button"
                        onClick={() => setPrimaryImage(idx)}
                        className="inline-flex items-center gap-1 font-label text-[11px] text-primary hover:underline"
                      >
                        <Star className="h-3 w-3" />
                        Primary
                      </button>
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        aria-label="Remove image"
                        className="text-on-surface-variant hover:text-error"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Specifications */}
          <section className="flex flex-col gap-4 rounded border border-outline-variant bg-surface p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-on-surface">
                Technical Specifications
              </h2>
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    specifications: [
                      ...p.specifications,
                      { key: "", value: "" },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 rounded border border-outline-variant px-3 py-1.5 font-label text-label-sm text-on-surface hover:bg-surface-container"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Spec Row
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {form.specifications.map((pair, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    placeholder="Label (e.g. Deck Size)"
                    value={pair.key}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        specifications: p.specifications.map((s, i) =>
                          i === idx ? { ...s, key: e.target.value } : s
                        ),
                      }))
                    }
                    className="col-span-5 rounded border border-outline-variant px-3 py-1.5 font-body text-body-sm"
                  />
                  <input
                    type="text"
                    placeholder="Value (e.g. 54-Inch Fabricated 10-Gauge)"
                    value={pair.value}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        specifications: p.specifications.map((s, i) =>
                          i === idx ? { ...s, value: e.target.value } : s
                        ),
                      }))
                    }
                    className="col-span-6 rounded border border-outline-variant px-3 py-1.5 font-body text-body-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        specifications: p.specifications.filter(
                          (_, i) => i !== idx
                        ),
                      }))
                    }
                    aria-label="Remove spec row"
                    className="col-span-1 inline-flex items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:text-error"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Used / Refurbished Details */}
          {(form.condition === "used" || form.condition === "refurbished") && (
            <section className="flex flex-col gap-4 rounded border border-outline-variant bg-surface p-6">
              <h2 className="font-headline text-headline-sm text-on-surface">
                Used / Refurbished Inspection Details
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-label text-label-sm">
                    Model Year
                  </label>
                  <input
                    type="number"
                    value={form.usedYear}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, usedYear: e.target.value }))
                    }
                    placeholder="2022"
                    className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-label text-label-sm">
                    Engine Hours
                  </label>
                  <input
                    type="number"
                    value={form.usedHours}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, usedHours: e.target.value }))
                    }
                    placeholder="315"
                    className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-label text-label-sm">
                    Shop Inspection Notes
                  </label>
                  <textarea
                    rows={3}
                    value={form.usedInspectionNotes}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        usedInspectionNotes: e.target.value,
                      }))
                    }
                    placeholder="Compression tested, fresh hydro fluid, new blades installed..."
                    className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
                  />
                </div>
              </div>
            </section>
          )}

          {/* OEM Fitment Compatibility */}
          {equipmentModels.length > 0 && (
            <section className="flex flex-col gap-3 rounded border border-outline-variant bg-surface p-6">
              <div>
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Compatible Mower Models ({form.compatibleModelIds.length})
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Select every mower model this part fits. Drives the verified
                  fitment table on the product detail page.
                </p>
              </div>
              <div className="grid max-h-60 grid-cols-1 gap-2 overflow-y-auto rounded border border-outline-variant bg-surface-container-low p-3 sm:grid-cols-2">
                {equipmentModels.map((m) => {
                  const checked = form.compatibleModelIds.includes(m.id);
                  return (
                    <label
                      key={m.id}
                      className={`flex cursor-pointer items-center gap-2 rounded border px-3 py-2 text-body-sm transition-colors ${
                        checked
                          ? "border-primary bg-primary-container/50 text-on-surface"
                          : "border-transparent bg-surface text-on-surface-variant hover:border-outline-variant"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleModel(m.id)}
                        className="rounded border-outline text-primary focus:ring-primary"
                      />
                      <span className="truncate">
                        <strong className="text-on-surface">
                          {m.brandName} {m.modelNumber}
                        </strong>{" "}
                        · {m.modelName}
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Right Sticky Rail */}
        <div className="flex flex-col gap-6 xl:col-span-4">
          {/* Publishing & Condition */}
          <section className="flex flex-col gap-4 rounded border border-outline-variant bg-surface p-5">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Publishing &amp; Classification
            </h2>
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    status: e.target.value as ProductStatus,
                  }))
                }
                className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-md"
              >
                <option value="published">Published (Live on Storefront)</option>
                <option value="draft">Draft (Hidden)</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Condition
              </label>
              <select
                value={form.condition}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    condition: e.target.value as ProductCondition,
                  }))
                }
                className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-md"
              >
                <option value="new">New (Factory OEM)</option>
                <option value="used">Used / Pre-Owned</option>
                <option value="refurbished">Refurbished / Rebuilt</option>
              </select>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <label className="flex items-center gap-2 font-body text-body-sm">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, isFeatured: e.target.checked }))
                  }
                  className="rounded border-outline text-primary"
                />
                Feature on Homepage
              </label>
              <label className="flex items-center gap-2 font-body text-body-sm">
                <input
                  type="checkbox"
                  checked={form.isBestseller}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, isBestseller: e.target.checked }))
                  }
                  className="rounded border-outline text-primary"
                />
                Mark as Best Seller
              </label>
              <label className="flex items-center gap-2 font-body text-body-sm">
                <input
                  type="checkbox"
                  checked={form.moonpayEligible}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      moonpayEligible: e.target.checked,
                    }))
                  }
                  className="rounded border-outline text-primary"
                />
                Eligible for MoonPay Checkout
              </label>
            </div>
          </section>

          {/* Pricing & Inventory */}
          <section className="flex flex-col gap-4 rounded border border-outline-variant bg-surface p-5">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Pricing, Stock &amp; Shipping
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-label text-label-sm">
                  Price (USD) *
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.priceDollars}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, priceDollars: e.target.value }))
                  }
                  className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-label text-label-sm">
                  Sale Price (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.salePriceDollars}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, salePriceDollars: e.target.value }))
                  }
                  placeholder="Optional"
                  className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-label text-label-sm">
                  Dealer Cost (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.costDollars}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, costDollars: e.target.value }))
                  }
                  placeholder="Optional"
                  className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
                />
              </div>
              <div className="flex flex-col justify-end">
                <div className="rounded border border-outline-variant bg-surface-container-low px-3 py-2 text-center font-mono text-mono-sm">
                  Margin: {marginPct !== null ? `${marginPct}%` : "—"}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-outline-variant pt-4">
              <div>
                <label className="mb-1 block font-label text-label-sm">
                  Qty on Hand
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.quantityOnHand}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      quantityOnHand: Number(e.target.value) || 0,
                    }))
                  }
                  className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-label text-label-sm">
                  Reorder Alert At
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.reorderPoint}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      reorderPoint: Number(e.target.value) || 0,
                    }))
                  }
                  className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block font-label text-label-sm">
                  Warehouse Bin / Row
                </label>
                <input
                  type="text"
                  value={form.warehouseBin}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, warehouseBin: e.target.value }))
                  }
                  placeholder="e.g. Aisle 4 · Bin B12"
                  className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-outline-variant pt-4">
              <div className="col-span-2">
                <label className="mb-1 block font-label text-label-sm">
                  Shipping Class
                </label>
                <select
                  value={form.shippingClass}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      shippingClass: e.target.value as ShippingClass,
                    }))
                  }
                  className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
                >
                  <option value="parcel">Standard Parcel (UPS / FedEx)</option>
                  <option value="freight_ltl">
                    LTL Pallet Freight (Mowers / Crate Engines)
                  </option>
                  <option value="local_pickup_only">
                    Local Showroom Pickup Only
                  </option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="mb-1 block font-label text-label-sm">
                  Weight (lbs)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={form.weightLbs}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, weightLbs: e.target.value }))
                  }
                  placeholder="Optional"
                  className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
                />
              </div>
            </div>
          </section>

          {/* SEO & Live Google SERP Preview */}
          <section className="flex flex-col gap-4 rounded border border-outline-variant bg-surface p-5">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-primary" />
              <h2 className="font-headline text-headline-sm text-on-surface">
                SEO &amp; Google Preview
              </h2>
            </div>

            <div className="rounded border border-outline-variant bg-surface-container-low p-3.5">
              <p className="truncate font-body text-[11px] text-on-surface-variant">
                turfcraftpowerequipment.store › products ›{" "}
                {form.slug || "product-slug"}
              </p>
              <p className="mt-1 line-clamp-1 font-title text-[15px] text-[#1a0dab]">
                {previewTitle}
              </p>
              <p className="mt-1 line-clamp-2 font-body text-[12px] text-on-surface-variant">
                {previewDesc}
              </p>
            </div>

            <div>
              <label className="mb-1 flex justify-between font-label text-label-sm">
                <span>SEO Title</span>
                <span className="font-mono text-[11px] text-on-surface-variant">
                  {form.seoTitle.length}/65
                </span>
              </label>
              <input
                type="text"
                maxLength={160}
                value={form.seoTitle}
                onChange={(e) =>
                  setForm((p) => ({ ...p, seoTitle: e.target.value }))
                }
                placeholder="Defaults to Product Title | TurfCraft"
                className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>

            <div>
              <label className="mb-1 flex justify-between font-label text-label-sm">
                <span>Meta Description</span>
                <span className="font-mono text-[11px] text-on-surface-variant">
                  {form.seoDescription.length}/160
                </span>
              </label>
              <textarea
                rows={3}
                maxLength={320}
                value={form.seoDescription}
                onChange={(e) =>
                  setForm((p) => ({ ...p, seoDescription: e.target.value }))
                }
                placeholder="Compelling description with MPN, brand & shipping note..."
                className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
              />
            </div>
          </section>
        </div>
      </div>
    </form>
  );
}
