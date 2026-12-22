import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";

const updatePullSchema = z.object({
  kind: z.literal("pull_request"),
  id: z.string().uuid(),
  status: z.enum(["new", "reviewing", "quoted", "pulled", "closed"]),
  quotedCents: z.number().int().min(0).nullable().optional(),
  adminNotes: z.string().trim().max(2000).optional().nullable(),
});

const updateContactSchema = z.object({
  kind: z.literal("contact_inquiry"),
  id: z.string().uuid(),
  status: z.enum(["new", "replied", "closed"]),
  adminNotes: z.string().trim().max(2000).optional().nullable(),
});

const patchInquirySchema = z.discriminatedUnion("kind", [
  updatePullSchema,
  updateContactSchema,
]);

export async function PATCH(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("orders.write");
    const parsed = patchInquirySchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid inquiry update." },
        { status: 400 }
      );
    }

    const input = parsed.data;

    if (input.kind === "pull_request") {
      const { data, error } = await db
        .from("junkyard_pull_requests")
        .update({
          status: input.status,
          quoted_cents: input.quotedCents ?? null,
          admin_notes: input.adminNotes || null,
        })
        .eq("id", input.id)
        .select("*")
        .single();

      if (error || !data) {
        return NextResponse.json(
          { error: error?.message ?? "Failed to update pull request." },
          { status: 400 }
        );
      }

      await recordAuditLog({
        actorId: session.userId,
        action: "pull_request.update",
        entityType: "junkyard_pull_request",
        entityId: data.id,
        metadata: { status: data.status, quotedCents: data.quoted_cents },
      });

      return NextResponse.json({ item: data });
    }

    const { data, error } = await db
      .from("contact_inquiries")
      .update({
        status: input.status,
        admin_notes: input.adminNotes || null,
      })
      .eq("id", input.id)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to update contact inquiry." },
        { status: 400 }
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "contact_inquiry.update",
      entityType: "contact_inquiry",
      entityId: data.id,
      metadata: { status: data.status },
    });

    return NextResponse.json({ item: data });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
