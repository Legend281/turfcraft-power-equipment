import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import {
  AuditLogsClient,
  type AdminAuditLogEntry,
} from "@/components/admin/audit-logs-client";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogsPage() {
  await requireAdminPage("audit.read");
  const { db } = await getAdminDb();
  if (!db) return null;

  const [logsRes, profilesRes] = await Promise.all([
    db
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(150),
    db.from("profiles").select("id, email, full_name"),
  ]);

  const actorById = new Map((profilesRes.data ?? []).map((p) => [p.id, p]));
  const entries: AdminAuditLogEntry[] = (logsRes.data ?? []).map((log) => {
    const actor = log.actor_id ? actorById.get(log.actor_id) : null;
    return {
      id: log.id,
      createdAt: log.created_at,
      actorLabel: actor ? actor.full_name || actor.email : "System / Webhook",
      action: log.action,
      entityType: log.entity_type,
      entityId: log.entity_id,
      metadata:
        log.metadata &&
        typeof log.metadata === "object" &&
        !Array.isArray(log.metadata)
          ? (log.metadata as Record<string, unknown>)
          : {},
    };
  });

  return <AuditLogsClient initialLogs={entries} />;
}
