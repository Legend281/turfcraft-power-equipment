"use client";

import { useMemo, useState, type FormEvent, type ChangeEvent } from "react";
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
  ExternalLink,
  ChevronDown,
  Wand2,
  MapPin,
  Search,
  X,
} from "lucide-react";
import { slugify } from "@/lib/utils";
import { generateTurfcraftSku } from "@/lib/admin/import-intelligence-shared";
import {
  MOWER_PART_SYSTEMS,
  inferPartTaxonomyFromTitle,
} from "@/lib/data/mower-parts-taxonomy";
import type {
  ProductCondition,
  ProductStatus,
  ShippingClass,
} from "@/types/database";

type StorefrontDept =
  | "new-mowers"
  | "used-mowers"
  | "engines"
  | "new-parts"
  | "used-parts";

const MOWER_CAT_SLUGS = new Set([
  "zero-turn-riding",
  "zero-turn-mowers",
  "riding-mowers",
  "walk-behind-mowers",
  "used-equipment",
  "lawn-mowers",
]);

export interface ProductEditorInitialData {
  id?: string;
  sku: string;
  mpn: string;
  crossReferenceMpns: string[];
  name: string;
  slug: string;
  brandId: string;
  categoryId: string;
  partSystem?: string;
  partType?: string;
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
  brands: Array<{ id: string; name: string; slug: string }>;
  categories: Array<{ id: string; name: string; slug: string }>;
  equipmentModels: Array<{
    id: string;
    brandId?: string;
    brandName: string;
    modelNumber: string;
    modelName: string;
    seriesName?: string | null;
  }>;
}

const DEPT_OPTIONS: Array<{
  key: StorefrontDept;
  label: string;
  hint: string;
  isMower: boolean;
  defaultCondition: ProductCondition;
  defaultShipping: ShippingClass;
  skuPrefix: string;
}> = [
  {
    key: "new-mowers",
    label: "New Mowers",
    hint: "Complete factory-new machines",
    isMower: true,
    defaultCondition: "new",
    defaultShipping: "freight_ltl",
    skuPrefix: "TC-NM",
  },
  {
    key: "used-mowers",
    label: "Used Mowers",
    hint: "Pre-owned & shop-certified units",
    isMower: true,
    defaultCondition: "used",
    defaultShipping: "freight_ltl",
    skuPrefix: "TC-UM",
  },
  {
    key: "engines",
    label: "Engines",
    hint: "Replacement & crate mower engines",
    isMower: false,
    defaultCondition: "new",
    defaultShipping: "freight_ltl",
    skuPrefix: "TC-EN",
  },
  {
    key: "new-parts",
    label: "New OEM Parts",
    hint: "Blades, belts, spindles & kits",
    isMower: false,
    defaultCondition: "new",
    defaultShipping: "parcel",
    skuPrefix: "TC-NP",
  },
  {
    key: "used-parts",
    label: "Used OEM Parts",
    hint: "Tested salvage & rebuilt pulls",
    isMower: false,
    defaultCondition: "used",
    defaultShipping: "parcel",
    skuPrefix: "TC-UP",
  },
];

