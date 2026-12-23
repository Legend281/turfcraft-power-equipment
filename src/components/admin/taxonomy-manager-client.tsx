"use client";

import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  CheckCircle2,
  Search,
  Star,
  Eye,
  EyeOff,
  ExternalLink,
  Upload,
  X,
  ChevronDown,
  Globe,
  Tags,
  FolderTree,
  Sparkles,
  Check,
} from "lucide-react";
import { slugify } from "@/lib/utils";
import type { Database } from "@/types/database";

type BrandRow = Database["public"]["Tables"]["brands"]["Row"];
type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];

interface TaxonomyManagerClientProps {
  initialBrands: BrandRow[];
  initialCategories: CategoryRow[];
  brandProductCounts: Record<string, number>;
  categoryProductCounts: Record<string, number>;
}

const MOWER_CAT_SLUGS = new Set([
  "zero-turn-riding",
  "zero-turn-mowers",
  "riding-mowers",
  "walk-behind-mowers",
  "used-equipment",
  "lawn-mowers",
]);

function isMowerCategorySlug(slug: string) {
  const s = slug.toLowerCase();
  return MOWER_CAT_SLUGS.has(s) || (s.includes("mower") && !s.includes("part"));
}

function getInitials(label: string) {
  return label
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

export function TaxonomyManagerClient({
  initialBrands,
  initialCategories,
  brandProductCounts,
  categoryProductCounts,
}: TaxonomyManagerClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"brands" | "categories">("brands");
  const [brands, setBrands] = useState(initialBrands);
  const [categories, setCategories] = useState(initialCategories);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "featured" | "hidden"
  >("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Slide-over Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerKind, setDrawerKind] = useState<"brand" | "category">("brand");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugLocked, setSlugLocked] = useState(false);
  const [parentId, setParentId] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);
  const [seoOpen, setSeoOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const openCreateDrawer = (kind: "brand" | "category") => {
    setDrawerKind(kind);
    setEditingId(null);
    setName("");
    setSlug("");
    setSlugLocked(false);
    setParentId("");
    setDescription("");
    setImageUrl("");
    setSeoTitle("");
    setSeoDescription("");
    setIsFeatured(false);
    setIsActive(true);
    setSortOrder(
      kind === "brand" ? brands.length + 1 : categories.length + 1
    );
    setSeoOpen(false);
    setError(null);
    setDrawerOpen(true);
  };

  const openEditBrand = (b: BrandRow) => {
    setDrawerKind("brand");
    setEditingId(b.id);
    setName(b.name);
    setSlug(b.slug);
    setSlugLocked(true);
    setParentId("");
    setDescription(b.description ?? "");
    setImageUrl(b.logo_url ?? "");
    setSeoTitle(b.seo_title ?? "");
    setSeoDescription(b.seo_description ?? "");
    setIsFeatured(b.is_featured);
    setIsActive(b.is_active);
    setSortOrder(b.sort_order);
    setSeoOpen(false);
    setError(null);
    setDrawerOpen(true);
  };

  const openEditCategory = (c: CategoryRow) => {
    setDrawerKind("category");
    setEditingId(c.id);
    setName(c.name);
    setSlug(c.slug);
    setSlugLocked(true);
    setParentId(c.parent_id ?? "");
    setDescription(c.description ?? "");
    setImageUrl(c.image_url ?? "");
    setSeoTitle(c.seo_title ?? "");
    setSeoDescription(c.seo_description ?? "");
    setIsFeatured(c.is_featured);
    setIsActive(c.is_active);
    setSortOrder(c.sort_order);
    setSeoOpen(false);
    setError(null);
    setDrawerOpen(true);
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", drawerKind === "brand" ? "brands" : "categories");
      fd.append("altText", name || file.name);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? "Upload failed.");
      }
      setImageUrl(json.url as string);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload =
      drawerKind === "brand"
        ? {
            kind: "brand" as const,
            id: editingId ?? undefined,
            name,
            slug: slug || slugify(name),
            logoUrl: imageUrl.trim() || null,
            description: description.trim() || null,
            isFeatured,
            isActive,
            sortOrder: Number(sortOrder) || 0,
            seoTitle: seoTitle.trim() || null,
            seoDescription: seoDescription.trim() || null,
          }
        : {
            kind: "category" as const,
            id: editingId ?? undefined,
            parentId: parentId || null,
            name,
            slug: slug || slugify(name),
            imageUrl: imageUrl.trim() || null,
            description: description.trim() || null,
            isFeatured,
            isActive,
            sortOrder: Number(sortOrder) || 0,
            seoTitle: seoTitle.trim() || null,
            seoDescription: seoDescription.trim() || null,
          };

    try {
      const res = await fetch("/api/admin/taxonomy", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to save.");
        return;
      }

      if (drawerKind === "brand") {
        const saved = json.item as BrandRow;
        setBrands((prev) =>
          editingId
            ? prev.map((b) => (b.id === saved.id ? saved : b))
            : [...prev, saved].sort(
                (a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)
              )
        );
        setTab("brands");
      } else {
        const saved = json.item as CategoryRow;
        setCategories((prev) =>
          editingId
            ? prev.map((c) => (c.id === saved.id ? saved : c))
            : [...prev, saved].sort(
                (a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)
              )
        );
        setTab("categories");
      }

      setDrawerOpen(false);
      showToast(
        `${drawerKind === "brand" ? "Brand" : "Category"} "${name}" ${
          editingId ? "updated" : "added"
        } and synced live.`
      );
      router.refresh();
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggle = async (
    kind: "brand" | "category",
    id: string,
    label: string,
    patch: { isActive?: boolean; isFeatured?: boolean }
  ) => {
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/taxonomy", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, id, ...patch }),
      });
      const json = await res.json();
      if (res.ok && json.item) {
        if (kind === "brand") {
          const updated = json.item as BrandRow;
          setBrands((prev) => prev.map((b) => (b.id === id ? updated : b)));
        } else {
          const updated = json.item as CategoryRow;
          setCategories((prev) => prev.map((c) => (c.id === id ? updated : c)));
        }
        if (patch.isActive !== undefined) {
          showToast(
            `${label} is now ${patch.isActive ? "visible on storefront" : "hidden"}.`
          );
        } else if (patch.isFeatured !== undefined) {
          showToast(
            `${label} ${
              patch.isFeatured ? "marked as Featured" : "removed from Featured"
            }.`
          );
        }
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (
    kind: "brand" | "category",
    id: string,
    label: string
  ) => {
    if (
      !window.confirm(
        `Delete ${kind} "${label}"? Linked products stay intact with this field cleared.`
      )
    ) {
      return;
    }
    setBusyId(id);
    try {
      const res = await fetch(
        `/api/admin/taxonomy?kind=${kind}&id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error ?? "Delete failed.");
        return;
      }
      if (kind === "brand") {
        setBrands((prev) => prev.filter((b) => b.id !== id));
      } else {
        setCategories((prev) => prev.filter((c) => c.id !== id));
      }
      if (editingId === id) setDrawerOpen(false);
      showToast(`Deleted ${kind} "${label}".`);
      router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const catNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  // KPI summary stats
  const activeBrandsCount = brands.filter((b) => b.is_active).length;
  const featuredBrandsCount = brands.filter((b) => b.is_featured).length;
  const activeCategoriesCount = categories.filter((c) => c.is_active).length;
  const mowerCategoriesCount = categories.filter((c) =>
    isMowerCategorySlug(c.slug)
  ).length;

  // Filtered lists
  const filteredBrands = useMemo(() => {
    const q = query.trim().toLowerCase();
    return brands.filter((b) => {
      if (statusFilter === "active" && !b.is_active) return false;
      if (statusFilter === "hidden" && b.is_active) return false;
      if (statusFilter === "featured" && !b.is_featured) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.slug.toLowerCase().includes(q) ||
        (b.description?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [brands, query, statusFilter]);

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories.filter((c) => {
      if (statusFilter === "active" && !c.is_active) return false;
      if (statusFilter === "hidden" && c.is_active) return false;
      if (statusFilter === "featured" && !c.is_featured) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        (c.description?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [categories, query, statusFilter]);

  const activeListCount =
    tab === "brands" ? filteredBrands.length : filteredCategories.length;

  return (
    <div className="flex flex-col gap-5">
      {/* Clean Page Header */}
      <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-headline text-[24px] font-bold tracking-[-0.02em] text-on-surface sm:text-[28px]">
            Brands &amp; Categories
          </h1>
          <p className="mt-1 font-body text-[13.5px] text-on-surface-variant">
            Manage mower manufacturers and product categories synced directly to your storefront directories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/brands"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3.5 py-2 font-body text-[13px] font-semibold text-on-surface shadow-xs hover:bg-surface-container"
          >
            <ExternalLink className="h-3.5 w-3.5 text-on-surface-variant" />
            <span>Brand Directory</span>
          </Link>
          <button
            type="button"
            onClick={() =>
              openCreateDrawer(tab === "brands" ? "brand" : "category")
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-body text-[13px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.97]"
          >
            <Plus className="h-4 w-4" />
            <span>Add {tab === "brands" ? "Brand" : "Category"}</span>
          </button>
        </div>
      </div>

      {/* Live Feedback Toast */}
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
          onClick={() => {
            setTab("brands");
            setStatusFilter("all");
          }}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            tab === "brands" && statusFilter !== "featured"
              ? "border-primary/50 ring-1 ring-primary/15"
              : "border-outline-variant/90 hover:border-primary/35"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Brands Listed
            </span>
            <Tags className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {brands.length}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            {activeBrandsCount} live on storefront
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab("brands");
            setStatusFilter("featured");
          }}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            tab === "brands" && statusFilter === "featured"
              ? "border-amber-500 ring-1 ring-amber-400/30"
              : "border-outline-variant/90 hover:border-amber-400"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Featured Brands
            </span>
            <Sparkles className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {featuredBrandsCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Highlighted on homepage
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab("categories");
            setStatusFilter("all");
          }}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            tab === "categories"
              ? "border-primary/50 ring-1 ring-primary/15"
              : "border-outline-variant/90 hover:border-primary/35"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Categories
            </span>
            <FolderTree className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {categories.length}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            {activeCategoriesCount} active categories
          </p>
        </button>

        <div className="flex flex-col justify-between rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Department Split
            </span>
            <Check className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {mowerCategoriesCount} / {categories.length - mowerCategoriesCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Mower cats · Parts &amp; acc. cats
          </p>
        </div>
      </div>

      {/* Band 2: Segmented Switcher + Search & Filter Bar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-outline-variant/90 bg-surface p-1 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
            <button
              type="button"
              onClick={() => setTab("brands")}
              className={`inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 font-body text-[13px] font-semibold transition-colors ${
                tab === "brands"
                  ? "bg-primary text-white shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Tags className="h-3.5 w-3.5" />
              Brands
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                  tab === "brands"
                    ? "bg-white/20 text-white"
                    : "bg-surface-container text-on-surface-variant"
                }`}
              >
                {brands.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTab("categories")}
              className={`inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 font-body text-[13px] font-semibold transition-colors ${
                tab === "categories"
                  ? "bg-primary text-white shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <FolderTree className="h-3.5 w-3.5" />
              Categories
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                  tab === "categories"
                    ? "bg-white/20 text-white"
                    : "bg-surface-container text-on-surface-variant"
                }`}
              >
                {categories.length}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["all", "All"],
                ["active", "Active"],
                ["featured", "Featured"],
                ["hidden", "Hidden"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`rounded-lg px-3 py-1.5 font-body text-[12.5px] font-semibold transition-colors ${
                  statusFilter === key
                    ? "bg-charcoal text-white"
                    : "border border-outline-variant/90 bg-surface text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-outline-variant/90 bg-surface p-3.5 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === "brands"
                  ? "Search brands by name or slug..."
                  : "Search categories by name or slug..."
              }
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-[13.5px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </div>
          <span className="hidden font-mono text-[12px] text-on-surface-variant sm:inline">
            Showing {activeListCount}{" "}
            {tab === "brands" ? "brands" : "categories"}
          </span>
        </div>
      </div>

      {/* Band 3: Directory List (Zero-Scroll Mobile Cards + Desktop Crisp Table) */}
      {activeListCount === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-outline-variant/90 bg-surface px-6 py-14 text-center">
          <Tags className="h-8 w-8 text-on-surface-variant/40" />
          <p className="mt-3 font-headline text-[16px] font-semibold text-on-surface">
            No {tab} match your filter
          </p>
          <p className="mt-1 font-body text-[13px] text-on-surface-variant">
            Clear your search or add a new {tab === "brands" ? "brand" : "category"}.
          </p>
          <div className="mt-4 flex gap-2">
            {(query || statusFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setStatusFilter("all");
                }}
                className="rounded-lg border border-outline-variant px-3.5 py-2 font-body text-[12.5px] font-semibold text-on-surface hover:bg-surface-container"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                openCreateDrawer(tab === "brands" ? "brand" : "category")
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-body text-[12.5px] font-semibold text-on-primary hover:bg-secondary"
            >
              <Plus className="h-4 w-4" />
              Add {tab === "brands" ? "Brand" : "Category"}
            </button>
          </div>
        </div>
      ) : tab === "brands" ? (
        <>
          {/* Mobile Brand Cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {filteredBrands.map((b) => {
              const count = brandProductCounts[b.id] ?? 0;
              const busy = busyId === b.id;
              return (
                <div
                  key={b.id}
                  className="flex flex-col gap-3 rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)]"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-outline-variant/80 bg-surface-container-low">
                      {b.logo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={b.logo_url}
                          alt={b.name}
                          className="h-full w-full object-contain p-1"
                        />
                      ) : (
                        <span className="font-headline text-[14px] font-bold text-primary">
                          {getInitials(b.name)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="truncate font-body text-[14.5px] font-semibold text-on-surface">
                          {b.name}
                        </h3>
                        {b.is_featured && (
                          <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500" />
                        )}
                      </div>
                      <p className="font-mono text-[11px] text-on-surface-variant">
                        /brands/{b.slug} · {count}{" "}
                        {count === 1 ? "product" : "products"}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleQuickToggle("brand", b.id, b.name, {
                          isActive: !b.is_active,
                        })
                      }
                      className={`rounded-full px-2.5 py-1 font-body text-[11px] font-semibold ${
                        b.is_active
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-surface-container text-on-surface-variant"
                      }`}
                    >
                      {b.is_active ? "Active" : "Hidden"}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-outline-variant/70 pt-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          handleQuickToggle("brand", b.id, b.name, {
                            isFeatured: !b.is_featured,
                          })
                        }
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-body text-[12px] font-semibold ${
                          b.is_featured
                            ? "border-amber-300 bg-amber-50 text-amber-900"
                            : "border-outline-variant bg-surface text-on-surface-variant"
                        }`}
                      >
                        <Star
                          className={`h-3.5 w-3.5 ${
                            b.is_featured ? "fill-amber-400 text-amber-500" : ""
                          }`}
                        />
                        Featured
                      </button>
                      <Link
                        href={`/brands/${b.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:text-primary"
                        aria-label={`View ${b.name} storefront page`}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditBrand(b)}
                        className="inline-flex items-center gap-1 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12px] font-semibold text-on-surface"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDelete("brand", b.id, b.name)}
                        aria-label={`Delete ${b.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:border-error/40 hover:bg-error-container hover:text-error"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Brands Table */}
          <div className="hidden overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left font-body text-[13.5px]">
                <thead className="border-b border-outline-variant/80 bg-surface-container-low/70 text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  <tr>
                    <th className="px-4 py-3">Manufacturer / Brand</th>
                    <th className="px-4 py-3 text-right">Products</th>
                    <th className="px-4 py-3">Visibility</th>
                    <th className="px-4 py-3 text-center">Featured</th>
                    <th className="px-4 py-3 text-right">Order</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/70">
                  {filteredBrands.map((b) => {
                    const count = brandProductCounts[b.id] ?? 0;
                    const busy = busyId === b.id;
                    return (
                      <tr
                        key={b.id}
                        className="transition-colors hover:bg-surface-container-low/60"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-outline-variant/80 bg-surface-container-low">
                              {b.logo_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={b.logo_url}
                                  alt={b.name}
                                  className="h-full w-full object-contain p-1"
                                />
                              ) : (
                                <span className="font-headline text-[12.5px] font-bold text-primary">
                                  {getInitials(b.name)}
                                </span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-on-surface">
                                {b.name}
                              </div>
                              <div className="font-mono text-[11px] text-on-surface-variant">
                                /brands/{b.slug}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/admin/products?q=${encodeURIComponent(b.name)}`}
                            className="inline-flex rounded-md bg-surface-container px-2 py-0.5 font-mono text-[12px] font-semibold tabular-nums text-on-surface hover:bg-primary-container hover:text-on-primary-container"
                          >
                            {count}
                          </Link>
                        </td>

                        <td className="px-4 py-3">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleQuickToggle("brand", b.id, b.name, {
                                isActive: !b.is_active,
                              })
                            }
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-body text-[11.5px] font-semibold transition-colors disabled:opacity-50 ${
                              b.is_active
                                ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                                : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                            }`}
                          >
                            {b.is_active ? (
                              <Eye className="h-3 w-3" />
                            ) : (
                              <EyeOff className="h-3 w-3" />
                            )}
                            {b.is_active ? "Active" : "Hidden"}
                          </button>
                        </td>

                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleQuickToggle("brand", b.id, b.name, {
                                isFeatured: !b.is_featured,
                              })
                            }
                            aria-label={
                              b.is_featured
                                ? `Remove ${b.name} from featured`
                                : `Mark ${b.name} as featured`
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-surface-container disabled:opacity-40"
                          >
                            <Star
                              className={`h-4 w-4 ${
                                b.is_featured
                                  ? "fill-amber-400 text-amber-500"
                                  : "text-on-surface-variant/40 hover:text-amber-500"
                              }`}
                            />
                          </button>
                        </td>

                        <td className="px-4 py-3 text-right font-mono text-[12px] tabular-nums text-on-surface-variant">
                          {b.sort_order}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1.5">
                            <Link
                              href={`/brands/${b.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`View ${b.name} on storefront`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-primary"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => openEditBrand(b)}
                              aria-label={`Edit ${b.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-primary"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleDelete("brand", b.id, b.name)
                              }
                              aria-label={`Delete ${b.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:border-error/40 hover:bg-error-container hover:text-error disabled:opacity-40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Mobile Category Cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {filteredCategories.map((c) => {
              const count = categoryProductCounts[c.id] ?? 0;
              const mowerCat = isMowerCategorySlug(c.slug);
              const busy = busyId === c.id;
              return (
                <div
                  key={c.id}
                  className="flex flex-col gap-3 rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-md px-1.5 py-0.5 font-body text-[10.5px] font-semibold ${
                            mowerCat
                              ? "bg-primary-container/80 text-on-primary-container"
                              : "bg-emerald-50 text-emerald-800 border border-emerald-200/70"
                          }`}
                        >
                          {mowerCat ? "Mowers Dept" : "Parts & Acc."}
                        </span>
                        {c.parent_id && (
                          <span className="rounded-md bg-surface-container px-1.5 py-0.5 font-body text-[10.5px] text-on-surface-variant">
                            Sub of {catNameById.get(c.parent_id) ?? "Parent"}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 font-body text-[14.5px] font-semibold text-on-surface">
                        {c.name}
                      </h3>
                      <p className="font-mono text-[11px] text-on-surface-variant">
                        /categories/{c.slug} · {count}{" "}
                        {count === 1 ? "product" : "products"}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleQuickToggle("category", c.id, c.name, {
                          isActive: !c.is_active,
                        })
                      }
                      className={`rounded-full px-2.5 py-1 font-body text-[11px] font-semibold ${
                        c.is_active
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-surface-container text-on-surface-variant"
                      }`}
                    >
                      {c.is_active ? "Active" : "Hidden"}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-outline-variant/70 pt-3">
                    <Link
                      href={`/categories/${c.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-body text-[12px] font-semibold text-primary hover:underline"
                    >
                      View Live
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditCategory(c)}
                        className="inline-flex items-center gap-1 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12px] font-semibold text-on-surface"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDelete("category", c.id, c.name)}
                        aria-label={`Delete ${c.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:border-error/40 hover:bg-error-container hover:text-error"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Categories Table */}
          <div className="hidden overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left font-body text-[13.5px]">
                <thead className="border-b border-outline-variant/80 bg-surface-container-low/70 text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  <tr>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Storefront Group</th>
                    <th className="px-4 py-3">Parent</th>
                    <th className="px-4 py-3 text-right">Products</th>
                    <th className="px-4 py-3">Visibility</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/70">
                  {filteredCategories.map((c) => {
                    const count = categoryProductCounts[c.id] ?? 0;
                    const mowerCat = isMowerCategorySlug(c.slug);
                    const busy = busyId === c.id;
                    return (
                      <tr
                        key={c.id}
                        className="transition-colors hover:bg-surface-container-low/60"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-outline-variant/80 bg-surface-container-low">
                              {c.image_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={c.image_url}
                                  alt={c.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <FolderTree className="h-4 w-4 text-primary/70" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-on-surface">
                                {c.name}
                              </div>
                              <div className="font-mono text-[11px] text-on-surface-variant">
                                /categories/{c.slug}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex whitespace-nowrap rounded-md px-2 py-0.5 font-body text-[11.5px] font-semibold ${
                              mowerCat
                                ? "bg-primary-container/80 text-on-primary-container"
                                : "bg-emerald-50 text-emerald-800 border border-emerald-200/70"
                            }`}
                          >
                            {mowerCat ? "Mowers Dept" : "Parts & Accessories"}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-[13px] text-on-surface-variant">
                          {c.parent_id
                            ? catNameById.get(c.parent_id) ?? "—"
                            : "Top-Level"}
                        </td>

                        <td className="px-4 py-3 text-right">
                          <span className="inline-flex rounded-md bg-surface-container px-2 py-0.5 font-mono text-[12px] font-semibold tabular-nums text-on-surface">
                            {count}
                          </span>
                        </td>

                        <td className="px-4 py-3">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleQuickToggle("category", c.id, c.name, {
                                isActive: !c.is_active,
                              })
                            }
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-body text-[11.5px] font-semibold transition-colors disabled:opacity-50 ${
                              c.is_active
                                ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                                : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                            }`}
                          >
                            {c.is_active ? (
                              <Eye className="h-3 w-3" />
                            ) : (
                              <EyeOff className="h-3 w-3" />
                            )}
                            {c.is_active ? "Active" : "Hidden"}
                          </button>
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1.5">
                            <Link
                              href={`/categories/${c.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`View ${c.name} on storefront`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-primary"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => openEditCategory(c)}
                              aria-label={`Edit ${c.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-primary"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleDelete("category", c.id, c.name)
                              }
                              aria-label={`Delete ${c.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:border-error/40 hover:bg-error-container hover:text-error disabled:opacity-40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Slide-Over Add / Edit Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-charcoal/65 backdrop-blur-xs"
          onClick={() => setDrawerOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-lg flex-col bg-surface shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-outline-variant/80 px-5 py-4">
              <div>
                <h2 className="font-headline text-[18px] font-bold text-on-surface">
                  {editingId ? "Edit" : "Add"}{" "}
                  {drawerKind === "brand" ? "Brand" : "Category"}
                </h2>
                <p className="font-body text-[12px] text-on-surface-variant">
                  {drawerKind === "brand"
                    ? "Appears across New Mowers, Used Mowers, New Parts, Used Parts & Brand Directory"
                    : "Organizes products inside your storefront catalog & navigation"}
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

            {/* Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {error && (
                <div className="rounded-lg border border-error/30 bg-error-container px-4 py-3 font-body text-[12.5px] text-on-error-container">
                  {error}
                </div>
              )}

              {/* Direct Logo / Image Upload */}
              <div className="flex items-center gap-4 rounded-xl border border-outline-variant/80 bg-surface-container-low/60 p-3.5">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-outline-variant bg-surface">
                  {imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imageUrl}
                      alt={name || "Preview"}
                      className={`h-full w-full ${
                        drawerKind === "brand"
                          ? "object-contain p-1.5"
                          : "object-cover"
                      }`}
                    />
                  ) : (
                    <span className="font-headline text-[16px] font-bold text-primary/60">
                      {name ? getInitials(name) : "TC"}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-body text-[12.5px] font-semibold text-on-surface">
                      {drawerKind === "brand"
                        ? "Brand Logo (optional)"
                        : "Category Image (optional)"}
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 font-body text-[11.5px] font-semibold text-on-primary shadow-xs hover:bg-secondary">
                      {uploading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      <span>{uploading ? "Uploading..." : "Upload"}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml"
                        disabled={uploading}
                        onChange={handleImageUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Or paste image URL..."
                    className="w-full rounded-lg border border-outline-variant bg-surface px-2.5 py-1.5 font-mono text-[11.5px] text-on-surface-variant"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                  {drawerKind === "brand" ? "Brand Name *" : "Category Name *"}
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!slugLocked) setSlug(slugify(e.target.value));
                  }}
                  placeholder={
                    drawerKind === "brand"
                      ? "e.g. Bad Boy Mowers"
                      : "e.g. Zero-Turn Mowers"
                  }
                  className="w-full rounded-lg border border-outline-variant px-3.5 py-2.5 font-body text-[14px] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                />
              </div>

              {drawerKind === "category" && (
                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    Parent Category (optional)
                  </label>
                  <select
                    value={parentId}
                    onChange={(e) => setParentId(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2.5 font-body text-[13.5px]"
                  >
                    <option value="">None (Top-Level Category)</option>
                    {categories
                      .filter((c) => c.id !== editingId)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    drawerKind === "brand"
                      ? "Short overview shown at the top of the brand landing page..."
                      : "Short description shown on the category page..."
                  }
                  className="w-full rounded-lg border border-outline-variant px-3.5 py-2 font-body text-[13.5px]"
                />
              </div>

              {/* Visibility & Ordering */}
              <div className="grid grid-cols-2 gap-3.5 rounded-xl border border-outline-variant/80 bg-surface-container-low/50 p-4">
                <div className="flex flex-col gap-2.5">
                  <label className="flex cursor-pointer items-center gap-2 font-body text-[13px] font-medium text-on-surface">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="rounded border-outline text-primary"
                    />
                    Active on storefront
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 font-body text-[13px] font-medium text-on-surface">
                    <input
                      type="checkbox"
                      checked={isFeatured}
                      onChange={(e) => setIsFeatured(e.target.checked)}
                      className="rounded border-outline text-primary"
                    />
                    Featured highlight
                  </label>
                </div>

                <div>
                  <label className="mb-1 block font-body text-[12px] font-semibold text-on-surface">
                    Display Sort Order
                  </label>
                  <input
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 font-mono text-[13px]"
                  />
                </div>
              </div>

              {/* Collapsible SEO & URL Slug Accordion */}
              <div className="overflow-hidden rounded-xl border border-outline-variant/90 bg-surface">
                <button
                  type="button"
                  onClick={() => setSeoOpen((o) => !o)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-surface-container-low/60"
                >
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-primary" />
                    <div>
                      <span className="block font-body text-[13px] font-semibold text-on-surface">
                        SEO &amp; URL Slug
                      </span>
                      <span className="font-mono text-[11px] text-on-surface-variant">
                        /{drawerKind === "brand" ? "brands" : "categories"}/
                        {slug || "auto-generated"}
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
                  <div className="space-y-3 border-t border-outline-variant/80 p-4">
                    <div>
                      <label className="mb-1 block font-body text-[12px] font-semibold">
                        URL Slug *
                      </label>
                      <input
                        required
                        type="text"
                        value={slug}
                        onChange={(e) => {
                          setSlugLocked(true);
                          setSlug(e.target.value);
                        }}
                        className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[12.5px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-body text-[12px] font-semibold">
                        SEO Title
                      </label>
                      <input
                        type="text"
                        maxLength={160}
                        value={seoTitle}
                        onChange={(e) => setSeoTitle(e.target.value)}
                        placeholder={`Defaults to ${name || "Name"} | TurfCraft Power Equipment`}
                        className="w-full rounded-lg border border-outline-variant px-3 py-2 font-body text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-body text-[12px] font-semibold">
                        SEO Meta Description
                      </label>
                      <textarea
                        rows={2}
                        maxLength={320}
                        value={seoDescription}
                        onChange={(e) => setSeoDescription(e.target.value)}
                        className="w-full rounded-lg border border-outline-variant px-3 py-2 font-body text-[13px]"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Sticky Footer */}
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
                  {editingId ? "Save Changes" : `Create ${drawerKind === "brand" ? "Brand" : "Category"}`}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
