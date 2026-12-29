import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { enforceRateLimit } from "@/lib/security/rate-limit";

const startConversationSchema = z.object({
  action: z.literal("start"),
  customerName: z.string().trim().min(2, "Please enter your name.").max(120),
  customerEmail: z.string().trim().email("Please enter a valid email address.").max(160),
  customerPhone: z.string().trim().max(40).optional().default(""),
  subject: z.string().trim().max(140).optional().default(""),
  message: z.string().trim().min(2, "Please type your question.").max(4000),
  pageUrl: z.string().trim().max(500).optional().default(""),
  pageTitle: z.string().trim().max(200).optional().default(""),
});

const sendMessageSchema = z.object({
  action: z.literal("message"),
  conversationId: z.string().uuid(),
  accessToken: z.string().trim().min(16).max(128).optional().default(""),
  message: z.string().trim().min(1, "Please enter a message.").max(4000),
});

const postBodySchema = z.discriminatedUnion("action", [
  startConversationSchema,
  sendMessageSchema,
]);

function sanitizeConversationForCustomer<T extends { access_token?: string }>(
  conv: T
) {
  const { access_token: _hidden, ...rest } = conv;
  void _hidden;
  return rest;
}

async function getCurrentAuthUser() {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return null;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user ?? null;
  } catch {
    return null;
  }
}

/**
 * GET /api/support/conversations
 * - Guest mode: pass ?token=<access_token> to load that specific conversation + messages.
 * - Authenticated mode: loads all of the customer's conversations, plus messages for
 *   ?conversationId=<id> (or the most recent conversation).
 * - Optional ?markRead=1 resets unread_by_customer to 0 when the customer views the thread.
 */