export function ProductEditorClient({
  mode,
  initialData,
  brands,
  categories,
  equipmentModels,
}: ProductEditorClientProps) {
  const router = useRouter();
  const [form, setForm] = useState<ProductEditorInitialData>(initialData);

  const initialCategorySlug =
    categories.find((c) => c.id === initialData.categoryId)?.slug ?? "";
  const initialIsMower =
    MOWER_CAT_SLUGS.has(initialCategorySlug) ||
    (initialCategorySlug.includes("mower") &&
      !initialCategorySlug.includes("part"));
  const initialDept: StorefrontDept =
    initialCategorySlug === "replacement-engines"
      ? "engines"
      : initialIsMower && initialData.condition === "new"
        ? "new-mowers"
        : initialIsMower
          ? "used-mowers"
          : initialData.condition === "new"
            ? "new-parts"
            : "used-parts";

  const [department, setDepartment] = useState<StorefrontDept>(initialDept);
  const [crossRefInput, setCrossRefInput] = useState(
    initialData.crossReferenceMpns.join(", ")
  );
  const [manualImageUrl, setManualImageUrl] = useState("");
  const [seoOpen, setSeoOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [slugLocked, setSlugLocked] = useState(mode === "edit");
  const [skuManualOverride, setSkuManualOverride] = useState(
    mode === "edit" && Boolean(initialData.sku)
  );
  const [mpnManualOverride, setMpnManualOverride] = useState(
    mode === "edit" && Boolean(initialData.mpn)
  );
  const [modelSearch, setModelSearch] = useState("");
  const [modelSeriesFilter, setModelSeriesFilter] = useState("all");
  const [showAllBrandModels, setShowAllBrandModels] = useState(false);

  const selectedBrandModels = useMemo(() => {
    if (!form.brandId || showAllBrandModels) return equipmentModels;
    const matched = equipmentModels.filter((m) => m.brandId === form.brandId);
    return matched.length > 0 ? matched : equipmentModels;
  }, [equipmentModels, form.brandId, showAllBrandModels]);

  const availableModelSeries = useMemo(() => {
    const set = new Set<string>();
    for (const m of selectedBrandModels) {
      if (m.seriesName) set.add(m.seriesName);
    }
    return Array.from(set);
  }, [selectedBrandModels]);

  const filteredEquipmentModels = useMemo(() => {
    const q = modelSearch.trim().toLowerCase();
    return selectedBrandModels
      .filter((m) => {
        if (modelSeriesFilter !== "all" && m.seriesName !== modelSeriesFilter) {
          return false;
        }
        if (!q) return true;
        return (
          m.modelNumber.toLowerCase().includes(q) ||
          m.modelName.toLowerCase().includes(q) ||
          m.brandName.toLowerCase().includes(q) ||
          (m.seriesName?.toLowerCase().includes(q) ?? false)
        );
      })
      .slice(0, 120);
  }, [selectedBrandModels, modelSeriesFilter, modelSearch]);

  const selectedModelObjects = useMemo(() => {
    const byId = new Map(equipmentModels.map((m) => [m.id, m]));
    return form.compatibleModelIds
      .map((id) => byId.get(id))
      .filter((m): m is NonNullable<typeof m> => Boolean(m));
  }, [equipmentModels, form.compatibleModelIds]);

  const isMowerDept =
    department === "new-mowers" || department === "used-mowers";

  const filteredCategories = useMemo(() => {
    const matching = categories.filter((c) => {
      const slug = c.slug.toLowerCase();
      const mowerCat =
        MOWER_CAT_SLUGS.has(slug) ||
        (slug.includes("mower") && !slug.includes("part"));
      return isMowerDept ? mowerCat : !mowerCat;
    });
    return matching.length > 0 ? matching : categories;
  }, [categories, isMowerDept]);

  const computeAutoSkuAndMpn = (opts: {
    nextDept?: StorefrontDept;
    nextBrandId?: string;
    nextName?: string;
    nextMpn?: string;
    randomSuffix?: boolean;
  }) => {
    const d = opts.nextDept ?? department;
    const bId = opts.nextBrandId ?? form.brandId;
    const brandObj = brands.find((b) => b.id === bId);
    return generateTurfcraftSku({
      department: d,
      brandSlug: brandObj?.slug,
      brandName: brandObj?.name,
      mpn: opts.nextMpn ?? form.mpn,
      title: opts.nextName ?? form.name,
      randomSuffix: opts.randomSuffix,
    });
  };

  const handleSelectDepartment = (nextDept: StorefrontDept) => {
    const opt = DEPT_OPTIONS.find((d) => d.key === nextDept)!;
    setDepartment(nextDept);
    setForm((prev) => {
      const nextCats = categories.filter((c) => {
        const slug = c.slug.toLowerCase();
        const mowerCat =
          MOWER_CAT_SLUGS.has(slug) ||
          (slug.includes("mower") && !slug.includes("part"));
        return opt.isMower ? mowerCat : !mowerCat;
      });
      const currentStillValid =
        nextDept !== "engines" && nextCats.some((c) => c.id === prev.categoryId);
      const fallbackCat =
        nextDept === "engines"
          ? categories.find((c) => c.slug === "replacement-engines") ?? nextCats[0]
          : nextCats.find((c) =>
              opt.isMower
                ? c.slug === "zero-turn-mowers" || c.slug === "lawn-mowers"
                : c.slug === "mower-engine-parts" || c.slug === "blades-spindles"
            ) ?? nextCats[0];

      const auto = computeAutoSkuAndMpn({
        nextDept,
        nextBrandId: prev.brandId,
        nextName: prev.name,
        nextMpn: prev.mpn,
      });

      return {
        ...prev,
        condition:
          opt.defaultCondition === "used" && prev.condition === "refurbished"
            ? "refurbished"
            : opt.defaultCondition,
        shippingClass: opt.defaultShipping,
        categoryId: currentStillValid
          ? prev.categoryId
          : (fallbackCat?.id ?? prev.categoryId),
        sku: !skuManualOverride ? auto.sku : prev.sku,
        mpn: !mpnManualOverride ? auto.mpn : prev.mpn,
      };
    });
  };

  const generateSku = () => {
    const auto = computeAutoSkuAndMpn({ randomSuffix: true });
    setSkuManualOverride(false);
    setForm((prev) => ({
      ...prev,
      sku: auto.sku,
      mpn: prev.mpn.trim() ? prev.mpn : auto.mpn,
    }));
  };

  const generateMpn = () => {
    const auto = computeAutoSkuAndMpn({ nextMpn: "", randomSuffix: true });
    setMpnManualOverride(false);
    setForm((prev) => ({
      ...prev,
      mpn: auto.mpn,
      sku: !skuManualOverride ? auto.sku : prev.sku,
    }));
  };

  const handleNameChange = (value: string) => {
    setForm((prev) => {
      const auto = computeAutoSkuAndMpn({
        nextName: value,
        nextBrandId: prev.brandId,
        nextMpn: mpnManualOverride ? prev.mpn : "",
      });
      return {
        ...prev,
        name: value,
        slug: slugLocked ? prev.slug : slugify(value),
        sku: !skuManualOverride && value.trim().length >= 3 ? auto.sku : prev.sku,
        mpn: !mpnManualOverride && value.trim().length >= 3 ? auto.mpn : prev.mpn,
      };
    });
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

  const handleDeleteProduct = async () => {
    if (!form.id) return;
    if (
      !window.confirm(
        `Delete "${form.name}" (${form.sku}) permanently? Past order receipts remain preserved.`
      )
    ) {
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/products/${form.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push("/admin/products");
        router.refresh();
      } else {
        const json = await res.json();
        setError(json.error ?? "Failed to delete product.");
      }
    } finally {
      setDeleting(false);
    }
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
      partSystem:
        department === "new-mowers" || department === "used-mowers"
          ? null
          : form.partSystem || undefined,
      partType:
        department === "new-mowers" || department === "used-mowers"
          ? null
          : form.partType || undefined,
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
      moonpayEligible: true,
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

      setSavedNotice("Product saved and synced live to your storefront.");
      router.refresh();
    } catch {
      setError("Network error while saving product.");
    } finally {
      setSaving(false);
    }
  };

  const selectedBrand = brands.find((b) => b.id === form.brandId);
  const previewPath = selectedBrand
    ? `/${department}/${selectedBrand.slug}`
    : `/${department}`;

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
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 pb-20 lg:pb-6">
      {/* Clean Header Bar */}
      <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 font-body text-[12.5px] font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Products
          </Link>
          <h1 className="mt-1 font-headline text-[22px] font-bold tracking-[-0.02em] text-on-surface sm:text-[26px]">
            {mode === "create" ? "Add New Product" : form.name || "Edit Product"}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === "edit" && form.slug && (
            <Link
              href={`/products/${form.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3.5 py-2 font-body text-[13px] font-semibold text-on-surface shadow-xs hover:bg-surface-container"
            >
              <ExternalLink className="h-3.5 w-3.5 text-on-surface-variant" />
              <span>View Live</span>
            </Link>
          )}
          {mode === "edit" && (
            <button
              type="button"
              disabled={deleting}
              onClick={handleDeleteProduct}
              className="inline-flex items-center gap-1.5 rounded-lg border border-error/30 bg-surface px-3.5 py-2 font-body text-[13px] font-semibold text-error hover:bg-error-container disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="hidden items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2 font-body text-[13.5px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.97] disabled:opacity-60 lg:inline-flex"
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
                  ? "Publish Product"
                  : "Save Changes"}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-error/30 bg-error-container px-4 py-3 font-body text-[13px] text-on-error-container">
          {error}
        </div>
      )}
      {savedNotice && (
        <div className="flex items-center gap-2 rounded-lg border border-primary/25 bg-primary-container px-4 py-3 font-body text-[13px] text-on-primary-container">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {savedNotice}
        </div>
      )}

      {/* 1:1 Storefront Department Placement Selector */}
      <section className="flex flex-col gap-3 rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-[15.5px] font-semibold text-on-surface">
              Storefront Department
            </h2>
            <p className="font-body text-[12.5px] text-on-surface-variant">
              Pick where customers should find this item on your website
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-container/70 px-3 py-1 font-mono text-[11.5px] font-medium text-on-primary-container">
            <MapPin className="h-3 w-3" />
            {previewPath}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
          {DEPT_OPTIONS.map((opt) => {
            const active = department === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => handleSelectDepartment(opt.key)}
                className={`flex flex-col items-start gap-0.5 rounded-lg border p-3.5 text-left transition-[border-color,background-color,transform] duration-150 active:scale-[0.98] ${
                  active
                    ? "border-primary bg-primary text-white shadow-xs"
                    : "border-outline-variant bg-surface-container-low/60 text-on-surface hover:border-primary/40 hover:bg-surface"
                }`}
              >
                <span className="font-body text-[13.5px] font-semibold">
                  {opt.label}
                </span>
                <span
                  className={`font-body text-[11.5px] ${
                    active ? "text-white/80" : "text-on-surface-variant"
                  }`}
                >
                  {opt.hint}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Main Column */}
        <div className="flex flex-col gap-5 xl:col-span-8">
          {/* Core Details */}
          <section className="flex flex-col gap-4 rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
            <h2 className="font-headline text-[15.5px] font-semibold text-on-surface">
              Product Details
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                  Product Name *
                </label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder={
                    isMowerDept
                      ? 'e.g. Cub Cadet Ultima ZT1 54" Zero-Turn Mower'
                      : 'e.g. Cub Cadet 54" Deck Rebuild Kit (Spindles, Blades & Kevlar Belt)'
                  }
                  className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-[14px] text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                />
              </div>

              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                  Brand / Manufacturer *
                </label>
                <select
                  value={form.brandId}
                  onChange={(e) => {
                    const nextBrandId = e.target.value;
                    setForm((p) => {
                      const auto = computeAutoSkuAndMpn({
                        nextBrandId,
                        nextName: p.name,
                        nextMpn: mpnManualOverride ? p.mpn : "",
                      });
                      return {
                        ...p,
                        brandId: nextBrandId,
                        sku: !skuManualOverride ? auto.sku : p.sku,
                        mpn: !mpnManualOverride ? auto.mpn : p.mpn,
                      };
                    });
                  }}
                  className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2.5 font-body text-[13.5px] text-on-surface"
                >
                  <option value="">Select brand...</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                  Category
                </label>
                <select
                  value={form.categoryId}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, categoryId: e.target.value }))
                  }
                  className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2.5 font-body text-[13.5px] text-on-surface"
                >
                  <option value="">Select category...</option>
                  {filteredCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {!isMowerDept && (
                <>
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="font-body text-[12.5px] font-semibold text-on-surface">
                        Part System (New/Used Parts Directory)
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const catSlug =
                            categories.find((c) => c.id === form.categoryId)
                              ?.slug ?? "";
                          const inferred = inferPartTaxonomyFromTitle({
                            name: form.name,
                            categorySlug: catSlug,
                            isMower: false,
                          });
                          setForm((p) => ({
                            ...p,
                            partSystem: inferred.partSystem ?? "none",
                            partType: inferred.partType ?? "",
                          }));
                        }}
                        className="inline-flex items-center gap-1 font-body text-[11.5px] font-semibold text-primary hover:underline"
                      >
                        <Wand2 className="h-3 w-3" />
                        Auto-detect
                      </button>
                    </div>
                    <select
                      value={form.partSystem ?? ""}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          partSystem: e.target.value,
                          partType: "",
                        }))
                      }
                      className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2.5 font-body text-[13.5px] text-on-surface"
                    >
                      <option value="">Auto-detect on save</option>
                      <option value="none">
                        Not a mower spare part (Generator / Attachment / Other)
                      </option>
                      {MOWER_PART_SYSTEMS.map((sys) => (
                        <option key={sys.id} value={sys.id}>
                          {sys.code} · {sys.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                      Specific Part Type
                    </label>
                    <select
                      value={form.partType ?? ""}
                      disabled={!form.partSystem || form.partSystem === "none"}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, partType: e.target.value }))
                      }
                      className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2.5 font-body text-[13.5px] text-on-surface disabled:bg-surface-container-low disabled:text-muted-text"
                    >
                      <option value="">
                        {form.partSystem === "none"
                          ? "Excluded from Parts Directory"
                          : "Select exact part (or leave blank for system-level)"}
                      </option>
                      {(
                        MOWER_PART_SYSTEMS.find(
                          (s) => s.id === form.partSystem
                        )?.parts ?? []
                      ).map((part) => (
                        <option key={part.slug} value={part.slug}>
                          {part.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="font-body text-[12.5px] font-semibold text-on-surface">
                    Store SKU *
                  </label>
                  <button
                    type="button"
                    onClick={generateSku}
                    className="inline-flex items-center gap-1 font-body text-[11.5px] font-semibold text-primary hover:underline"
                  >
                    <Wand2 className="h-3 w-3" />
                    Auto-generate
                  </button>
                </div>
                <input
                  required
                  type="text"
                  value={form.sku}
                  onChange={(e) => {
                    setSkuManualOverride(true);
                    setForm((p) => ({ ...p, sku: e.target.value.toUpperCase() }));
                  }}
                  placeholder="TC-NM-FER-5901737"
                  className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-[13px] text-on-surface focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="font-body text-[12.5px] font-semibold text-on-surface">
                    Manufacturer Part / Model # (MPN)
                  </label>
                  <button
                    type="button"
                    onClick={generateMpn}
                    className="inline-flex items-center gap-1 font-body text-[11.5px] font-semibold text-primary hover:underline"
                  >
                    <Wand2 className="h-3 w-3" />
                    Auto-generate
                  </button>
                </div>
                <input
                  type="text"
                  value={form.mpn}
                  onChange={(e) => {
                    const nextMpn = e.target.value.toUpperCase();
                    setMpnManualOverride(true);
                    setForm((p) => {
                      const auto = computeAutoSkuAndMpn({
                        nextMpn,
                        nextBrandId: p.brandId,
                        nextName: p.name,
                      });
                      return {
                        ...p,
                        mpn: nextMpn,
                        sku: !skuManualOverride ? auto.sku : p.sku,
                      };
                    });
                  }}
                  placeholder={isMowerDept ? "e.g. ZT1-54 or 5901737" : "e.g. 918-04822B"}
                  className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-mono text-[13px] text-on-surface focus:border-primary focus:outline-none"
                />
              </div>

              {!isMowerDept && (
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    Replaces / Cross-Reference Part Numbers (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={crossRefInput}
                    onChange={(e) => setCrossRefInput(e.target.value)}
                    placeholder="618-04822A, 918-04889A"
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2 font-mono text-[12.5px] text-on-surface"
                  />
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                  Short Summary (shown on product cards)
                </label>
                <textarea
                  rows={2}
                  value={form.shortDescription}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, shortDescription: e.target.value }))
                  }
                  placeholder="1–2 crisp sentences highlighting cut width, engine HP, or exact fitment..."
                  className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-[13.5px] text-on-surface focus:border-primary focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                  Full Description
                </label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  className="w-full rounded-lg border border-outline-variant bg-surface px-3.5 py-2.5 font-body text-[13.5px] text-on-surface focus:border-primary focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Product Photos */}
          <section className="flex flex-col gap-4 rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-[15.5px] font-semibold text-on-surface">
                  Photos ({form.images.length})
                </h2>
                <p className="font-body text-[12.5px] text-on-surface-variant">
                  Upload real photos directly from your phone or computer
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 font-body text-[12.5px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.97]">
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

            {form.images.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {form.images.map((img, idx) => (
                  <div
                    key={`${img.url}-${idx}`}
                    className={`flex flex-col overflow-hidden rounded-lg border ${
                      img.isPrimary
                        ? "border-primary ring-2 ring-primary/20"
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
                        <span className="absolute left-2 top-2 rounded-md bg-primary px-1.5 py-0.5 font-body text-[10px] font-semibold uppercase text-white">
                          Cover
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-1 bg-surface p-2">
                      <button
                        type="button"
                        onClick={() => setPrimaryImage(idx)}
                        className="inline-flex items-center gap-1 font-body text-[11px] font-semibold text-primary hover:underline"
                      >
                        <Star className="h-3 w-3" />
                        Set Cover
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

            <div className="flex gap-2">
              <input
                type="text"
                value={manualImageUrl}
                onChange={(e) => setManualImageUrl(e.target.value)}
                placeholder="Or paste an image URL (/images/products/...)"
                className="flex-1 rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[12.5px] text-on-surface"
              />
              <button
                type="button"
                onClick={addManualImage}
                className="rounded-lg border border-outline-variant px-3.5 py-2 font-body text-[12.5px] font-semibold text-on-surface hover:bg-surface-container"
              >
                Add URL
              </button>
            </div>
          </section>

          {/* Used / Refurbished Inspection Panel (auto-shown for Used Mowers / Used Parts) */}
          {(form.condition === "used" || form.condition === "refurbished") && (
            <section className="flex flex-col gap-4 rounded-xl border border-amber-300/70 bg-amber-50/40 p-5">
              <h2 className="font-headline text-[15.5px] font-semibold text-on-surface">
                Used / Certified Inspection Info
              </h2>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold">
                    Model Year
                  </label>
                  <input
                    type="number"
                    value={form.usedYear}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, usedYear: e.target.value }))
                    }
                    placeholder="2022"
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 font-mono text-[13px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold">
                    Engine Hours (if applicable)
                  </label>
                  <input
                    type="number"
                    value={form.usedHours}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, usedHours: e.target.value }))
                    }
                    placeholder="315"
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 font-mono text-[13px]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-body text-[12.5px] font-semibold">
                    Shop Inspection / Condition Notes
                  </label>
                  <textarea
                    rows={2}
                    value={form.usedInspectionNotes}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        usedInspectionNotes: e.target.value,
                      }))
                    }
                    placeholder="Compression tested, fresh hydro oil, sharp blades installed..."
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-[13px]"
                  />
                </div>
              </div>
            </section>
          )}

          {/* Specifications */}
          <section className="flex flex-col gap-3.5 rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-[15.5px] font-semibold text-on-surface">
                Key Specifications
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
                className="inline-flex items-center gap-1 rounded-lg border border-outline-variant px-3 py-1.5 font-body text-[12px] font-semibold text-on-surface hover:bg-surface-container"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Spec
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {form.specifications.map((pair, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    placeholder={isMowerDept ? "e.g. Cutting Width" : "e.g. Fitment"}
                    value={pair.key}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        specifications: p.specifications.map((s, i) =>
                          i === idx ? { ...s, key: e.target.value } : s
                        ),
                      }))
                    }
                    className="col-span-5 rounded-lg border border-outline-variant px-3 py-2 font-body text-[13px]"
                  />
                  <input
                    type="text"
                    placeholder={
                      isMowerDept ? 'e.g. 54" Fabricated 10-Ga' : "e.g. OEM Direct Fit"
                    }
                    value={pair.value}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        specifications: p.specifications.map((s, i) =>
                          i === idx ? { ...s, value: e.target.value } : s
                        ),
                      }))
                    }
                    className="col-span-6 rounded-lg border border-outline-variant px-3 py-2 font-body text-[13px]"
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
                    className="col-span-1 inline-flex items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:text-error"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Brand Model Assignment (drives Brand -> Model -> Product navigation for both Mowers & Parts) */}
          {equipmentModels.length > 0 && (
            <section className="flex flex-col gap-3 rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-headline text-[15.5px] font-semibold text-on-surface">
                    {isMowerDept
                      ? `Assigned Mower Model(s) (${form.compatibleModelIds.length})`
                      : `Compatible Mower Models (${form.compatibleModelIds.length})`}
                  </h2>
                  <p className="font-body text-[12.5px] text-on-surface-variant">
                    {isMowerDept
                      ? "Link this mower to its exact brand model so shoppers find it under Department → Brand → Model."
                      : "Select every mower model this part fits so it appears under Brand → Model and in the Verified Fitment table."}
                  </p>
                </div>

                {form.brandId && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 font-body text-[12px] text-on-surface-variant">
                    <input
                      type="checkbox"
                      checked={showAllBrandModels}
                      onChange={(e) => {
                        setShowAllBrandModels(e.target.checked);
                        setModelSeriesFilter("all");
                      }}
                      className="rounded border-outline text-primary focus:ring-primary"
                    />
                    <span>Show all brands</span>
                  </label>
                )}
              </div>

              {/* Selected Models Chips */}
              {selectedModelObjects.length > 0 && (
                <div className="flex flex-wrap gap-1.5 rounded-lg border border-primary/25 bg-primary-container/35 p-2.5">
                  {selectedModelObjects.map((m) => (
                    <span
                      key={m.id}
                      className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 font-body text-[11.5px] font-medium text-on-primary"
                    >
                      <span>
                        {m.brandName} {m.modelNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleModel(m.id)}
                        aria-label={`Remove ${m.brandName} ${m.modelNumber}`}
                        className="rounded-full p-0.5 hover:bg-white/20"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Search & Series Filter Controls */}
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-on-surface-variant" />
                  <input
                    type="search"
                    value={modelSearch}
                    onChange={(e) => setModelSearch(e.target.value)}
                    placeholder="Search model number or series (e.g. Z930M, X350, TimeCutter)..."
                    className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-8 pr-3 font-body text-[12.5px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
                  />
                </div>
                {availableModelSeries.length > 1 && (
                  <select
                    aria-label="Filter models by series"
                    value={modelSeriesFilter}
                    onChange={(e) => setModelSeriesFilter(e.target.value)}
                    className="rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-2.5 pr-8 font-body text-[12.5px] text-on-surface sm:max-w-[230px]"
                  >
                    <option value="all">
                      All Series ({availableModelSeries.length})
                    </option>
                    {availableModelSeries.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid max-h-60 grid-cols-1 gap-2 overflow-y-auto rounded-lg border border-outline-variant bg-surface-container-low p-3 sm:grid-cols-2">
                {filteredEquipmentModels.length === 0 ? (
                  <p className="col-span-full py-4 text-center font-body text-[12.5px] text-on-surface-variant">
                    No models match &ldquo;{modelSearch}&rdquo;. Try another model
                    number or enable &ldquo;Show all brands&rdquo;.
                  </p>
                ) : (
                  filteredEquipmentModels.map((m) => {
                    const checked = form.compatibleModelIds.includes(m.id);
                    return (
                      <label
                        key={m.id}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-[12.5px] transition-colors ${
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
                          </strong>
                          {m.seriesName ? (
                            <span className="text-muted-text">
                              {" "}
                              · {m.seriesName}
                            </span>
                          ) : m.modelName !== m.modelNumber ? (
                            <span> · {m.modelName}</span>
                          ) : null}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
              {selectedBrandModels.length > 120 && !modelSearch.trim() && (
                <p className="font-body text-[11.5px] text-on-surface-variant">
                  Showing first 120 of {selectedBrandModels.length} models — type
                  a model number or choose a series above to narrow instantly.
                </p>
              )}
            </section>
          )}

          {/* Collapsible Advanced SEO & URL Slug */}
          <section className="overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
            <button
              type="button"
              onClick={() => setSeoOpen((o) => !o)}
              className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-surface-container-low/60"
            >
              <div className="flex items-center gap-2.5">
                <Globe className="h-4 w-4 text-primary" />
                <div>
                  <span className="block font-headline text-[15px] font-semibold text-on-surface">
                    Search Engine Optimization (SEO &amp; URL Slug)
                  </span>
                  <span className="font-mono text-[11.5px] text-on-surface-variant">
                    /products/{form.slug || "auto-generated-from-name"}
                  </span>
                </div>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-on-surface-variant transition-transform duration-150 ${
                  seoOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {seoOpen && (
              <div className="flex flex-col gap-4 border-t border-outline-variant/80 p-5">
                <div className="rounded-lg border border-outline-variant bg-surface-container-low p-3.5">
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
                  <label className="mb-1 block font-body text-[12.5px] font-semibold">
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
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[12.5px]"
                  />
                </div>

                <div>
                  <label className="mb-1 flex justify-between font-body text-[12.5px] font-semibold">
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
                    placeholder="Defaults to Product Name | TurfCraft Power Equipment"
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-body text-[13px]"
                  />
                </div>

                <div>
                  <label className="mb-1 flex justify-between font-body text-[12.5px] font-semibold">
                    <span>Meta Description</span>
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      {form.seoDescription.length}/160
                    </span>
                  </label>
                  <textarea
                    rows={2}
                    maxLength={320}
                    value={form.seoDescription}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, seoDescription: e.target.value }))
                    }
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-body text-[13px]"
                  />
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Sticky Rail */}
        <div className="flex flex-col gap-5 xl:col-span-4">
          {/* Status & Merchandising */}
          <section className="flex flex-col gap-4 rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
            <h2 className="font-headline text-[15.5px] font-semibold text-on-surface">
              Status &amp; Visibility
            </h2>

            <div>
              <label className="mb-1 block font-body text-[12.5px] font-semibold">
                Storefront Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    status: e.target.value as ProductStatus,
                  }))
                }
                className="w-full rounded-lg border border-outline-variant px-3 py-2.5 font-body text-[13.5px]"
              >
                <option value="published">Published (Live on Website)</option>
                <option value="draft">Draft (Hidden)</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-body text-[12.5px] font-semibold">
                Condition
              </label>
              <select
                value={form.condition}
                onChange={(e) => {
                  const nextCond = e.target.value as ProductCondition;
                  setForm((p) => ({ ...p, condition: nextCond }));
                  setDepartment(
                    isMowerDept
                      ? nextCond === "new"
                        ? "new-mowers"
                        : "used-mowers"
                      : nextCond === "new"
                        ? "new-parts"
                        : "used-parts"
                  );
                }}
                className="w-full rounded-lg border border-outline-variant px-3 py-2.5 font-body text-[13.5px]"
              >
                <option value="new">New (Factory OEM)</option>
                <option value="used">Used / Pre-Owned</option>
                <option value="refurbished">Refurbished / Shop Rebuilt</option>
              </select>
            </div>

            <div className="flex flex-col gap-2 border-t border-outline-variant/70 pt-3">
              <label className="flex items-center gap-2 font-body text-[13px]">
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
              <label className="flex items-center gap-2 font-body text-[13px]">
                <input
                  type="checkbox"
                  checked={form.isBestseller}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, isBestseller: e.target.checked }))
                  }
                  className="rounded border-outline text-primary"
                />
                Show Best Seller Badge
              </label>
            </div>
          </section>

          {/* Pricing & Inventory */}
          <section className="flex flex-col gap-4 rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
            <h2 className="font-headline text-[15.5px] font-semibold text-on-surface">
              Pricing, Stock &amp; Shipping
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold">
                  Price ($) *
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
                  placeholder="0.00"
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold">
                  Sale Price ($)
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
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold">
                  Dealer Cost ($)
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
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13px]"
                />
              </div>
              <div className="flex flex-col justify-end">
                <div className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-center font-mono text-[12.5px] font-medium">
                  Margin: {marginPct !== null ? `${marginPct}%` : "—"}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-outline-variant/70 pt-4">
              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold">
                  Qty in Stock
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
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold">
                  Low-Stock Alert At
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
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-outline-variant/70 pt-4">
              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold">
                  Shipping Method Class
                </label>
                <select
                  value={form.shippingClass}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      shippingClass: e.target.value as ShippingClass,
                    }))
                  }
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 font-body text-[13px]"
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
              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold">
                  Weight (lbs, optional)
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
                  className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13px]"
                />
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Mobile Sticky Bottom Save Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant bg-surface/95 p-3 backdrop-blur-md lg:hidden">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 font-body text-[14px] font-semibold text-on-primary shadow-sm active:scale-[0.98] disabled:opacity-60"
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
                ? "Publish Product"
                : "Save Changes"}
          </span>
        </button>
      </div>
    </form>
  );
}
