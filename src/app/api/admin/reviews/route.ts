import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";
import type { ReviewStatus } from "@/types/database";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const singleModerateSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending", "approved", "rejected"]),
  reason: z.string().trim().max(1000).optional().nullable(),
});

const bulkModerateSchema = z.object({
  ids: z.array(z.string().uuid()).min(1, "Select at least one review.").max(100),
  status: z.enum(["pending", "approved", "rejected"]),
  reason: z.string().trim().max(1000).optional().nullable(),
});

/**
 * Admin-only listing endpoint:
 * GET /api/admin/reviews?status=pending&rating=5&verifiedOnly=true&productId=...&dateFrom=...&dateTo=...&q=...&page=1&pageSize=20
 */
export async function GET(request: NextRequest) {
  try {
    const { db } = await requireAdminApi("reviews.moderate");
    const { searchParams } = new URL(request.url);

    const statusParam = searchParams.get("status")?.trim() ?? "all";
    const ratingParam = searchParams.get("rating")?.trim();
    const verifiedOnly =
      searchParams.get("verifiedOnly") === "true" ||
      searchParams.get("verifiedOnly") === "1";
    const productIdParam = searchParams.get("productId")?.trim() ?? "";
    const dateFrom = searchParams.get("dateFrom")?.trim() ?? "";
    const dateTo = searchParams.get("dateTo")?.trim() ?? "";
    const searchQuery = (
      searchParams.get("q") ??
      searchParams.get("search") ??
      ""
    )
      .trim()
      .toLowerCase();

    const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
    const pageSize = Math.min(
      100,
      Math.max(1, Number.parseInt(searchParams.get("pageSize") ?? "20", 10) || 20)
    );

    const validStatuses: ReviewStatus[] = ["pending", "approved", "rejected"];
    const statusFilter = validStatuses.includes(statusParam as ReviewStatus)
      ? (statusParam as ReviewStatus)
      : null;

    const ratingFilter =
      ratingParam && /^[1-5]$/.test(ratingParam) ? Number(ratingParam) : null;

    const productIdFilter =
      productIdParam && UUID_REGEX.test(productIdParam) ? productIdParam : null;

    const [reviewsRes, productsRes] = await Promise.all([
      db
        .from("reviews")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(1000),
      db.from("products").select("id, name, sku, slug").order("name", { ascending: true }),
    ]);

    if (reviewsRes.error) {
      return NextResponse.json(
        { error: reviewsRes.error.message },
        { status: 400 }
      );
    }

    const allReviews = reviewsRes.data ?? [];
    const prodMap = new Map((productsRes.data ?? []).map((p) => [p.id, p]));

    // Global stats across all reviews (unaffected by active filters)
    let pendingCount = 0;
    let approvedCount = 0;
    let rejectedCount = 0;
    let approvedRatingSum = 0;

    for (const r of allReviews) {
      if (r.status === "pending") pendingCount += 1;
      else if (r.status === "approved") {
        approvedCount += 1;
        approvedRatingSum += Number(r.rating) || 0;
      } else if (r.status === "rejected") {
        rejectedCount += 1;
      }
    }

    const averageApprovedRating =
      approvedCount > 0
        ? Number((approvedRatingSum / approvedCount).toFixed(1))
        : null;

    // Filter rows
    const dateFromMs =
      dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(dateFrom)
        ? Date.parse(`${dateFrom}T00:00:00.000Z`)
        : null;
    const dateToMs =
      dateTo && /^\d{4}-\d{2}-\d{2}$/.test(dateTo)
        ? Date.parse(`${dateTo}T23:59:59.999Z`)
        : null;

    const filtered = allReviews.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (ratingFilter !== null && r.rating !== ratingFilter) return false;
      if (verifiedOnly && !r.is_verified_purchase) return false;
      if (productIdFilter && r.product_id !== productIdFilter) return false;

      if (dateFromMs !== null || dateToMs !== null) {
        const createdMs = Date.parse(r.created_at);
        if (dateFromMs !== null && createdMs < dateFromMs) return false;
        if (dateToMs !== null && createdMs > dateToMs) return false;
      }

      if (searchQuery) {
        const prod = r.product_id ? prodMap.get(r.product_id) : undefined;
        const haystack = [
          r.author_name,
          r.title ?? "",
          r.body,
          prod?.name ?? "General Store Review",
          prod?.sku ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(searchQuery)) return false;
      }

      return true;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;
    const pageSlice = filtered.slice(start, start + pageSize);

    const enriched = pageSlice.map((r) => {
      const prod = r.product_id ? prodMap.get(r.product_id) : undefined;
      const rowWithExtras = r as typeof r & {
        rejection_reason?: string | null;
        experience_date?: string | null;
      };
      return {
        id: r.id,
        productId: r.product_id ?? "general",
        productName: r.product_id
          ? prod?.name ?? "Product"
          : "General Store Review",
        productSku: r.product_id ? prod?.sku ?? "—" : "STOREWIDE",
        productSlug: prod?.slug ?? null,
        authorName: r.author_name,
        rating: r.rating,
        title: r.title,
        body: r.body,
        isVerifiedPurchase: r.is_verified_purchase,
        status: r.status,
        rejectionReason: rowWithExtras.rejection_reason ?? null,
        experienceDate: rowWithExtras.experience_date ?? null,
        moderatedAt: r.moderated_at,
        createdAt: r.created_at,
      };
    });

    // Build product dropdown options (products referenced by reviews + catalog products)
    const productOptions = (productsRes.data ?? []).map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
    }));

    return NextResponse.json({
      reviews: enriched,
      pagination: {
        page: safePage,
        pageSize,
        total,
        totalPages,
      },
      stats: {
        pendingCount,
        approvedCount,
        rejectedCount,
        totalCount: allReviews.length,
        averageApprovedRating,
      },
      products: productOptions,
    });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

