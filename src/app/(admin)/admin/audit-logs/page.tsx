import { Activity } from "lucide-react";
import { getAdminDb, requireAdminPage } from "@/lib/admin/server";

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
  const logs = logsRes.data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <span className="font-label text-label-sm uppercase tracking-wider text-primary">
          Security &amp; Compliance Trail
        </span>
        <h1 className="mt-0.5 font-headline text-headline-lg text-on-surface">
          Audit Logs ({logs.length})
        </h1>
      </div>

      <div className="overflow-hidden rounded border border-outline-variant bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body text-body-sm">
            <thead className="border-b border-outline-variant bg-surface-container-low font-label text-[11px] uppercase text-on-surface-variant">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {logs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-12 text-center text-on-surface-variant"
                  >
                    <Activity className="mx-auto mb-2 h-6 w-6 opacity-50" />
                    No audit events logged yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const actor = log.actor_id
                    ? actorById.get(log.actor_id)
                    : null;
                  return (
                    <tr key={log.id} className="hover:bg-surface-container-low">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-on-surface-variant">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        {actor ? actor.full_name || actor.email : "System / Webhook"}
                      </td>
                      <td className="px-4 py-3 font-mono text-mono-sm text-primary">
                        {log.action}
                      </td>
                      <td className="px-4 py-3">
                        {log.entity_type}
                        {log.entity_id ? ` · ${log.entity_id.slice(0, 8)}` : ""}
                      </td>
                      <td className="max-w-sm truncate px-4 py-3 font-mono text-[11px] text-on-surface-variant">
                        {JSON.stringify(log.metadata ?? {})}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
