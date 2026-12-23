import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";
import { slugify } from "@/lib/utils";

const blogSchema = z.object({
  kind: z.literal("blog_post"),
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(200),
  slug: z.string().trim().optional(),
  excerpt: z.string().trim().max(500).optional().nullable(),
  contentMd: z.string().trim().min(10),
  coverImageUrl: z.string().trim().optional().nullable(),
  category: z.string().trim().min(2).max(80).default("Maintenance Guides"),
  authorName: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .default("TurfCraft Service Team"),
  status: z.enum(["draft", "published", "archived"]).default("published"),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
});

const pageSchema = z.object({
  kind: z.literal("page"),
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().optional(),
  contentMd: z.string().trim().min(10),
  status: z.enum(["draft", "published", "archived"]).default("published"),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
});

const faqSchema = z.object({
  kind: z.literal("faq"),
  id: z.string().uuid().optional(),
  category: z.string().trim().min(2).max(80).default("General"),
  question: z.string().trim().min(5).max(300),
  answer: z.string().trim().min(5).max(3000),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

const contentWriteSchema = z.discriminatedUnion("kind", [
  blogSchema,
  pageSchema,
  faqSchema,
]);

export async function POST(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("content.write");
    const parsed = contentWriteSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid content payload." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (input.kind === "blog_post") {
      const resolvedSlug = input.slug
        ? slugify(input.slug)
        : slugify(input.title);
      const { data, error } = await db
        .from("blog_posts")
        .insert({
          title: input.title,
          slug: resolvedSlug,
          excerpt: input.excerpt || null,
          content_md: input.contentMd,
          cover_image_url:
            input.coverImageUrl || "/images/banners/parts-hero-deck-rebuild.jpg",
          category: input.category,
          author_name: input.authorName,
          status: input.status,
          seo_title: input.seoTitle || null,
          seo_description: input.seoDescription || null,
          published_at:
            input.status === "published" ? new Date().toISOString() : null,
        })
        .select("*")
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message ?? "Failed to create guide." },
          { status: 400 }
        );
      }

      await recordAuditLog({
        actorId: session.userId,
        action: "blog_post.create",
        entityType: "blog_post",
        entityId: data.id,
        metadata: { slug: data.slug },
      });

      return NextResponse.json({ item: data }, { status: 201 });
    }

    if (input.kind === "page") {
      const resolvedSlug = input.slug
        ? slugify(input.slug)
        : slugify(input.title);
      const { data, error } = await db
        .from("pages")
        .insert({
          title: input.title,
          slug: resolvedSlug,
          content_md: input.contentMd,
          status: input.status,
          seo_title: input.seoTitle || null,
          seo_description: input.seoDescription || null,
        })
        .select("*")
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message ?? "Failed to create page." },
          { status: 400 }
        );
      }

      await recordAuditLog({
        actorId: session.userId,
        action: "page.create",
        entityType: "page",
        entityId: data.id,
        metadata: { slug: data.slug },
      });

      return NextResponse.json({ item: data }, { status: 201 });
    }

    const { data, error } = await db
      .from("faqs")
      .insert({
        category: input.category,
        question: input.question,
        answer: input.answer,
        sort_order: input.sortOrder,
        is_active: input.isActive,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to create FAQ." },
        { status: 400 }
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "faq.create",
      entityType: "faq",
      entityId: data.id,
    });

    return NextResponse.json({ item: data }, { status: 201 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("content.write");
    const rawBody = (await request.json()) as Record<string, unknown>;

    // Lightweight 1-click Publish / Draft status toggle for guides
    if (
      rawBody.kind === "blog_post" &&
      typeof rawBody.id === "string" &&
      !("title" in rawBody) &&
      (rawBody.status === "published" ||
        rawBody.status === "draft" ||
        rawBody.status === "archived")
    ) {
      const nextStatus = rawBody.status;
      const { data, error } = await db
        .from("blog_posts")
        .update({
          status: nextStatus,
          published_at:
            nextStatus === "published" ? new Date().toISOString() : undefined,
        })
        .eq("id", rawBody.id)
        .select("*")
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message ?? "Failed to update guide status." },
          { status: 400 }
        );
      }

      await recordAuditLog({
        actorId: session.userId,
        action: "blog_post.status",
        entityType: "blog_post",
        entityId: data.id,
        metadata: { status: data.status },
      });

      return NextResponse.json({ item: data });
    }

    const parsed = contentWriteSchema.safeParse(rawBody);

    if (!parsed.success || !parsed.data.id) {
      return NextResponse.json(
        { error: "Valid id and fields are required." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (input.kind === "blog_post") {
      const resolvedSlug = input.slug
        ? slugify(input.slug)
        : slugify(input.title);
      const { data, error } = await db
        .from("blog_posts")
        .update({
          title: input.title,
          slug: resolvedSlug,
          excerpt: input.excerpt || null,
          content_md: input.contentMd,
          cover_image_url: input.coverImageUrl || null,
          category: input.category,
          author_name: input.authorName,
          status: input.status,
          seo_title: input.seoTitle || null,
          seo_description: input.seoDescription || null,
          published_at:
            input.status === "published" ? new Date().toISOString() : undefined,
        })
        .eq("id", input.id!)
        .select("*")
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message ?? "Failed to update guide." },
          { status: 400 }
        );
      }

      await recordAuditLog({
        actorId: session.userId,
        action: "blog_post.update",
        entityType: "blog_post",
        entityId: data.id,
      });

      return NextResponse.json({ item: data });
    }

    if (input.kind === "page") {
      const resolvedSlug = input.slug
        ? slugify(input.slug)
        : slugify(input.title);
      const { data, error } = await db
        .from("pages")
        .update({
          title: input.title,
          slug: resolvedSlug,
          content_md: input.contentMd,
          status: input.status,
          seo_title: input.seoTitle || null,
          seo_description: input.seoDescription || null,
        })
        .eq("id", input.id!)
        .select("*")
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message ?? "Failed to update page." },
          { status: 400 }
        );
      }

      await recordAuditLog({
        actorId: session.userId,
        action: "page.update",
        entityType: "page",
        entityId: data.id,
      });

      return NextResponse.json({ item: data });
    }

    const { data, error } = await db
      .from("faqs")
      .update({
        category: input.category,
        question: input.question,
        answer: input.answer,
        sort_order: input.sortOrder,
        is_active: input.isActive,
      })
      .eq("id", input.id!)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to update FAQ." },
        { status: 400 }
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "faq.update",
      entityType: "faq",
      entityId: data.id,
    });

    return NextResponse.json({ item: data });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("content.write");
    const { searchParams } = new URL(request.url);
    const kind = searchParams.get("kind");
    const id = searchParams.get("id");

    if (
      (kind !== "blog_post" && kind !== "page" && kind !== "faq") ||
      !id
    ) {
      return NextResponse.json(
        { error: "Specify valid kind and id." },
        { status: 400 }
      );
    }

    const table =
      kind === "blog_post"
        ? "blog_posts"
        : kind === "page"
          ? "pages"
          : "faqs";
    const { error } = await db.from(table).delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await recordAuditLog({
      actorId: session.userId,
      action: `${kind}.delete`,
      entityType: table,
      entityId: id,
    });

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
