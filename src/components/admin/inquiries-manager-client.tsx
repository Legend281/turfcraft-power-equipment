"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Wrench,
  MessageSquare,
  CheckCircle2,
  Loader2,
  Search,
  Mail,
  Phone,
  ExternalLink,
  X,
  Inbox,
  Clock,
  CheckCheck,
} from "lucide-react";
import type {
  Database,
  InquiryStatus,
  PullRequestStatus,
} from "@/types/database";

type PullRow = Database["public"]["Tables"]["junkyard_pull_requests"]["Row"];
type ContactRow = Database["public"]["Tables"]["contact_inquiries"]["Row"];

interface InquiriesManagerClientProps {
  initialPulls: PullRow[];
  initialContacts: ContactRow[];
}

function pullStatusBadge(status: PullRequestStatus) {
  switch (status) {
    case "new":
      return "bg-amber-100 text-amber-900";
    case "reviewing":
      return "bg-blue-50 text-blue-800 border border-blue-200/70";
    case "quoted":
      return "bg-primary-container/80 text-on-primary-container";
    case "pulled":
      return "bg-emerald-50 text-emerald-800 border border-emerald-200/70";
    case "closed":
      return "bg-surface-container text-on-surface-variant";
  }
}

function contactStatusBadge(status: InquiryStatus) {
  switch (status) {
    case "new":
      return "bg-amber-100 text-amber-900";
    case "replied":
      return "bg-emerald-50 text-emerald-800 border border-emerald-200/70";
    case "closed":
      return "bg-surface-container text-on-surface-variant";
  }
}

function getContactAction(contact: string, subject: string) {
  const trimmed = contact.trim();
  if (trimmed.includes("@")) {
    return {
      type: "email" as const,
      href: `mailto:${trimmed}?subject=${encodeURIComponent(subject)}`,
      label: "Email Customer",
    };
  }
  const digits = trimmed.replace(/[^\d+]/g, "");
  if (digits.length >= 7) {
    return {
      type: "phone" as const,
      href: `tel:${digits}`,
      label: "Call Customer",
    };
  }
  return null;
}

