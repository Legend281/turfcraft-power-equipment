import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";
import { slugify } from "@/lib/utils";
import type { Database } from "@/types/database";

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

const quickToggleSchema = z.object({
  kind: z.enum(["brand", "category"]),
  id: z.string().uuid(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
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
          {
            error:
              error?.code === "23505"
                ? "A brand with that name or URL slug already exists."
                : error?.message ?? "Failed to create brand.",
          },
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
        {
          error:
            error?.code === "23505"
              ? "A category with that name or URL slug already exists."
              : error?.message ?? "Failed to create category.",
        },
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
    const rawBody = (await request.json()) as Record<string, unknown>;

    // Lightweight 1-click toggle for isActive / isFeatured
    if (!("name" in rawBody)) {
      const quick = quickToggleSchema.safeParse(rawBody);
      if (!quick.success) {
        return NextResponse.json(
          { error: "Valid kind, id, and toggle flag are required." },
          { status: 400 }
        );
      }

      const { kind, id, isActive, isFeatured } = quick.data;
      const patch: { is_active?: boolean; is_featured?: boolean } = {};
      if (isActive !== undefined) patch.is_active = isActive;
      if (isFeatured !== undefined) patch.is_featured = isFeatured;

      if (Object.keys(patch).length === 0) {
        return NextResponse.json(
          { error: "No toggle field provided." },
          { status: 400 }
        );
      }

      if (kind === "brand") {
        const { data, error } = await db
          .from("brands")
          .update(patch)
          .eq("id", id)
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
          action: "brand.toggle",
          entityType: "brand",
          entityId: data.id,
          metadata: patch,
        });

        return NextResponse.json({ item: data });
      }

      const { data, error } = await db
        .from("categories")
        .update(patch)
        .eq("id", id)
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
        action: "category.toggle",
        entityType: "category",
        entityId: data.id,
        metadata: patch,
      });

      return NextResponse.json({ item: data });
    }

    const parsed = taxonomyWriteSchema.safeParse(rawBody);
    if (!parsed.success || !parsed.data.id) {
      return NextResponse.json(
        {
          error: parsed.success
            ? "Valid id is required for update."
            : parsed.error.issues[0]?.message ?? "Invalid taxonomy data.",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const itemId = input.id;
    const resolvedSlug = input.slug ? slugify(input.slug) : slugify(input.name);

    if (input.kind === "brand") {
      const brandUpdate: Database["public"]["Tables"]["brands"]["Update"] = {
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
      };

      const { data, error } = await db
        .from("brands")
        .update(brandUpdate)
        .eq("id", itemId!)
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

    const catUpdate: Database["public"]["Tables"]["categories"]["Update"] = {
      parent_id: input.parentId === itemId ? null : input.parentId || null,
      name: input.name,
      slug: resolvedSlug,
      description: input.description || null,
      image_url: input.imageUrl || null,
      is_featured: input.isFeatured,
      is_active: input.isActive,
      sort_order: input.sortOrder,
      seo_title: input.seoTitle || null,
      seo_description: input.seoDescription || null,
    };

    const { data, error } = await db
      .from("categories")
      .update(catUpdate)
      .eq("id", itemId!)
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
