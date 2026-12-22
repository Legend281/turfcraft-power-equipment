"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Loader2, CheckCircle2 } from "lucide-react";
import { slugify } from "@/lib/utils";
import type { Database } from "@/types/database";

type BrandRow = Database["public"]["Tables"]["brands"]["Row"];
type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];

interface TaxonomyManagerClientProps {
  initialBrands: BrandRow[];
  initialCategories: CategoryRow[];
}

export function TaxonomyManagerClient({
  initialBrands,
  initialCategories,
}: TaxonomyManagerClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"brands" | "categories">("brands");
  const [brands, setBrands] = useState(initialBrands);
  const [categories, setCategories] = useState(initialCategories);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [parentId, setParentId] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setParentId("");
    setDescription("");
    setImageUrl("");
    setSeoTitle("");
    setSeoDescription("");
    setIsFeatured(false);
    setIsActive(true);
    setSortOrder(0);
    setError(null);
  };

  const editBrand = (b: BrandRow) => {
    setTab("brands");
    setEditingId(b.id);
    setName(b.name);
    setSlug(b.slug);
    setDescription(b.description ?? "");
    setImageUrl(b.logo_url ?? "");
    setSeoTitle(b.seo_title ?? "");
    setSeoDescription(b.seo_description ?? "");
    setIsFeatured(b.is_featured);
    setIsActive(b.is_active);
    setSortOrder(b.sort_order);
    setError(null);
    setNotice(null);
  };

  const editCategory = (c: CategoryRow) => {
    setTab("categories");
    setEditingId(c.id);
    setName(c.name);
    setSlug(c.slug);
    setParentId(c.parent_id ?? "");
    setDescription(c.description ?? "");
    setImageUrl(c.image_url ?? "");
    setSeoTitle(c.seo_title ?? "");
    setSeoDescription(c.seo_description ?? "");
    setIsFeatured(c.is_featured);
    setIsActive(c.is_active);
    setSortOrder(c.sort_order);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    const payload =
      tab === "brands"
        ? {
            kind: "brand" as const,
            id: editingId ?? undefined,
            name,
            slug: slug || slugify(name),
            logoUrl: imageUrl || null,
            description: description || null,
            isFeatured,
            isActive,
            sortOrder: Number(sortOrder) || 0,
            seoTitle: seoTitle || null,
            seoDescription: seoDescription || null,
          }
        : {
            kind: "category" as const,
            id: editingId ?? undefined,
            parentId: parentId || null,
            name,
            slug: slug || slugify(name),
            imageUrl: imageUrl || null,
            description: description || null,
            isFeatured,
            isActive,
            sortOrder: Number(sortOrder) || 0,
            seoTitle: seoTitle || null,
            seoDescription: seoDescription || null,
          };

    try {
      const res = await fetch("/api/admin/taxonomy", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to save item.");
        return;
      }

      if (tab === "brands") {
        const saved = json.item as BrandRow;
        setBrands((prev) =>
          editingId
            ? prev.map((b) => (b.id === saved.id ? saved : b))
            : [...prev, saved].sort((a, b) => a.name.localeCompare(b.name))
        );
      } else {
        const saved = json.item as CategoryRow;
        setCategories((prev) =>
          editingId
            ? prev.map((c) => (c.id === saved.id ? saved : c))
            : [...prev, saved]
        );
      }

      setNotice(
        `${tab === "brands" ? "Brand" : "Category"} "${name}" saved.`
      );
      resetForm();
      router.refresh();
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (kind: "brand" | "category", id: string, label: string) => {
    if (
      !window.confirm(
        `Delete ${kind} "${label}"? Linked products will keep their data with this field cleared.`
      )
    ) {
      return;
    }
    const res = await fetch(
      `/api/admin/taxonomy?kind=${kind}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    const json = await res.json();
    if (!res.ok) {
      setError(json.error ?? "Delete failed.");
      return;
    }
    if (kind === "brand") {
      setBrands((prev) => prev.filter((b) => b.id !== id));
    } else {
      setCategories((prev) => prev.filter((c) => c.id !== id));
    }
    if (editingId === id) resetForm();
    router.refresh();
  };

  const catNameById = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="font-label text-label-sm uppercase tracking-wider text-primary">
            Catalog Structure
          </span>
          <h1 className="mt-0.5 font-headline text-headline-lg text-on-surface">
            Brands &amp; Categories
          </h1>
        </div>
        <div className="flex items-center gap-1 rounded border border-outline-variant bg-surface p-1 self-start">
          <button
            type="button"
            onClick={() => {
              setTab("brands");
              resetForm();
            }}
            className={`rounded-sm px-4 py-1.5 font-label text-label-md ${
              tab === "brands"
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            Brands ({brands.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("categories");
              resetForm();
            }}
            className={`rounded-sm px-4 py-1.5 font-label text-label-md ${
              tab === "categories"
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            Categories ({categories.length})
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded border border-error/30 bg-error-container px-4 py-3 font-body text-body-sm text-on-error-container">
          {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded border border-primary/30 bg-primary-container px-4 py-3 font-body text-body-sm text-on-primary-container">
          <CheckCircle2 className="h-4 w-4" />
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Form Panel */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded border border-outline-variant bg-surface p-6 xl:col-span-4 xl:self-start"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">
              {editingId ? "Edit" : "Add"}{" "}
              {tab === "brands" ? "Brand" : "Category"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="font-label text-label-sm text-primary hover:underline"
              >
                + New
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block font-label text-label-sm">
              Name *
            </label>
            <input
              required
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editingId) setSlug(slugify(e.target.value));
              }}
              placeholder={
                tab === "brands" ? "e.g. Bad Boy Mowers" : "e.g. Zero-Turn Mowers"
              }
              className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-label text-label-sm">
              URL Slug *
            </label>
            <input
              required
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
            />
          </div>

          {tab === "categories" && (
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Parent Category (for Subcategories)
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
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
            <label className="mb-1 block font-label text-label-sm">
              {tab === "brands" ? "Logo Image URL" : "Category Image URL"}
            </label>
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="/images/..."
              className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-label text-label-sm">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-label text-label-sm">
              SEO Title
            </label>
            <input
              type="text"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-label text-label-sm">
              SEO Meta Description
            </label>
            <textarea
              rows={2}
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className="w-full rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Sort Order
              </label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
              />
            </div>
            <div className="flex flex-col justify-end gap-1.5">
              <label className="flex items-center gap-2 font-body text-body-sm">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-outline text-primary"
                />
                Active on site
              </label>
              <label className="flex items-center gap-2 font-body text-body-sm">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="rounded border-outline text-primary"
                />
                Featured
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded bg-primary px-4 py-2.5 font-label text-label-md text-on-primary hover:bg-secondary disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            {editingId ? "Update" : "Create"}{" "}
            {tab === "brands" ? "Brand" : "Category"}
          </button>
        </form>

        {/* Directory Table */}
        <div className="overflow-hidden rounded border border-outline-variant bg-surface xl:col-span-8">
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-body-sm">
              <thead className="border-b border-outline-variant bg-surface-container-low font-label text-[11px] uppercase text-on-surface-variant">
                <tr>
                  <th className="px-4 py-3">Name &amp; Slug</th>
                  {tab === "categories" && <th className="px-4 py-3">Parent</th>}
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Order</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {tab === "brands"
                  ? brands.map((b) => (
                      <tr key={b.id} className="hover:bg-surface-container-low">
                        <td className="px-4 py-3">
                          <div className="font-title text-title-sm text-on-surface">
                            {b.name}
                          </div>
                          <div className="font-mono text-[11px] text-on-surface-variant">
                            /{b.slug}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded px-2 py-0.5 font-label text-[11px] uppercase ${
                              b.is_active
                                ? "bg-primary-container text-on-primary-container"
                                : "bg-surface-container text-on-surface-variant"
                            }`}
                          >
                            {b.is_active ? "Active" : "Hidden"}
                          </span>
                          {b.is_featured && (
                            <span className="ml-1.5 rounded bg-accent-container px-2 py-0.5 font-label text-[11px] uppercase text-on-accent-container">
                              Featured
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-mono-sm text-on-surface-variant">
                          {b.sort_order}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => editBrand(b)}
                              aria-label={`Edit ${b.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant hover:bg-surface-container hover:text-primary"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete("brand", b.id, b.name)}
                              aria-label={`Delete ${b.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant hover:border-error/40 hover:bg-error-container hover:text-error"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  : categories.map((c) => (
                      <tr key={c.id} className="hover:bg-surface-container-low">
                        <td className="px-4 py-3">
                          <div className="font-title text-title-sm text-on-surface">
                            {c.name}
                          </div>
                          <div className="font-mono text-[11px] text-on-surface-variant">
                            /{c.slug}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-on-surface-variant">
                          {c.parent_id ? catNameById.get(c.parent_id) ?? "—" : "Top-Level"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded px-2 py-0.5 font-label text-[11px] uppercase ${
                              c.is_active
                                ? "bg-primary-container text-on-primary-container"
                                : "bg-surface-container text-on-surface-variant"
                            }`}
                          >
                            {c.is_active ? "Active" : "Hidden"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-mono-sm text-on-surface-variant">
                          {c.sort_order}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => editCategory(c)}
                              aria-label={`Edit ${c.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant hover:bg-surface-container hover:text-primary"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleDelete("category", c.id, c.name)
                              }
                              aria-label={`Delete ${c.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant hover:border-error/40 hover:bg-error-container hover:text-error"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
