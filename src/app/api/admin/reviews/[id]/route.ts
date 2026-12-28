import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const moderateByIdSchema = z.object({
  status: z.enum(["approved", "rejected", "pending"]),
  reason: z.string().trim().max(1000).optional().nullable(),
});

/**
 * Admin-only single review moderation:
 * PATCH /api/admin/reviews/[id]
 * Body: { status: "approved" | "rejected" | "pending", reason?: string }
 */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { session, db } = await requireAdminApi("reviews.moderate");
    const { id } = await context.params;

    if (!id || !UUID_REGEX.test(id)) {
      return NextResponse.json(
        { error: "Invalid review id." },
        { status: 400 }
      );
    }

    const raw = await request.json().catch(() => null);
    const parsed = moderateByIdSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            'Provide status "approved" or "rejected" and optional reason.',
        },
        { status: 400 }
      );
    }

    const { status, reason } = parsed.data;
    const rejectionReason =
      status === "rejected" ? reason?.trim() || null : null;
    const nowIso = new Date().toISOString();

    let updateRes = await db
      .from("reviews")
      .update({
        status,
        rejection_reason: rejectionReason,
        moderated_by: session.userId,
        moderated_at: nowIso,
      })
      .eq("id", id)
      .select("*")
      .maybeSingle();

    // Graceful fallback if migration 011 has not yet been applied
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
        .eq("id", id)
        .select("*")
        .maybeSingle();
    }

    if (updateRes.error) {
      return NextResponse.json(
        { error: updateRes.error.message },
        { status: 400 }
      );
    }

    if (!updateRes.data) {
      return NextResponse.json(
        { error: "Review not found." },
        { status: 404 }
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: `review.${status}`,
      entityType: "review",
      entityId: id,
      metadata: rejectionReason ? { reason: rejectionReason } : undefined,
    });

    return NextResponse.json({
      review: {
        ...updateRes.data,
        rejectionReason:
          (updateRes.data as { rejection_reason?: string | null })
            .rejection_reason ?? rejectionReason,
      },
    });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

/**
 * Admin-only permanent review deletion:
 * DELETE /api/admin/reviews/[id]
 */
export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { session, db } = await requireAdminApi("reviews.moderate");
    const { id } = await context.params;

    if (!id || !UUID_REGEX.test(id)) {
      return NextResponse.json(
        { error: "Invalid review id." },
        { status: 400 }
      );
    }

    const { data: deletedRow, error } = await db
      .from("reviews")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (!deletedRow) {
      return NextResponse.json(
        { error: "Review not found." },
        { status: 404 }
      );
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
