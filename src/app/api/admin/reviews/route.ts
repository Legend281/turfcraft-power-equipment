import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";

const moderateReviewSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending", "approved", "rejected"]),
});

export async function PATCH(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("reviews.moderate");
    const parsed = moderateReviewSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Provide valid review id and status." },
        { status: 400 }
      );
    }

    const { data, error } = await db
      .from("reviews")
      .update({
        status: parsed.data.status,
        moderated_by: session.userId,
        moderated_at: new Date().toISOString(),
      })
      .eq("id", parsed.data.id)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to moderate review." },
        { status: 400 }
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: `review.${parsed.data.status}`,
      entityType: "review",
      entityId: data.id,
    });

    return NextResponse.json({ review: data });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("reviews.moderate");
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Review id is required." }, { status: 400 });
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
