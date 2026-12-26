import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";
import { sendTransactionalEmail } from "@/lib/email/resend";
import { buildSupportReplyEmail } from "@/lib/email/templates";

const replySchema = z.object({
  conversationId: z.string().uuid(),
  body: z.string().trim().min(1, "Reply message cannot be empty.").max(4000),
  markResolved: z.boolean().optional().default(false),
});

const patchSchema = z.object({
  conversationId: z.string().uuid(),
  status: z.enum(["open", "waiting_customer", "resolved"]).optional(),
  markRead: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { db } = await requireAdminApi("orders.read");
    const { searchParams } = new URL(request.url);
    const statusFilter = (searchParams.get("status") ?? "all").trim();
    const queryText = (searchParams.get("q") ?? "").trim().toLowerCase();
    const conversationId = (searchParams.get("conversationId") ?? "").trim();

    let convQuery = db
      .from("support_conversations")
      .select(
        "id, user_id, customer_name, customer_email, customer_phone, subject, page_url, page_title, status, unread_by_admin, unread_by_customer, last_message_preview, last_message_sender, last_message_at, created_at, updated_at"
      )
      .order("last_message_at", { ascending: false })
      .limit(100);

    if (
      statusFilter === "open" ||
      statusFilter === "waiting_customer" ||
      statusFilter === "resolved"
    ) {
      convQuery = convQuery.eq("status", statusFilter);
    }

    const { data: rows, error } = await convQuery;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    let conversations = rows ?? [];
    if (queryText) {
      conversations = conversations.filter(
        (c) =>
          c.customer_name.toLowerCase().includes(queryText) ||
          c.customer_email.toLowerCase().includes(queryText) ||
          c.subject.toLowerCase().includes(queryText) ||
          (c.last_message_preview ?? "").toLowerCase().includes(queryText)
      );
    }

    let messages: Array<{
      id: string;
      conversation_id: string;
      sender_role: "customer" | "admin";
      sender_name: string;
      body: string;
      email_sent: boolean;
      created_at: string;
    }> = [];

    if (conversationId) {
      const target = conversations.find((c) => c.id === conversationId);
      if (target && target.unread_by_admin > 0) {
        await db
          .from("support_conversations")
          .update({ unread_by_admin: 0 })
          .eq("id", conversationId);
        target.unread_by_admin = 0;
      }

      const { data: msgRows } = await db
        .from("support_messages")
        .select(
          "id, conversation_id, sender_role, sender_name, body, email_sent, created_at"
        )
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });
      messages = msgRows ?? [];
    }

    return NextResponse.json({
      conversations,
      messages,
    });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("orders.write");
    const parsed = replySchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid reply payload." },
        { status: 400 }
      );
    }

    const { conversationId, body, markResolved } = parsed.data;

    const { data: conv } = await db
      .from("support_conversations")
      .select("*")
      .eq("id", conversationId)
      .maybeSingle();

    if (!conv) {
      return NextResponse.json(
        { error: "Support conversation not found." },
        { status: 404 }
      );
    }

    const { data: settings } = await db
      .from("store_settings")
      .select("support_email, store_name")
      .eq("id", 1)
      .maybeSingle();

    const agentName = "TurfCraft Support";
    const nowIso = new Date().toISOString();
    const preview = body.replace(/\s+/g, " ").slice(0, 180);

    // Send an email copy to the customer when Resend is configured
    const emailResult = await sendTransactionalEmail({
      to: conv.customer_email,
      replyTo: settings?.support_email ?? undefined,
      email: buildSupportReplyEmail({
        customerName: conv.customer_name,
        subject: conv.subject,
        replyBody: body,
        agentName,
        pageUrl: conv.page_url,
      }),
    });

    const { data: insertedMsg, error: msgErr } = await db
      .from("support_messages")
      .insert({
        conversation_id: conv.id,
        sender_role: "admin",
        sender_name: agentName,
        sender_user_id: session.userId,
        body,
        email_sent: emailResult.sent,
      })
      .select(
        "id, conversation_id, sender_role, sender_name, body, email_sent, created_at"
      )
      .single();

    if (msgErr || !insertedMsg) {
      return NextResponse.json(
        { error: msgErr?.message ?? "Failed to save support reply." },
        { status: 400 }
      );
    }

    const nextStatus = markResolved ? "resolved" : "waiting_customer";
    const { data: updatedConv } = await db
      .from("support_conversations")
      .update({
        status: nextStatus,
        unread_by_admin: 0,
        unread_by_customer: conv.unread_by_customer + 1,
        last_message_preview: preview,
        last_message_sender: "admin",
        last_message_at: nowIso,
      })
      .eq("id", conv.id)
      .select(
        "id, user_id, customer_name, customer_email, customer_phone, subject, page_url, page_title, status, unread_by_admin, unread_by_customer, last_message_preview, last_message_sender, last_message_at, created_at, updated_at"
      )
      .single();

    await recordAuditLog({
      actorId: session.userId,
      action: "support.reply",
      entityType: "support_conversation",
      entityId: conv.id,
      metadata: {
        customerEmail: conv.customer_email,
        emailSent: emailResult.sent,
        status: nextStatus,
      },
    });

    return NextResponse.json(
      {
        conversation: updatedConv ?? conv,
        message: insertedMsg,
        emailSent: emailResult.sent,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("orders.write");
    const parsed = patchSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid status update." },
        { status: 400 }
      );
    }

    const updatePayload: {
      status?: "open" | "waiting_customer" | "resolved";
      unread_by_admin?: number;
    } = {};

    if (parsed.data.status) updatePayload.status = parsed.data.status;
    if (parsed.data.markRead) updatePayload.unread_by_admin = 0;

    const { data, error } = await db
      .from("support_conversations")
      .update(updatePayload)
      .eq("id", parsed.data.conversationId)
      .select(
        "id, user_id, customer_name, customer_email, customer_phone, subject, page_url, page_title, status, unread_by_admin, unread_by_customer, last_message_preview, last_message_sender, last_message_at, created_at, updated_at"
      )
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to update conversation." },
        { status: 400 }
      );
    }

    if (parsed.data.status) {
      await recordAuditLog({
        actorId: session.userId,
        action: "support.status_update",
        entityType: "support_conversation",
        entityId: data.id,
        metadata: { status: data.status },
      });
    }

    return NextResponse.json({ conversation: data });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
