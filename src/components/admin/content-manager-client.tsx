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
  BookOpen,
  ExternalLink,
  Upload,
  X,
  ChevronDown,
  Globe,
  Eye,
  EyeOff,
  FileText,
} from "lucide-react";
import { slugify } from "@/lib/utils";
import type { ContentStatus, Database } from "@/types/database";

type BlogRow = Database["public"]["Tables"]["blog_posts"]["Row"];

interface ContentManagerClientProps {
  initialPosts: BlogRow[];
}

const GUIDE_CATEGORIES = [
  "Maintenance Guides",
  "Engine Swaps & Sizing",
  "Deck & Belt Care",
  "Buying Guides",
  "Seasonal Prep",
];

export function ContentManagerClient({
  initialPosts,
}: ContentManagerClientProps) {
  const router = useRouter();
  const [posts, setPosts] = useState(initialPosts);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ContentStatus>(
    "all"
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Slide-over Guide Editor Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugLocked, setSlugLocked] = useState(false);
  const [category, setCategory] = useState("Maintenance Guides");
  const [excerpt, setExcerpt] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState(
    "/images/banners/parts-hero-deck-rebuild.jpg"
  );
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<ContentStatus>("published");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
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

  const openCreateDrawer = () => {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setSlugLocked(false);
    setCategory("Maintenance Guides");
    setExcerpt("");
    setCoverImageUrl("/images/banners/parts-hero-deck-rebuild.jpg");
    setBody("");
    setStatus("published");
    setSeoTitle("");
    setSeoDescription("");
    setSeoOpen(false);
    setError(null);
    setDrawerOpen(true);
  };

  const openEditDrawer = (p: BlogRow) => {
    setEditingId(p.id);
    setTitle(p.title);
    setSlug(p.slug);
    setSlugLocked(true);
    setCategory(p.category);
    setExcerpt(p.excerpt ?? "");
    setCoverImageUrl(
      p.cover_image_url || "/images/banners/parts-hero-deck-rebuild.jpg"
    );
    setBody(p.content_md);
    setStatus(p.status);
    setSeoTitle(p.seo_title ?? "");
    setSeoDescription(p.seo_description ?? "");
    setSeoOpen(false);
    setError(null);
    setDrawerOpen(true);
  };

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "guides");
      fd.append("altText", title || file.name);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? "Upload failed.");
      }
      setCoverImageUrl(json.url as string);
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

    const payload = {
      kind: "blog_post" as const,
      id: editingId ?? undefined,
      title,
      slug: slug || slugify(title),
      excerpt: excerpt.trim() || null,
      contentMd: body,
      coverImageUrl:
        coverImageUrl.trim() || "/images/banners/parts-hero-deck-rebuild.jpg",
      category,
      status,
      seoTitle: seoTitle.trim() || null,
      seoDescription: seoDescription.trim() || null,
    };

    try {
      const res = await fetch("/api/admin/content", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to save guide.");
        return;
      }

      const saved = json.item as BlogRow;
      setPosts((prev) =>
        editingId
          ? prev.map((x) => (x.id === saved.id ? saved : x))
          : [saved, ...prev]
      );
      setDrawerOpen(false);
      showToast(
        editingId
          ? `Guide "${saved.title}" updated.`
          : `Guide "${saved.title}" published to /guides.`
      );
      router.refresh();
    } catch {
      setError("Network error while saving guide.");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (p: BlogRow) => {
    const nextStatus: ContentStatus =
      p.status === "published" ? "draft" : "published";
    setBusyId(p.id);
    try {
      const res = await fetch("/api/admin/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "blog_post",
          id: p.id,
          status: nextStatus,
        }),
      });
      const json = await res.json();
      if (res.ok && json.item) {
        setPosts((prev) =>
          prev.map((row) => (row.id === p.id ? (json.item as BlogRow) : row))
        );
        showToast(
          nextStatus === "published"
            ? `"${p.title}" is now live on /guides.`
            : `"${p.title}" moved to Draft.`
        );
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (p: BlogRow) => {
    if (!window.confirm(`Delete guide "${p.title}" permanently?`)) return;
    setBusyId(p.id);
    try {
      const res = await fetch(
        `/api/admin/content?kind=blog_post&id=${encodeURIComponent(p.id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setPosts((prev) => prev.filter((x) => x.id !== p.id));
        if (editingId === p.id) setDrawerOpen(false);
        showToast(`Deleted guide "${p.title}".`);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  // KPI metrics
  const publishedCount = posts.filter((p) => p.status === "published").length;
  const draftCount = posts.filter((p) => p.status === "draft").length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.excerpt?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [posts, query, statusFilter]);

  return (
    <div className="flex flex-col gap-5">
      {/* Clean Page Header */}
      <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-headline text-[24px] font-bold tracking-[-0.02em] text-on-surface sm:text-[28px]">
            Guides
          </h1>
          <p className="mt-1 font-body text-[13.5px] text-on-surface-variant">
            Publish mower maintenance guides, engine swap checklists, and buying advice to bring organic Google traffic.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/guides"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3.5 py-2 font-body text-[13px] font-semibold text-on-surface shadow-xs hover:bg-surface-container"
          >
            <ExternalLink className="h-3.5 w-3.5 text-on-surface-variant" />
            <span>View Live Guides</span>
          </Link>
          <button
            type="button"
            onClick={openCreateDrawer}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-body text-[13px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.97]"
          >
            <Plus className="h-4 w-4" />
            <span>New Guide</span>
          </button>
        </div>
      </div>

      {/* Feedback Toast */}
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

      {/* Band 1: 3-Tile KPI Strip */}
      <div className="grid grid-cols-3 gap-3 lg:gap-4">
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] active:scale-[0.99] sm:p-5 ${
            statusFilter === "all"
              ? "border-primary/50 ring-1 ring-primary/15"
              : "border-outline-variant/90 hover:border-primary/35"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12px] font-medium text-on-surface-variant sm:text-[12.5px]">
              Total Guides
            </span>
            <BookOpen className="hidden h-4 w-4 text-primary sm:block" />
          </div>
          <p className="mt-2 font-headline text-[24px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {posts.length}
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter(
              statusFilter === "published" ? "all" : "published"
            )
          }
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] active:scale-[0.99] sm:p-5 ${
            statusFilter === "published"
              ? "border-emerald-500 ring-1 ring-emerald-400/30"
              : "border-outline-variant/90 hover:border-emerald-400"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12px] font-medium text-on-surface-variant sm:text-[12.5px]">
              Published
            </span>
            <Eye className="hidden h-4 w-4 text-emerald-600 sm:block" />
          </div>
          <p className="mt-2 font-headline text-[24px] font-bold leading-none tabular-nums text-emerald-700 sm:text-[30px]">
            {publishedCount}
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setStatusFilter(statusFilter === "draft" ? "all" : "draft")
          }
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] active:scale-[0.99] sm:p-5 ${
            statusFilter === "draft"
              ? "border-amber-500 ring-1 ring-amber-400/30"
              : "border-outline-variant/90 hover:border-amber-400"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12px] font-medium text-on-surface-variant sm:text-[12.5px]">
              Drafts
            </span>
            <FileText className="hidden h-4 w-4 text-amber-600 sm:block" />
          </div>
          <p className="mt-2 font-headline text-[24px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {draftCount}
          </p>
        </button>
      </div>

      {/* Band 2: Search & Filter Strip */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-outline-variant/90 bg-surface p-3.5 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:flex-row sm:items-center">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guides by title, category, or slug..."
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-[13.5px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["all", "All"],
              ["published", "Published"],
              ["draft", "Draft"],
              ["archived", "Archived"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`rounded-lg px-3 py-1.5 font-body text-[12.5px] font-semibold transition-colors ${
                statusFilter === key
                  ? "bg-charcoal text-white"
                  : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Band 3: Photo-First Guides Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-outline-variant/90 bg-surface px-6 py-16 text-center">
          <BookOpen className="h-9 w-9 text-on-surface-variant/35" />
          <p className="mt-3 font-headline text-[16px] font-semibold text-on-surface">
            {posts.length === 0
              ? "No custom guides published yet"
              : "No guides match your filter"}
          </p>
          <p className="mt-1 max-w-sm font-body text-[13px] text-on-surface-variant">
            Write helpful mower repair checklists, crankshaft sizing guides, or buying advice—they publish straight to /guides.
          </p>
          <button
            type="button"
            onClick={openCreateDrawer}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-body text-[12.5px] font-semibold text-on-primary hover:bg-secondary"
          >
            <Plus className="h-4 w-4" />
            New Guide
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => {
            const busy = busyId === p.id;
            const isPub = p.status === "published";
            return (
              <article
                key={p.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,box-shadow] duration-150 hover:border-primary/40 hover:shadow-sm"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-container">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      p.cover_image_url || "/images/banners/parts-hero-deck-rebuild.jpg"
                    }
                    alt={p.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20" />
                  <div className="absolute left-3 top-3 flex items-center gap-1.5">
                    <span className="rounded-md bg-charcoal/85 px-2 py-0.5 font-body text-[11px] font-semibold text-white backdrop-blur-xs">
                      {p.category}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 font-body text-[11px] font-semibold capitalize backdrop-blur-xs ${
                        isPub
                          ? "bg-emerald-600/90 text-white"
                          : "bg-amber-600/90 text-white"
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-2.5 p-4">
                  <div>
                    <h3 className="line-clamp-2 font-headline text-[16px] font-bold leading-snug text-on-surface">
                      {p.title}
                    </h3>
                    <p className="mt-0.5 font-mono text-[11px] text-on-surface-variant">
                      /guides/{p.slug}
                    </p>
                  </div>

                  {p.excerpt && (
                    <p className="line-clamp-2 font-body text-[12.5px] text-on-surface-variant">
                      {p.excerpt}
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-outline-variant/70 pt-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleQuickStatus(p)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-body text-[12px] font-semibold transition-colors disabled:opacity-50 ${
                        isPub
                          ? "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                          : "bg-primary-container/80 text-on-primary-container hover:bg-primary-container"
                      }`}
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isPub ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                      {isPub ? "Unpublish" : "Publish"}
                    </button>

                    <div className="flex items-center gap-1.5">
                      {isPub && (
                        <Link
                          href={`/guides/${p.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`View ${p.title} live`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:bg-surface-container hover:text-primary"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditDrawer(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12px] font-semibold text-on-surface hover:border-primary hover:text-primary"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDelete(p)}
                        aria-label={`Delete ${p.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-outline-variant text-on-surface-variant hover:border-error/40 hover:bg-error-container hover:text-error disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Slide-Over Guide Editor Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-charcoal/65 backdrop-blur-xs"
          onClick={() => setDrawerOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-2xl flex-col bg-surface shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-outline-variant/80 px-5 py-4">
              <div>
                <h2 className="font-headline text-[18px] font-bold text-on-surface">
                  {editingId ? "Edit Guide" : "Write New Guide"}
                </h2>
                <p className="font-body text-[12px] text-on-surface-variant">
                  Published guides appear live on /guides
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

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {error && (
                <div className="rounded-lg border border-error/30 bg-error-container px-4 py-3 font-body text-[12.5px] text-on-error-container">
                  {error}
                </div>
              )}

              {/* Direct Cover Photo Upload */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-body text-[12.5px] font-semibold text-on-surface">
                    Cover Photo
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 font-body text-[12px] font-semibold text-on-primary shadow-xs hover:bg-secondary">
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{uploading ? "Uploading..." : "Upload Cover"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      disabled={uploading}
                      onChange={handleCoverUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
                <div className="relative aspect-[16/7] w-full overflow-hidden rounded-xl border border-outline-variant bg-surface-container-low">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      coverImageUrl || "/images/banners/parts-hero-deck-rebuild.jpg"
                    }
                    alt="Guide cover preview"
                    className="h-full w-full object-cover"
                  />
                </div>
                <input
                  type="text"
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder="Or paste image URL..."
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 font-mono text-[11.5px] text-on-surface-variant"
                />
              </div>

              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                  Guide Title *
                </label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (!slugLocked) setSlug(slugify(e.target.value));
                  }}
                  placeholder="How to Measure a Replacement Mower Engine Crankshaft"
                  className="w-full rounded-lg border border-outline-variant px-3.5 py-2.5 font-body text-[14px] focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    Category
                  </label>
                  <input
                    list="guide-categories-list"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-outline-variant px-3 py-2 font-body text-[13.5px]"
                  />
                  <datalist id="guide-categories-list">
                    {GUIDE_CATEGORIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ContentStatus)}
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-[13.5px]"
                  >
                    <option value="published">Published (Live on /guides)</option>
                    <option value="draft">Draft (Hidden)</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                  Short Excerpt (shown on guide cards)
                </label>
                <textarea
                  rows={2}
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="1–2 sentence summary of what readers will learn..."
                  className="w-full rounded-lg border border-outline-variant px-3.5 py-2 font-body text-[13.5px]"
                />
              </div>

              <div>
                <label className="mb-1 block font-body text-[12.5px] font-semibold text-on-surface">
                  Guide Content *
                </label>
                <textarea
                  required
                  rows={9}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write your guide paragraphs or step-by-step instructions here..."
                  className="w-full rounded-lg border border-outline-variant px-3.5 py-2.5 font-body text-[13.5px] leading-relaxed focus:border-primary focus:outline-none"
                />
              </div>

              {/* Collapsible SEO & URL Slug */}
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
                        /guides/{slug || "auto-generated"}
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
                {editingId ? "Save Guide" : "Publish Guide"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
