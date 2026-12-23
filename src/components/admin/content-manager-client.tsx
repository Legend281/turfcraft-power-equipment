"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Loader2, CheckCircle2 } from "lucide-react";
import { slugify } from "@/lib/utils";
import type { ContentStatus, Database } from "@/types/database";

type BlogRow = Database["public"]["Tables"]["blog_posts"]["Row"];
type PageRow = Database["public"]["Tables"]["pages"]["Row"];
type FaqRow = Database["public"]["Tables"]["faqs"]["Row"];

interface ContentManagerClientProps {
  initialPosts: BlogRow[];
  initialPages: PageRow[];
  initialFaqs: FaqRow[];
}

export function ContentManagerClient({
  initialPosts,
  initialPages,
  initialFaqs,
}: ContentManagerClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"guides" | "pages" | "faqs">("guides");
  const [posts, setPosts] = useState(initialPosts);
  const [pages, setPages] = useState(initialPages);
  const [faqs, setFaqs] = useState(initialFaqs);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("Maintenance Guides");
  const [excerpt, setExcerpt] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState(
    "/images/banners/parts-hero-bench.jpg"
  );
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<ContentStatus>("published");
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setCategory(tab === "faqs" ? "Shipping & Freight" : "Maintenance Guides");
    setExcerpt("");
    setCoverImageUrl("/images/banners/parts-hero-bench.jpg");
    setBody("");
    setStatus("published");
    setIsActive(true);
    setSortOrder(0);
    setSeoTitle("");
    setSeoDescription("");
    setError(null);
  };

  const editPost = (p: BlogRow) => {
    setTab("guides");
    setEditingId(p.id);
    setTitle(p.title);
    setSlug(p.slug);
    setCategory(p.category);
    setExcerpt(p.excerpt ?? "");
    setCoverImageUrl(p.cover_image_url ?? "/images/banners/parts-hero-bench.jpg");
    setBody(p.content_md);
    setStatus(p.status);
    setSeoTitle(p.seo_title ?? "");
    setSeoDescription(p.seo_description ?? "");
    setError(null);
    setNotice(null);
  };

  const editPage = (p: PageRow) => {
    setTab("pages");
    setEditingId(p.id);
    setTitle(p.title);
    setSlug(p.slug);
    setBody(p.content_md);
    setStatus(p.status);
    setSeoTitle(p.seo_title ?? "");
    setSeoDescription(p.seo_description ?? "");
    setError(null);
    setNotice(null);
  };

  const editFaq = (f: FaqRow) => {
    setTab("faqs");
    setEditingId(f.id);
    setCategory(f.category);
    setTitle(f.question);
    setBody(f.answer);
    setSortOrder(f.sort_order);
    setIsActive(f.is_active);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    const payload =
      tab === "guides"
        ? {
            kind: "blog_post" as const,
            id: editingId ?? undefined,
            title,
            slug: slug || slugify(title),
            excerpt: excerpt || null,
            contentMd: body,
            coverImageUrl: coverImageUrl || null,
            category,
            status,
            seoTitle: seoTitle || null,
            seoDescription: seoDescription || null,
          }
        : tab === "pages"
          ? {
              kind: "page" as const,
              id: editingId ?? undefined,
              title,
              slug: slug || slugify(title),
              contentMd: body,
              status,
              seoTitle: seoTitle || null,
              seoDescription: seoDescription || null,
            }
          : {
              kind: "faq" as const,
              id: editingId ?? undefined,
              category,
              question: title,
              answer: body,
              sortOrder: Number(sortOrder) || 0,
              isActive,
            };

    try {
      const res = await fetch("/api/admin/content", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to save content.");
        return;
      }

      if (tab === "guides") {
        const saved = json.item as BlogRow;
        setPosts((prev) =>
          editingId
            ? prev.map((x) => (x.id === saved.id ? saved : x))
            : [saved, ...prev]
        );
      } else if (tab === "pages") {
        const saved = json.item as PageRow;
        setPages((prev) =>
          editingId
            ? prev.map((x) => (x.id === saved.id ? saved : x))
            : [saved, ...prev]
        );
      } else {
        const saved = json.item as FaqRow;
        setFaqs((prev) =>
          editingId
            ? prev.map((x) => (x.id === saved.id ? saved : x))
            : [...prev, saved]
        );
      }

      setNotice("Content saved and synced to the live storefront.");
      resetForm();
      router.refresh();
    } catch {
      setError("Network error while saving content.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (
    kind: "blog_post" | "page" | "faq",
    id: string,
    label: string
  ) => {
    if (!window.confirm(`Delete "${label}"?`)) return;
    const res = await fetch(
      `/api/admin/content?kind=${kind}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      if (kind === "blog_post") setPosts((p) => p.filter((x) => x.id !== id));
      if (kind === "page") setPages((p) => p.filter((x) => x.id !== id));
      if (kind === "faq") setFaqs((p) => p.filter((x) => x.id !== id));
      if (editingId === id) resetForm();
      router.refresh();
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="font-label text-label-sm uppercase tracking-wider text-primary">
            Storefront Content Management
          </span>
          <h1 className="mt-0.5 font-headline text-headline-lg text-on-surface">
            Guides, Pages &amp; FAQs
          </h1>
        </div>

        <div className="flex items-center gap-1 rounded border border-outline-variant bg-surface p-1 self-start">
          {(
            [
              ["guides", `Blog & Guides (${posts.length})`],
              ["pages", `Policy Pages (${pages.length})`],
              ["faqs", `FAQs (${faqs.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key);
                resetForm();
              }}
              className={`rounded-sm px-3.5 py-1.5 font-label text-label-sm ${
                tab === key
                  ? "bg-primary text-on-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded bg-error-container px-4 py-3 font-body text-body-sm text-on-error-container">
          {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded bg-primary-container px-4 py-3 font-body text-body-sm text-on-primary-container">
          <CheckCircle2 className="h-4 w-4" />
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-3.5 rounded border border-outline-variant bg-surface p-6 xl:col-span-5 xl:self-start"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">
              {editingId ? "Edit" : "Create"}{" "}
              {tab === "guides"
                ? "Guide / Article"
                : tab === "pages"
                  ? "Storefront Page"
                  : "FAQ Item"}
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
              {tab === "faqs" ? "Question *" : "Title *"}
            </label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!editingId && tab !== "faqs")
                  setSlug(slugify(e.target.value));
              }}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
            />
          </div>

          {tab !== "faqs" && (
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
          )}

          {(tab === "guides" || tab === "faqs") && (
            <div>
              <label className="mb-1 block font-label text-label-sm">
                Category
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
              />
            </div>
          )}

          {tab === "guides" && (
            <>
              <div>
                <label className="mb-1 block font-label text-label-sm">
                  Excerpt / Summary
                </label>
                <textarea
                  rows={2}
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-label text-label-sm">
                  Cover Image URL
                </label>
                <input
                  type="text"
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block font-label text-label-sm">
              {tab === "faqs" ? "Answer *" : "Content (Markdown / Paragraphs) *"}
            </label>
            <textarea
              required
              rows={6}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
            />
          </div>

          {tab === "faqs" ? (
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
              <label className="flex items-end gap-2 pb-2 text-body-sm">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-outline text-primary"
                />
                Visible on /faq
              </label>
            </div>
          ) : (
            <>
              <div>
                <label className="mb-1 block font-label text-label-sm">
                  Publishing Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ContentStatus)}
                  className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-label text-label-sm">
                  SEO Title
                </label>
                <input
                  type="text"
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-label text-label-sm">
                  SEO Description
                </label>
                <textarea
                  rows={2}
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
                />
              </div>
            </>
          )}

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
            {editingId ? "Save Changes" : "Publish"}
          </button>
        </form>

        {/* List Panel */}
        <div className="overflow-hidden rounded border border-outline-variant bg-surface xl:col-span-7">
          <div className="divide-y divide-outline-variant">
            {tab === "guides" &&
              (posts.length === 0 ? (
                <p className="p-8 text-center font-body text-body-sm text-on-surface-variant">
                  No custom database guides created yet. Add one on the left and
                  it publishes straight to `/guides`.
                </p>
              ) : (
                posts.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-start justify-between gap-4 p-4 hover:bg-surface-container-low"
                  >
                    <div>
                      <span className="font-label text-[11px] uppercase text-primary">
                        {p.category} · {p.status}
                      </span>
                      <h3 className="font-title text-title-sm text-on-surface">
                        {p.title}
                      </h3>
                      <p className="font-mono text-[11px] text-on-surface-variant">
                        /guides/{p.slug}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => editPost(p)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant hover:text-primary"
                        aria-label={`Edit ${p.title}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete("blog_post", p.id, p.title)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant hover:text-error"
                        aria-label={`Delete ${p.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              ))}

            {tab === "pages" &&
              pages.map((p) => (
                <div
                  key={p.id}
                  className="flex items-start justify-between gap-4 p-4 hover:bg-surface-container-low"
                >
                  <div>
                    <span className="font-label text-[11px] uppercase text-primary">
                      {p.status}
                    </span>
                    <h3 className="font-title text-title-sm text-on-surface">
                      {p.title}
                    </h3>
                    <p className="font-mono text-[11px] text-on-surface-variant">
                      /{p.slug}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => editPage(p)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant hover:text-primary"
                      aria-label={`Edit ${p.title}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete("page", p.id, p.title)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant hover:text-error"
                      aria-label={`Delete ${p.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}

            {tab === "faqs" &&
              faqs.map((f) => (
                <div
                  key={f.id}
                  className="flex items-start justify-between gap-4 p-4 hover:bg-surface-container-low"
                >
                  <div>
                    <span className="font-label text-[11px] uppercase text-primary">
                      {f.category} · {f.is_active ? "Active" : "Hidden"}
                    </span>
                    <h3 className="font-title text-title-sm text-on-surface">
                      {f.question}
                    </h3>
                    <p className="mt-1 line-clamp-2 font-body text-body-sm text-on-surface-variant">
                      {f.answer}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => editFaq(f)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant hover:text-primary"
                      aria-label="Edit FAQ"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete("faq", f.id, f.question)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded border border-outline-variant hover:text-error"
                      aria-label="Delete FAQ"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
