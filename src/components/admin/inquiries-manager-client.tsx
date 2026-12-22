"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Wrench, MessageSquare, CheckCircle2, Loader2 } from "lucide-react";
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

export function InquiriesManagerClient({
  initialPulls,
  initialContacts,
}: InquiriesManagerClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"pulls" | "contacts">("pulls");
  const [pulls, setPulls] = useState(initialPulls);
  const [contacts, setContacts] = useState(initialContacts);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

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

  const savePull = async (id: string) => {
    const draft = pullDrafts[id];
    if (!draft) return;
    setBusyId(id);
    setSavedId(null);
    try {
      const res = await fetch("/api/admin/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "pull_request",
          id,
          status: draft.status,
          quotedCents: draft.quote.trim()
            ? Math.round(Number(draft.quote) * 100)
            : null,
          adminNotes: draft.notes.trim() || null,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setPulls((prev) => prev.map((p) => (p.id === id ? json.item : p)));
        setSavedId(id);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  const saveContact = async (id: string) => {
    const draft = contactDrafts[id];
    if (!draft) return;
    setBusyId(id);
    setSavedId(null);
    try {
      const res = await fetch("/api/admin/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "contact_inquiry",
          id,
          status: draft.status,
          adminNotes: draft.notes.trim() || null,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setContacts((prev) => prev.map((c) => (c.id === id ? json.item : c)));
        setSavedId(id);
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="font-label text-label-sm uppercase tracking-wider text-primary">
            Parts Counter &amp; Salvage Desk
          </span>
          <h1 className="mt-0.5 font-headline text-headline-lg text-on-surface">
            Inquiries &amp; Junkyard Pull Requests
          </h1>
        </div>

        <div className="flex items-center gap-1 rounded border border-outline-variant bg-surface p-1 self-start">
          <button
            type="button"
            onClick={() => setTab("pulls")}
            className={`inline-flex items-center gap-1.5 rounded-sm px-4 py-1.5 font-label text-label-md ${
              tab === "pulls"
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Wrench className="h-3.5 w-3.5" />
            Junkyard Pulls ({pulls.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("contacts")}
            className={`inline-flex items-center gap-1.5 rounded-sm px-4 py-1.5 font-label text-label-md ${
              tab === "contacts"
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Contact Counter ({contacts.length})
          </button>
        </div>
      </div>

      {tab === "pulls" ? (
        pulls.length === 0 ? (
          <div className="rounded border border-outline-variant bg-surface p-12 text-center">
            <p className="font-title text-title-md text-on-surface">
              No Junkyard Pull Requests Yet
            </p>
            <p className="mt-1 font-body text-body-sm text-on-surface-variant">
              Submissions from the storefront `/junkyard` Custom Part Pull Desk
              will appear here with ticket codes and donor stock numbers.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {pulls.map((p) => {
              const draft = pullDrafts[p.id] ?? {
                status: p.status,
                quote: "",
                notes: "",
              };
              return (
                <div
                  key={p.id}
                  className="rounded border border-outline-variant bg-surface p-5"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row">
                    <div className="flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-mono-sm font-semibold text-primary">
                          {p.ticket_code}
                        </span>
                        {p.donor_stock_number && (
                          <span className="rounded bg-charcoal px-2 py-0.5 font-mono text-[11px] text-accent">
                            Donor: {p.donor_stock_number}
                          </span>
                        )}
                        <span className="font-body text-[12px] text-on-surface-variant">
                          {new Date(p.created_at).toLocaleString()}
                        </span>
                      </div>
                      <h3 className="font-title text-title-md text-on-surface">
                        {p.requester_name} ·{" "}
                        <span className="font-normal text-on-surface-variant">
                          {p.requester_contact}
                        </span>
                      </h3>
                      {(p.mower_brand || p.mower_model) && (
                        <p className="font-body text-body-sm text-on-surface-variant">
                          Machine: {[p.mower_brand, p.mower_model].filter(Boolean).join(" ")}
                        </p>
                      )}
                      <p className="rounded border border-outline-variant bg-surface-container-low p-3 font-body text-body-sm text-on-surface">
                        {p.part_needed}
                      </p>
                    </div>

                    <div className="flex w-full flex-col gap-2.5 lg:w-80">
                      <div className="grid grid-cols-2 gap-2">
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
                          className="rounded border border-outline-variant px-2.5 py-2 font-body text-body-sm"
                        >
                          <option value="new">New</option>
                          <option value="reviewing">Reviewing</option>
                          <option value="quoted">Quoted</option>
                          <option value="pulled">Pulled</option>
                          <option value="closed">Closed</option>
                        </select>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="Quote $"
                          value={draft.quote}
                          onChange={(e) =>
                            setPullDrafts((prev) => ({
                              ...prev,
                              [p.id]: { ...draft, quote: e.target.value },
                            }))
                          }
                          className="rounded border border-outline-variant px-2.5 py-2 font-mono text-mono-sm"
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Yard tech notes..."
                        value={draft.notes}
                        onChange={(e) =>
                          setPullDrafts((prev) => ({
                            ...prev,
                            [p.id]: { ...draft, notes: e.target.value },
                          }))
                        }
                        className="rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
                      />
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => savePull(p.id)}
                        className="inline-flex items-center justify-center gap-1.5 rounded bg-primary px-3 py-2 font-label text-label-sm text-on-primary hover:bg-secondary disabled:opacity-60"
                      >
                        {busyId === p.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : savedId === p.id ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : null}
                        {savedId === p.id ? "Saved" : "Update Ticket"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : contacts.length === 0 ? (
        <div className="rounded border border-outline-variant bg-surface p-12 text-center">
          <p className="font-title text-title-md text-on-surface">
            No Contact Inquiries Yet
          </p>
          <p className="mt-1 font-body text-body-sm text-on-surface-variant">
            Parts counter inquiries submitted via `/contact` will appear here.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {contacts.map((c) => {
            const draft = contactDrafts[c.id] ?? {
              status: c.status,
              notes: "",
            };
            return (
              <div
                key={c.id}
                className="rounded border border-outline-variant bg-surface p-5"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row">
                  <div className="flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-primary-container px-2 py-0.5 font-label text-[11px] uppercase text-on-primary-container">
                        {c.topic}
                      </span>
                      <span className="font-body text-[12px] text-on-surface-variant">
                        {new Date(c.created_at).toLocaleString()}
                      </span>
                    </div>
                    <h3 className="font-title text-title-md text-on-surface">
                      {c.full_name} ·{" "}
                      <span className="font-normal text-on-surface-variant">
                        {c.email}
                        {c.phone ? ` · ${c.phone}` : ""}
                      </span>
                    </h3>
                    {(c.equipment_brand || c.model_or_mpn) && (
                      <p className="font-mono text-mono-sm text-primary">
                        {[c.equipment_brand, c.model_or_mpn]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                    <p className="rounded border border-outline-variant bg-surface-container-low p-3 font-body text-body-sm text-on-surface">
                      {c.message}
                    </p>
                  </div>

                  <div className="flex w-full flex-col gap-2.5 lg:w-72">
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
                      className="rounded border border-outline-variant px-2.5 py-2 font-body text-body-sm"
                    >
                      <option value="new">New</option>
                      <option value="replied">Replied</option>
                      <option value="closed">Closed</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Staff response notes..."
                      value={draft.notes}
                      onChange={(e) =>
                        setContactDrafts((prev) => ({
                          ...prev,
                          [c.id]: { ...draft, notes: e.target.value },
                        }))
                      }
                      className="rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
                    />
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => saveContact(c.id)}
                      className="inline-flex items-center justify-center gap-1.5 rounded bg-primary px-3 py-2 font-label text-label-sm text-on-primary hover:bg-secondary disabled:opacity-60"
                    >
                      {busyId === c.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : savedId === c.id ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : null}
                      {savedId === c.id ? "Saved" : "Update Inquiry"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
