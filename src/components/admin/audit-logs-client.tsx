"use client";

import { useMemo, useState } from "react";
import { Activity, Search } from "lucide-react";

export interface AdminAuditLogEntry {
  id: string;
  createdAt: string;
  actorLabel: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown>;
}

function classifyLog(action: string): "catalog" | "orders" | "settings" | "other" {
  const a = action.toLowerCase();
  if (
    a.startsWith("product") ||
    a.startsWith("inventory") ||
    a.startsWith("brand") ||
    a.startsWith("category") ||
    a.startsWith("junkyard")
  ) {
    return "catalog";
  }
  if (
    a.startsWith("order") ||
    a.startsWith("pull_request") ||
    a.startsWith("contact") ||
    a.startsWith("payment") ||
    a.startsWith("coupon")
  ) {
    return "orders";
  }
  if (
    a.startsWith("store_settings") ||
    a.startsWith("shipping") ||
    a.startsWith("rbac") ||
    a.startsWith("customer")
  ) {
    return "settings";
  }
  return "other";
}

function humanizeAction(action: string) {
  return action
    .replace(/[._]/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function summarizeMetadata(meta: Record<string, unknown>): string {
  const entries = Object.entries(meta).filter(
    ([, v]) => v !== null && v !== undefined && v !== ""
  );
  if (entries.length === 0) return "—";
  return entries
    .slice(0, 4)
    .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
    .join(" · ");
}

export function AuditLogsClient({
  initialLogs,
}: {
  initialLogs: AdminAuditLogEntry[];
}) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<
    "all" | "catalog" | "orders" | "settings"
  >("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialLogs.filter((log) => {
      if (group !== "all" && classifyLog(log.action) !== group) return false;
      if (!q) return true;
      return (
        log.action.toLowerCase().includes(q) ||
        log.entityType.toLowerCase().includes(q) ||
        log.actorLabel.toLowerCase().includes(q) ||
        summarizeMetadata(log.metadata).toLowerCase().includes(q)
      );
    });
  }, [initialLogs, query, group]);

  return (
    <div className="flex flex-col gap-5">
      {/* Clean Page Header */}
      <div>
        <h1 className="font-headline text-[24px] font-bold tracking-[-0.02em] text-on-surface sm:text-[28px]">
          Audit Logs
        </h1>
        <p className="mt-1 font-body text-[13.5px] text-on-surface-variant">
          Automatic history of admin changes, stock updates, order actions, and payment webhooks ({initialLogs.length} latest events).
        </p>
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-outline-variant/90 bg-surface p-3.5 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:flex-row sm:items-center">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search action, SKU, order, or detail..."
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-[13.5px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["all", "All Activity"],
              ["catalog", "Catalog & Stock"],
              ["orders", "Orders & Desk"],
              ["settings", "Settings & Shipping"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setGroup(key)}
              className={`rounded-lg px-3 py-1.5 font-body text-[12.5px] font-semibold transition-colors ${
                group === key
                  ? "bg-charcoal text-white"
                  : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Activity Feed */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-outline-variant/90 bg-surface px-6 py-16 text-center">
          <Activity className="h-9 w-9 text-on-surface-variant/35" />
          <p className="mt-3 font-headline text-[16px] font-semibold text-on-surface">
            No matching audit events
          </p>
          <p className="mt-1 max-w-sm font-body text-[13px] text-on-surface-variant">
            Changes you save across Products, Inventory, Orders, Shipping, and Settings are recorded here automatically.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Timeline Cards */}
          <div className="flex flex-col gap-2.5 md:hidden">
            {filtered.map((log) => (
              <div
                key={log.id}
                className="flex flex-col gap-1.5 rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-primary-container/80 px-2 py-0.5 font-body text-[11.5px] font-semibold text-on-primary-container">
                    {humanizeAction(log.action)}
                  </span>
                  <span className="font-mono text-[10.5px] text-on-surface-variant">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="font-body text-[12.5px] font-medium text-on-surface">
                  {log.actorLabel}{" "}
                  <span className="font-normal text-on-surface-variant">
                    · {log.entityType}
                  </span>
                </p>
                <p className="font-mono text-[11px] text-on-surface-variant">
                  {summarizeMetadata(log.metadata)}
                </p>
              </div>
            ))}
          </div>

          {/* Desktop Crisp Table */}
          <div className="hidden overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left font-body text-[13px]">
                <thead className="border-b border-outline-variant/80 bg-surface-container-low/70 text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  <tr>
                    <th className="px-4 py-3">Date &amp; Time</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Module</th>
                    <th className="px-4 py-3">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/70">
                  {filtered.map((log) => (
                    <tr
                      key={log.id}
                      className="transition-colors hover:bg-surface-container-low/60"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11.5px] text-on-surface-variant">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="rounded-md bg-primary-container/75 px-2 py-0.5 font-body text-[11.5px] font-semibold text-on-primary-container">
                          {humanizeAction(log.action)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-on-surface">
                        {log.actorLabel}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11.5px] text-on-surface-variant">
                        {log.entityType}
                      </td>
                      <td className="max-w-md truncate px-4 py-3 font-mono text-[11.5px] text-on-surface-variant">
                        {summarizeMetadata(log.metadata)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