/**
 * Admin-only moderation endpoint supporting both bulk ({ ids, status, reason })
 * and single ({ id, status, reason }) updates.
 */
export async function PATCH(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("reviews.moderate");
    const raw = await request.json().catch(() => null);

    // Bulk moderation path
    const bulkParsed = bulkModerateSchema.safeParse(raw);
    if (bulkParsed.success) {
      const { ids, status, reason } = bulkParsed.data;
      const nowIso = new Date().toISOString();
      const rejectionReason =
        status === "rejected" ? reason?.trim() || null : null;

      let updateRes = await db
        .from("reviews")
        .update({
          status,
          rejection_reason: rejectionReason,
          moderated_by: session.userId,
          moderated_at: nowIso,
        })
        .in("id", ids)
        .select("id, status");

      if (
        updateRes.error &&
        updateRes.error.message.includes("rejection_reason")
      ) {
        updateRes = await db
          .from("reviews")
          .update({
            status,
            moderated_by: session.userId,
            moderated_at: nowIso,
          })
          .in("id", ids)
          .select("id, status");
      }

      if (updateRes.error) {
        return NextResponse.json(
          { error: updateRes.error.message },
          { status: 400 }
        );
      }

      const updatedRows = updateRes.data ?? [];

      await recordAuditLog({
        actorId: session.userId,
        action: `review.bulk_${status}`,
        entityType: "review",
        metadata: {
          ids: updatedRows.map((r) => r.id),
          count: updatedRows.length,
          reason: rejectionReason,
        },
      });

      return NextResponse.json({
        updatedCount: updatedRows.length,
        ids: updatedRows.map((r) => r.id),
        status,
        rejectionReason,
      });
    }

    // Legacy single-review moderation path
    const singleParsed = singleModerateSchema.safeParse(raw);
    if (!singleParsed.success) {
      return NextResponse.json(
        { error: "Provide valid review id(s) and status." },
        { status: 400 }
      );
    }

    const { id, status, reason } = singleParsed.data;
    const rejectionReason =
      status === "rejected" ? reason?.trim() || null : null;

    let updateRes = await db
      .from("reviews")
      .update({
        status,
        rejection_reason: rejectionReason,
        moderated_by: session.userId,
        moderated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single();

    if (
      updateRes.error &&
      updateRes.error.message.includes("rejection_reason")
    ) {
      updateRes = await db
        .from("reviews")
        .update({
          status,
          moderated_by: session.userId,
          moderated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select("*")
        .single();
    }

    if (updateRes.error || !updateRes.data) {
      return NextResponse.json(
        { error: updateRes.error?.message ?? "Failed to moderate review." },
        { status: 400 }
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: `review.${status}`,
      entityType: "review",
      entityId: updateRes.data.id,
      metadata: rejectionReason ? { reason: rejectionReason } : undefined,
    });

    return NextResponse.json({ review: updateRes.data });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("reviews.moderate");
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();
    if (!id || !UUID_REGEX.test(id)) {
      return NextResponse.json(
        { error: "Valid review id is required." },
        { status: 400 }
      );
    }

    const { error } = await db.from("reviews").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "review.delete",
      entityType: "review",
      entityId: id,
    });

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