export async function GET(request: NextRequest) {
  try {
    const db = createAdminSupabaseClient();
    if (!db) {
      return NextResponse.json(
        { error: "Support desk is temporarily unavailable." },
        { status: 503 }
      );
    }

    const { searchParams } = new URL(request.url);
    const token = (searchParams.get("token") ?? "").trim();
    const conversationIdParam = (searchParams.get("conversationId") ?? "").trim();
    const markRead = searchParams.get("markRead") === "1";

    const user = await getCurrentAuthUser();

    // 1. If a guest access token is provided, load that exact conversation directly
    if (token && !conversationIdParam) {
      const { data: conv } = await db
        .from("support_conversations")
        .select("*")
        .eq("access_token", token)
        .maybeSingle();

      if (!conv) {
        return NextResponse.json({
          conversation: null,
          conversations: [],
          messages: [],
        });
      }

      if (markRead && conv.unread_by_customer > 0) {
        await db
          .from("support_conversations")
          .update({ unread_by_customer: 0 })
          .eq("id", conv.id);
        conv.unread_by_customer = 0;
      }

      const { data: messages } = await db
        .from("support_messages")
        .select("id, conversation_id, sender_role, sender_name, body, created_at")
        .eq("conversation_id", conv.id)
        .order("created_at", { ascending: true });

      // If signed in too, include their conversation list alongside
      let userConvs = [conv];
      if (user) {
        const { data: list } = await db
          .from("support_conversations")
          .select("*")
          .eq("user_id", user.id)
          .order("last_message_at", { ascending: false })
          .limit(20);
        if (list && list.length > 0) {
          const seen = new Set(list.map((c) => c.id));
          userConvs = seen.has(conv.id) ? list : [conv, ...list];
        }
      }

      return NextResponse.json({
        conversation: sanitizeConversationForCustomer(conv),
        conversations: userConvs.map(sanitizeConversationForCustomer),
        messages: messages ?? [],
      });
    }

    // 2. Signed-in customer loading their list or a specific conversationId
    if (user) {
      const { data: list } = await db
        .from("support_conversations")
        .select("*")
        .eq("user_id", user.id)
        .order("last_message_at", { ascending: false })
        .limit(25);

      const conversations = list ?? [];
      const active =
        (conversationIdParam
          ? conversations.find((c) => c.id === conversationIdParam)
          : conversations[0]) ?? null;

      if (!active) {
        return NextResponse.json({
          conversation: null,
          conversations: [],
          messages: [],
        });
      }

      if (markRead && active.unread_by_customer > 0) {
        await db
          .from("support_conversations")
          .update({ unread_by_customer: 0 })
          .eq("id", active.id);
        active.unread_by_customer = 0;
      }

      const { data: messages } = await db
        .from("support_messages")
        .select("id, conversation_id, sender_role, sender_name, body, created_at")
        .eq("conversation_id", active.id)
        .order("created_at", { ascending: true });

      return NextResponse.json({
        conversation: sanitizeConversationForCustomer(active),
        conversations: conversations.map(sanitizeConversationForCustomer),
        messages: messages ?? [],
      });
    }

    return NextResponse.json({
      conversation: null,
      conversations: [],
      messages: [],
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load support conversation.",
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/support/conversations
 * - action: "start" -> creates a new conversation + first message
 * - action: "message" -> appends a customer follow-up message (validated by token or auth user)
 */
export async function POST(request: NextRequest) {
  try {
    const limited = enforceRateLimit(request, {
      key: "support-chat",
      limit: 25,
      windowMs: 10 * 60 * 1000,
      message: "Too many messages sent. Please wait a moment before sending another.",
    });
    if (limited) return limited;

    const db = createAdminSupabaseClient();
    if (!db) {
      return NextResponse.json(
        { error: "Support desk is temporarily unavailable." },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = postBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Please check your message details.",
        },
        { status: 400 }
      );
    }

    const user = await getCurrentAuthUser();
    const input = parsed.data;

    if (input.action === "start") {
      const accessToken = crypto.randomBytes(24).toString("hex");
      const preview = input.message.replace(/\s+/g, " ").slice(0, 180);
      const cleanSubject =
        input.subject.trim() ||
        (input.pageTitle ? `Question about ${input.pageTitle}`.slice(0, 120) : preview.slice(0, 80)) ||
        "Storefront Support Question";

      const nowIso = new Date().toISOString();

      const { data: conv, error: convErr } = await db
        .from("support_conversations")
        .insert({
          access_token: accessToken,
          user_id: user?.id ?? null,
          customer_name: input.customerName,
          customer_email: input.customerEmail.toLowerCase(),
          customer_phone: input.customerPhone || null,
          subject: cleanSubject,
          page_url: input.pageUrl || null,
          page_title: input.pageTitle || null,
          status: "open",
          unread_by_admin: 1,
          unread_by_customer: 0,
          last_message_preview: preview,
          last_message_sender: "customer",
          last_message_at: nowIso,
        })
        .select("*")
        .single();

      if (convErr || !conv) {
        return NextResponse.json(
          { error: convErr?.message ?? "Could not start support chat." },
          { status: 400 }
        );
      }

      const { data: msg, error: msgErr } = await db
        .from("support_messages")
        .insert({
          conversation_id: conv.id,
          sender_role: "customer",
          sender_name: input.customerName,
          sender_user_id: user?.id ?? null,
          body: input.message,
        })
        .select("id, conversation_id, sender_role, sender_name, body, created_at")
        .single();

      if (msgErr || !msg) {
        return NextResponse.json(
          { error: msgErr?.message ?? "Could not save your message." },
          { status: 400 }
        );
      }

      return NextResponse.json(
        {
          accessToken,
          conversation: sanitizeConversationForCustomer(conv),
          messages: [msg],
        },
        { status: 201 }
      );
    }

    // Follow-up message on an existing conversation
    const { data: existing } = await db
      .from("support_conversations")
      .select("*")
      .eq("id", input.conversationId)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json(
        { error: "Support conversation not found." },
        { status: 404 }
      );
    }

    const tokenMatches =
      Boolean(input.accessToken) &&
      existing.access_token === input.accessToken;
    const ownerMatches = Boolean(user?.id) && existing.user_id === user?.id;

    if (!tokenMatches && !ownerMatches) {
      return NextResponse.json(
        { error: "You do not have permission to post to this conversation." },
        { status: 403 }
      );
    }

    const nowIso = new Date().toISOString();
    const preview = input.message.replace(/\s+/g, " ").slice(0, 180);

    const { data: msg, error: msgErr } = await db
      .from("support_messages")
      .insert({
        conversation_id: existing.id,
        sender_role: "customer",
        sender_name: existing.customer_name,
        sender_user_id: user?.id ?? existing.user_id ?? null,
        body: input.message,
      })
      .select("id, conversation_id, sender_role, sender_name, body, created_at")
      .single();

    if (msgErr || !msg) {
      return NextResponse.json(
        { error: msgErr?.message ?? "Failed to send message." },
        { status: 400 }
      );
    }

    const { data: updatedConv } = await db
      .from("support_conversations")
      .update({
        status: "open",
        unread_by_admin: existing.unread_by_admin + 1,
        unread_by_customer: 0,
        last_message_preview: preview,
        last_message_sender: "customer",
        last_message_at: nowIso,
      })
      .eq("id", existing.id)
      .select("*")
      .single();

    return NextResponse.json(
      {
        conversation: sanitizeConversationForCustomer(updatedConv ?? existing),
        message: msg,
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to send support message.",
      },
      { status: 500 }
    );
  }
}
