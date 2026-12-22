import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import { InquiriesManagerClient } from "@/components/admin/inquiries-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminInquiriesPage() {
  await requireAdminPage("orders.read");
  const { db } = await getAdminDb();
  if (!db) return null;

  const [pullsRes, contactsRes] = await Promise.all([
    db
      .from("junkyard_pull_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    db
      .from("contact_inquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  return (
    <InquiriesManagerClient
      initialPulls={pullsRes.data ?? []}
      initialContacts={contactsRes.data ?? []}
    />
  );
}
