import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import {
  SupportInboxClient,
  type AdminSupportConversation,
  type AdminSupportMessage,
} from "@/components/admin/support-inbox-client";

export const dynamic = "force-dynamic";

export default async function AdminSupportPage() {
  await requireAdminPage("orders.read");
  const { db } = await getAdminDb();

  if (!db) {
    return (
      <div className="rounded-xl border border-outline-variant bg-surface p-8 text-center font-body text-on-surface-variant">
        Database connection unavailable.
      </div>
    );
  }

  const { data: convRows, error } = await db
    .from("support_conversations")
    .select(
      "id, user_id, customer_name, customer_email, customer_phone, subject, page_url, page_title, status, unread_by_admin, unread_by_customer, last_message_preview, last_message_sender, last_message_at, created_at"
    )
    .order("last_message_at", { ascending: false })
    .limit(100);

  if (error) {
    return (
      <SupportInboxClient
        initialConversations={[]}
        initialMessages={[]}
        initialSelectedId={null}
        migrationMissing={true}
      />
    );
  }

  const conversations = (convRows ?? []) as AdminSupportConversation[];
  const firstId = conversations[0]?.id ?? null;
  let initialMessages: AdminSupportMessage[] = [];

  if (firstId) {
    const { data: msgRows } = await db
      .from("support_messages")
      .select(
        "id, conversation_id, sender_role, sender_name, body, email_sent, created_at"
      )
      .eq("conversation_id", firstId)
      .order("created_at", { ascending: true });
    initialMessages = (msgRows ?? []) as AdminSupportMessage[];

    // Mark the initially selected conversation read
    if (conversations[0] && conversations[0].unread_by_admin > 0) {
      await db
        .from("support_conversations")
        .update({ unread_by_admin: 0 })
        .eq("id", firstId);
      conversations[0].unread_by_admin = 0;
    }
  }

  return (
    <SupportInboxClient
      initialConversations={conversations}
      initialMessages={initialMessages}
      initialSelectedId={firstId}
    />
  );
}
