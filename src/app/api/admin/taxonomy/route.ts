import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";
import { slugify } from "@/lib/utils";

const brandSchema = z.object({
  kind: z.literal("brand"),
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().optional(),
  logoUrl: z.string().trim().optional().nullable(),
  description: z.string().trim().max(1000).optional().nullable(),
  websiteUrl: z.string().trim().optional().nullable(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
});

const categorySchema = z.object({
  kind: z.literal("category"),
  id: z.string().uuid().optional(),
  parentId: z.string().uuid().optional().nullable(),
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().optional(),
  description: z.string().trim().max(1000).optional().nullable(),
  imageUrl: z.string().trim().optional().nullable(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
});

const taxonomyWriteSchema = z.discriminatedUnion("kind", [
  brandSchema,
  categorySchema,
]);

export async function POST(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("taxonomy.write");
    const parsed = taxonomyWriteSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid taxonomy data." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const resolvedSlug = input.slug ? slugify(input.slug) : slugify(input.name);

    if (input.kind === "brand") {
      const { data, error } = await db
        .from("brands")
        .insert({
          name: input.name,
          slug: resolvedSlug,
          logo_url: input.logoUrl || null,
          description: input.description || null,
          website_url: input.websiteUrl || null,
          is_featured: input.isFeatured,
          is_active: input.isActive,
          sort_order: input.sortOrder,
          seo_title: input.seoTitle || null,
          seo_description: input.seoDescription || null,
        })
        .select("*")
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message ?? "Failed to create brand." },
          { status: error?.code === "23505" ? 409 : 400 }
        );
      }

      await recordAuditLog({
        actorId: session.userId,
        action: "brand.create",
        entityType: "brand",
        entityId: data.id,
        metadata: { name: data.name, slug: data.slug },
      });

      return NextResponse.json({ item: data }, { status: 201 });
    }

    const { data, error } = await db
      .from("categories")
      .insert({
        parent_id: input.parentId || null,
        name: input.name,
        slug: resolvedSlug,
        description: input.description || null,
        image_url: input.imageUrl || null,
        is_featured: input.isFeatured,
        is_active: input.isActive,
        sort_order: input.sortOrder,
        seo_title: input.seoTitle || null,
        seo_description: input.seoDescription || null,
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to create category." },
        { status: error?.code === "23505" ? 409 : 400 }
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "category.create",
      entityType: "category",
      entityId: data.id,
      metadata: { name: data.name, slug: data.slug },
    });

    return NextResponse.json({ item: data }, { status: 201 });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("taxonomy.write");
    const parsed = taxonomyWriteSchema.safeParse(await request.json());

    if (!parsed.success || !parsed.data.id) {
      return NextResponse.json(
        { error: "Valid id and fields are required for update." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const resolvedSlug = input.slug ? slugify(input.slug) : slugify(input.name);

    if (input.kind === "brand") {
      const { data, error } = await db
        .from("brands")
        .update({
          name: input.name,
          slug: resolvedSlug,
          logo_url: input.logoUrl || null,
          description: input.description || null,
          website_url: input.websiteUrl || null,
          is_featured: input.isFeatured,
          is_active: input.isActive,
          sort_order: input.sortOrder,
          seo_title: input.seoTitle || null,
          seo_description: input.seoDescription || null,
        })
        .eq("id", input.id!)
        .select("*")
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message ?? "Failed to update brand." },
          { status: 400 }
        );
      }

      await recordAuditLog({
        actorId: session.userId,
        action: "brand.update",
        entityType: "brand",
        entityId: data.id,
        metadata: { name: data.name, isActive: data.is_active },
      });

      return NextResponse.json({ item: data });
    }

    const { data, error } = await db
      .from("categories")
      .update({
        parent_id: input.parentId === input.id ? null : input.parentId || null,
        name: input.name,
        slug: resolvedSlug,
        description: input.description || null,
        image_url: input.imageUrl || null,
        is_featured: input.isFeatured,
        is_active: input.isActive,
        sort_order: input.sortOrder,
        seo_title: input.seoTitle || null,
        seo_description: input.seoDescription || null,
      })
      .eq("id", input.id!)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to update category." },
        { status: 400 }
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "category.update",
      entityType: "category",
      entityId: data.id,
      metadata: { name: data.name, isActive: data.is_active },
    });

    return NextResponse.json({ item: data });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("taxonomy.write");
    const { searchParams } = new URL(request.url);
    const kind = searchParams.get("kind");
    const id = searchParams.get("id");

    if ((kind !== "brand" && kind !== "category") || !id) {
      return NextResponse.json(
        { error: "Specify kind ('brand' or 'category') and id." },
        { status: 400 }
      );
    }

    const table = kind === "brand" ? "brands" : "categories";
    const { error } = await db.from(table).delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await recordAuditLog({
      actorId: session.userId,
      action: `${kind}.delete`,
      entityType: kind,
      entityId: id,
    });

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