export function InquiriesManagerClient({
  initialPulls,
  initialContacts,
}: InquiriesManagerClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"pulls" | "contacts">("pulls");
  const [pulls, setPulls] = useState(initialPulls);
  const [contacts, setContacts] = useState(initialContacts);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "open" | "new" | "resolved"
  >("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [pullDrafts, setPullDrafts] = useState<
    Record<string, { status: PullRequestStatus; quote: string; notes: string }>
  >(() =>
    Object.fromEntries(
      initialPulls.map((p) => [
        p.id,
        {
          status: p.status,
          quote:
            p.quoted_cents != null ? (p.quoted_cents / 100).toFixed(2) : "",
          notes: p.admin_notes ?? "",
        },
      ])
    )
  );

  const [contactDrafts, setContactDrafts] = useState<
    Record<string, { status: InquiryStatus; notes: string }>
  >(() =>
    Object.fromEntries(
      initialContacts.map((c) => [
        c.id,
        {
          status: c.status,
          notes: c.admin_notes ?? "",
        },
      ])
    )
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  // KPI Counts
  const openPullsCount = pulls.filter(
    (p) => p.status === "new" || p.status === "reviewing" || p.status === "quoted"
  ).length;
  const newContactsCount = contacts.filter((c) => c.status === "new").length;
  const quotedOrPulledCount = pulls.filter(
    (p) => p.status === "quoted" || p.status === "pulled"
  ).length;
  const resolvedTotalCount =
    pulls.filter((p) => p.status === "pulled" || p.status === "closed").length +
    contacts.filter((c) => c.status === "replied" || c.status === "closed")
      .length;

  const filteredPulls = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pulls.filter((p) => {
      if (statusFilter === "new" && p.status !== "new") return false;
      if (
        statusFilter === "open" &&
        (p.status === "closed" || p.status === "pulled")
      ) {
        return false;
      }
      if (
        statusFilter === "resolved" &&
        p.status !== "pulled" &&
        p.status !== "closed"
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.ticket_code.toLowerCase().includes(q) ||
        p.requester_name.toLowerCase().includes(q) ||
        p.requester_contact.toLowerCase().includes(q) ||
        (p.donor_stock_number?.toLowerCase().includes(q) ?? false) ||
        (p.mower_brand?.toLowerCase().includes(q) ?? false) ||
        (p.mower_model?.toLowerCase().includes(q) ?? false) ||
        p.part_needed.toLowerCase().includes(q)
      );
    });
  }, [pulls, query, statusFilter]);

  const filteredContacts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return contacts.filter((c) => {
      if (statusFilter === "new" && c.status !== "new") return false;
      if (statusFilter === "open" && c.status === "closed") return false;
      if (
        statusFilter === "resolved" &&
        c.status !== "replied" &&
        c.status !== "closed"
      ) {
        return false;
      }
      if (!q) return true;
      return (
        c.full_name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.topic.toLowerCase().includes(q) ||
        (c.equipment_brand?.toLowerCase().includes(q) ?? false) ||
        (c.model_or_mpn?.toLowerCase().includes(q) ?? false) ||
        c.message.toLowerCase().includes(q)
      );
    });
  }, [contacts, query, statusFilter]);

  const savePull = async (p: PullRow) => {
    const draft = pullDrafts[p.id];
    if (!draft) return;
    setBusyId(p.id);
    try {
      const res = await fetch("/api/admin/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "pull_request",
          id: p.id,
          status: draft.status,
          quotedCents: draft.quote.trim()
            ? Math.round(Number(draft.quote) * 100)
            : null,
          adminNotes: draft.notes.trim() || null,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setPulls((prev) => prev.map((row) => (row.id === p.id ? json.item : row)));
        showToast(`Pull request ${p.ticket_code} updated.`);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const saveContact = async (c: ContactRow) => {
    const draft = contactDrafts[c.id];
    if (!draft) return;
    setBusyId(c.id);
    try {
      const res = await fetch("/api/admin/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "contact_inquiry",
          id: c.id,
          status: draft.status,
          adminNotes: draft.notes.trim() || null,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setContacts((prev) =>
          prev.map((row) => (row.id === c.id ? json.item : row))
        );
        showToast(`Updated inquiry from ${c.full_name}.`);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Clean Page Header */}
      <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-headline text-[24px] font-bold tracking-[-0.02em] text-on-surface sm:text-[28px]">
            Inquiries &amp; Pulls
          </h1>
          <p className="mt-1 font-body text-[13.5px] text-on-surface-variant">
            Respond to custom salvage part pull tickets from /junkyard and parts-counter messages from /contact.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/junkyard"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3.5 py-2 font-body text-[13px] font-semibold text-on-surface shadow-xs hover:bg-surface-container"
          >
            <ExternalLink className="h-3.5 w-3.5 text-on-surface-variant" />
            <span>Junkyard Form</span>
          </Link>
          <Link
            href="/contact"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3.5 py-2 font-body text-[13px] font-semibold text-on-surface shadow-xs hover:bg-surface-container"
          >
            <ExternalLink className="h-3.5 w-3.5 text-on-surface-variant" />
            <span>Contact Page</span>
          </Link>
        </div>
      </div>

      {/* Feedback Toast */}
      {toast && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary-container px-4 py-2.5 font-body text-[13px] font-medium text-on-primary-container">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {toast}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Band 1: 4 Actionable KPI Tiles (2×2 Mobile Bento, 4-col Desktop) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <button
          type="button"
          onClick={() => {
            setTab("pulls");
            setStatusFilter("open");
          }}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            tab === "pulls" && statusFilter === "open"
              ? "border-amber-500 ring-1 ring-amber-400/30"
              : "border-outline-variant/90 hover:border-amber-400"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Open Pull Tickets
            </span>
            <Wrench className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-amber-700 sm:text-[30px]">
            {openPullsCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            {pulls.length} total junkyard pulls
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab("contacts");
            setStatusFilter("new");
          }}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            tab === "contacts" && statusFilter === "new"
              ? "border-primary/50 ring-1 ring-primary/15"
              : "border-outline-variant/90 hover:border-primary/35"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              New Messages
            </span>
            <Inbox className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {newContactsCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            {contacts.length} total contact inquiries
          </p>
        </button>

        <div className="flex flex-col justify-between rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Quoted / Pulled
            </span>
            <Clock className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {quotedOrPulledCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Active yard pull quotes
          </p>
        </div>

        <button
          type="button"
          onClick={() => setStatusFilter("resolved")}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            statusFilter === "resolved"
              ? "border-emerald-500 ring-1 ring-emerald-400/30"
              : "border-outline-variant/90 hover:border-emerald-400"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Resolved / Replied
            </span>
            <CheckCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {resolvedTotalCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Completed tickets &amp; messages
          </p>
        </button>
      </div>

      {/* Band 2: Desk Switcher + Search & Status Chips */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-outline-variant/90 bg-surface p-1 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
            <button
              type="button"
              onClick={() => setTab("pulls")}
              className={`inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 font-body text-[13px] font-semibold transition-colors ${
                tab === "pulls"
                  ? "bg-primary text-white shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
              Junkyard Pulls
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                  tab === "pulls"
                    ? "bg-white/20 text-white"
                    : "bg-surface-container text-on-surface-variant"
                }`}
              >
                {pulls.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTab("contacts")}
              className={`inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 font-body text-[13px] font-semibold transition-colors ${
                tab === "contacts"
                  ? "bg-primary text-white shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Contact Messages
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                  tab === "contacts"
                    ? "bg-white/20 text-white"
                    : "bg-surface-container text-on-surface-variant"
                }`}
              >
                {contacts.length}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["all", "All"],
                ["open", "Open"],
                ["new", "New Only"],
                ["resolved", "Resolved"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`rounded-lg px-3 py-1.5 font-body text-[12.5px] font-semibold transition-colors ${
                  statusFilter === key
                    ? "bg-charcoal text-white"
                    : "border border-outline-variant/90 bg-surface text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-outline-variant/90 bg-surface p-3.5 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === "pulls"
                  ? "Search ticket #, customer, donor stock #, model, or part..."
                  : "Search customer name, email, brand, MPN, or message..."
              }
              className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-[13.5px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </div>
        </div>
      </div>

      {/* Band 3: Ticket / Inquiry Cards */}
      {tab === "pulls" ? (
        filteredPulls.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-outline-variant/90 bg-surface px-6 py-16 text-center">
            <Wrench className="h-9 w-9 text-on-surface-variant/35" />
            <p className="mt-3 font-headline text-[16px] font-semibold text-on-surface">
              {pulls.length === 0
                ? "No Junkyard Pull Requests yet"
                : "No pull tickets match your filter"}
            </p>
            <p className="mt-1 max-w-sm font-body text-[13px] text-on-surface-variant">
              Submissions from the storefront /junkyard Custom Part Pull Desk appear here automatically with ticket numbers and donor stock #s.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3.5">
            {filteredPulls.map((p) => {
              const draft = pullDrafts[p.id] ?? {
                status: p.status,
                quote: "",
                notes: "",
              };
              const replyAction = getContactAction(
                p.requester_contact,
                `TurfCraft Pull Request ${p.ticket_code}`
              );
              return (
                <article
                  key={p.id}
                  className="rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)]"
                >
                  <div className="flex flex-col justify-between gap-5 lg:flex-row">
                    {/* Customer & Part Request */}
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[13px] font-bold text-primary">
                          {p.ticket_code}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 font-body text-[11px] font-semibold capitalize ${pullStatusBadge(
                            p.status
                          )}`}
                        >
                          {p.status}
                        </span>
                        {p.donor_stock_number && (
                          <span className="rounded-md bg-charcoal px-2 py-0.5 font-mono text-[11px] font-semibold text-accent">
                            Donor {p.donor_stock_number}
                          </span>
                        )}
                        <span className="font-mono text-[11px] text-on-surface-variant">
                          {new Date(p.created_at).toLocaleString()}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="font-headline text-[16px] font-bold text-on-surface">
                            {p.requester_name}
                          </h3>
                          <p className="font-body text-[13px] text-on-surface-variant">
                            {p.requester_contact}
                            {(p.mower_brand || p.mower_model) &&
                              ` · Machine: ${[p.mower_brand, p.mower_model]
                                .filter(Boolean)
                                .join(" ")}`}
                          </p>
                        </div>

                        {replyAction && (
                          <a
                            href={replyAction.href}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 font-body text-[12px] font-semibold text-on-surface hover:border-primary hover:text-primary"
                          >
                            {replyAction.type === "email" ? (
                              <Mail className="h-3.5 w-3.5 text-primary" />
                            ) : (
                              <Phone className="h-3.5 w-3.5 text-primary" />
                            )}
                            {replyAction.label}
                          </a>
                        )}
                      </div>

                      <p className="rounded-lg border border-outline-variant/70 bg-surface-container-low/70 p-3.5 font-body text-[13.5px] leading-relaxed text-on-surface">
                        {p.part_needed}
                      </p>
                    </div>

                    {/* Response & Quote Controls */}
                    <div className="flex w-full shrink-0 flex-col gap-2.5 rounded-xl border border-outline-variant/70 bg-surface-container-low/40 p-3.5 lg:w-80">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block font-body text-[11px] font-semibold text-on-surface-variant">
                            Status
                          </label>
                          <select
                            aria-label="Pull request status"
                            value={draft.status}
                            onChange={(e) =>
                              setPullDrafts((prev) => ({
                                ...prev,
                                [p.id]: {
                                  ...draft,
                                  status: e.target.value as PullRequestStatus,
                                },
                              }))
                            }
                            className="w-full rounded-lg border border-outline-variant bg-surface px-2.5 py-2 font-body text-[13px]"
                          >
                            <option value="new">New</option>
                            <option value="reviewing">Reviewing</option>
                            <option value="quoted">Quoted</option>
                            <option value="pulled">Pulled</option>
                            <option value="closed">Closed</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block font-body text-[11px] font-semibold text-on-surface-variant">
                            Part Quote ($)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0.00"
                            value={draft.quote}
                            onChange={(e) =>
                              setPullDrafts((prev) => ({
                                ...prev,
                                [p.id]: { ...draft, quote: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-outline-variant bg-surface px-2.5 py-2 font-mono text-[13px]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block font-body text-[11px] font-semibold text-on-surface-variant">
                          Internal Shop Notes
                        </label>
                        <input
                          type="text"
                          placeholder="Pulled from shelf, texted quote..."
                          value={draft.notes}
                          onChange={(e) =>
                            setPullDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...draft, notes: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-[13px]"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => savePull(p)}
                        className="mt-0.5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 font-body text-[12.5px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] hover:bg-secondary active:scale-[0.98] disabled:opacity-60"
                      >
                        {busyId === p.id && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        Save Ticket Update
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : filteredContacts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-outline-variant/90 bg-surface px-6 py-16 text-center">
          <MessageSquare className="h-9 w-9 text-on-surface-variant/35" />
          <p className="mt-3 font-headline text-[16px] font-semibold text-on-surface">
            {contacts.length === 0
              ? "No Contact Messages yet"
              : "No contact messages match your filter"}
          </p>
          <p className="mt-1 max-w-sm font-body text-[13px] text-on-surface-variant">
            Customer parts-lookup questions and dealership inquiries sent from /contact appear here automatically.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3.5">
          {filteredContacts.map((c) => {
            const draft = contactDrafts[c.id] ?? {
              status: c.status,
              notes: "",
            };
            return (
              <article
                key={c.id}
                className="rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)]"
              >
                <div className="flex flex-col justify-between gap-5 lg:flex-row">
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-primary-container/80 px-2 py-0.5 font-body text-[11px] font-semibold uppercase text-on-primary-container">
                        {c.topic}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 font-body text-[11px] font-semibold capitalize ${contactStatusBadge(
                          c.status
                        )}`}
                      >
                        {c.status}
                      </span>
                      <span className="font-mono text-[11px] text-on-surface-variant">
                        {new Date(c.created_at).toLocaleString()}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-headline text-[16px] font-bold text-on-surface">
                          {c.full_name}
                        </h3>
                        <p className="font-body text-[13px] text-on-surface-variant">
                          {c.email}
                          {c.phone ? ` · ${c.phone}` : ""}
                        </p>
                      </div>

                      <div className="flex gap-1.5">
                        <a
                          href={`mailto:${c.email}?subject=${encodeURIComponent(
                            `Re: ${c.topic} — TurfCraft Power Equipment`
                          )}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 font-body text-[12px] font-semibold text-on-surface hover:border-primary hover:text-primary"
                        >
                          <Mail className="h-3.5 w-3.5 text-primary" />
                          Email Reply
                        </a>
                        {c.phone && (
                          <a
                            href={`tel:${c.phone}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 font-body text-[12px] font-semibold text-on-surface hover:border-primary hover:text-primary"
                          >
                            <Phone className="h-3.5 w-3.5 text-primary" />
                            Call
                          </a>
                        )}
                      </div>
                    </div>

                    {(c.equipment_brand || c.model_or_mpn) && (
                      <p className="font-mono text-[12px] font-semibold text-primary">
                        Equipment:{" "}
                        {[c.equipment_brand, c.model_or_mpn]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}

                    <p className="rounded-lg border border-outline-variant/70 bg-surface-container-low/70 p-3.5 font-body text-[13.5px] leading-relaxed text-on-surface">
                      {c.message}
                    </p>
                  </div>

                  {/* Response Controls */}
                  <div className="flex w-full shrink-0 flex-col gap-2.5 rounded-xl border border-outline-variant/70 bg-surface-container-low/40 p-3.5 lg:w-72">
                    <div>
                      <label className="mb-1 block font-body text-[11px] font-semibold text-on-surface-variant">
                        Status
                      </label>
                      <select
                        aria-label="Contact inquiry status"
                        value={draft.status}
                        onChange={(e) =>
                          setContactDrafts((prev) => ({
                            ...prev,
                            [c.id]: {
                              ...draft,
                              status: e.target.value as InquiryStatus,
                            },
                          }))
                        }
                        className="w-full rounded-lg border border-outline-variant bg-surface px-2.5 py-2 font-body text-[13px]"
                      >
                        <option value="new">New</option>
                        <option value="replied">Replied</option>
                        <option value="closed">Closed</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block font-body text-[11px] font-semibold text-on-surface-variant">
                        Internal Notes
                      </label>
                      <input
                        type="text"
                        placeholder="Emailed part link, called back..."
                        value={draft.notes}
                        onChange={(e) =>
                          setContactDrafts((prev) => ({
                            ...prev,
                            [c.id]: { ...draft, notes: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-[13px]"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => saveContact(c)}
                      className="mt-0.5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 font-body text-[12.5px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] hover:bg-secondary active:scale-[0.98] disabled:opacity-60"
                    >
                      {busyId === c.id && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      Save Inquiry Update
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
