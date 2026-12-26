"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Inbox,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Sparkles,
} from "lucide-react";

export interface AdminSupportConversation {
  id: string;
  user_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  subject: string;
  page_url: string | null;
  page_title: string | null;
  status: "open" | "waiting_customer" | "resolved";
  unread_by_admin: number;
  unread_by_customer: number;
  last_message_preview: string | null;
  last_message_sender: "customer" | "admin";
  last_message_at: string;
  created_at: string;
}

export interface AdminSupportMessage {
  id: string;
  conversation_id: string;
  sender_role: "customer" | "admin";
  sender_name: string;
  body: string;
  email_sent: boolean;
  created_at: string;
}

interface SupportInboxClientProps {
  initialConversations: AdminSupportConversation[];
  initialMessages: AdminSupportMessage[];
  initialSelectedId: string | null;
  migrationMissing?: boolean;
}

const QUICK_REPLIES = [
  {
    label: "Checking fitment",
    text: "Thanks for reaching out! Give me a few minutes to verify exact OEM fitment for your mower model/serial number and I'll confirm right back here.",
  },
  {
    label: "In stock & ready",
    text: "Yes, this unit/part is in stock and ready to ship from our Greenwich, OH warehouse. Let me know if you'd like help placing the order or confirming accessories.",
  },
  {
    label: "LTL Freight info",
    text: "Commercial mowers and engines ship via LTL freight with liftgate delivery available. The carrier will call ahead to schedule a delivery appointment once it leaves our dock.",
  },
  {
    label: "Order update",
    text: "I checked on your order — everything is moving on schedule. As soon as your tracking/BOL number is scanned by the carrier, you'll also see it on our Order Tracking page.",
  },
];

function formatRelativeTime(iso: string): string {
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60_000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(iso).toLocaleDateString([], {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

function formatMessageTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function SupportInboxClient({
  initialConversations,
  initialMessages,
  initialSelectedId,
  migrationMissing = false,
}: SupportInboxClientProps) {
  const [conversations, setConversations] =
    React.useState<AdminSupportConversation[]>(initialConversations);
  const [selectedId, setSelectedId] = React.useState<string | null>(
    initialSelectedId
  );
  const [messages, setMessages] =
    React.useState<AdminSupportMessage[]>(initialMessages);
  const [statusFilter, setStatusFilter] = React.useState<
    "all" | "open" | "waiting_customer" | "resolved"
  >("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [replyBody, setReplyBody] = React.useState("");
  const [loadingMessages, setLoadingMessages] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [updatingStatus, setUpdatingStatus] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [mobileShowThread, setMobileShowThread] = React.useState(
    Boolean(initialSelectedId)
  );

  const messagesEndRef = React.useRef<HTMLDivElement | null>(null);

  const selectedConv =
    conversations.find((c) => c.id === selectedId) ?? null;

  const fetchInbox = React.useCallback(
    async (opts?: {
      conversationId?: string | null;
      silent?: boolean;
    }) => {
      if (migrationMissing) return;
      if (!opts?.silent) setRefreshing(true);
      try {
        const qs = new URLSearchParams();
        if (opts?.conversationId) qs.set("conversationId", opts.conversationId);
        const res = await fetch(`/api/admin/support?${qs.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          conversations?: AdminSupportConversation[];
          messages?: AdminSupportMessage[];
        };
        if (Array.isArray(json.conversations)) {
          setConversations(json.conversations);
        }
        if (opts?.conversationId && Array.isArray(json.messages)) {
          setMessages(json.messages);
        }
      } catch {
        // Non-blocking background sync
      } finally {
        if (!opts?.silent) setRefreshing(false);
      }
    },
    [migrationMissing]
  );

  // Live background polling every 8 seconds while tab is visible
  React.useEffect(() => {
    if (migrationMissing) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void fetchInbox({ conversationId: selectedId, silent: true });
    }, 8000);
    return () => window.clearInterval(timer);
  }, [fetchInbox, selectedId, migrationMissing]);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, selectedId]);

  async function handleSelectConversation(conv: AdminSupportConversation) {
    setSelectedId(conv.id);
    setMobileShowThread(true);
    setError(null);
    setNotice(null);
    setLoadingMessages(true);
    try {
      const res = await fetch(
        `/api/admin/support?conversationId=${encodeURIComponent(conv.id)}`,
        { cache: "no-store" }
      );
      const json = (await res.json()) as {
        conversations?: AdminSupportConversation[];
        messages?: AdminSupportMessage[];
        error?: string;
      };
      if (!res.ok) {
        setError(json.error ?? "Failed to open conversation.");
        return;
      }
      if (Array.isArray(json.conversations)) {
        setConversations(json.conversations);
      }
      setMessages(Array.isArray(json.messages) ? json.messages : []);
    } catch {
      setError("Network error while loading messages.");
    } finally {
      setLoadingMessages(false);
    }
  }

  async function handleSendReply(markResolved = false) {
    if (!selectedConv || !replyBody.trim() || sending) return;
    setError(null);
    setNotice(null);
    setSending(true);
    try {
      const res = await fetch("/api/admin/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: selectedConv.id,
          body: replyBody.trim(),
          markResolved,
        }),
      });
      const json = (await res.json()) as {
        conversation?: AdminSupportConversation;
        message?: AdminSupportMessage;
        emailSent?: boolean;
        error?: string;
      };
      if (!res.ok || !json.message) {
        setError(json.error ?? "Failed to send reply.");
        return;
      }

      setReplyBody("");
      setMessages((prev) => [...prev, json.message!]);
      if (json.conversation) {
        setConversations((prev) => [
          json.conversation!,
          ...prev.filter((c) => c.id !== json.conversation!.id),
        ]);
      }
      setNotice(
        json.emailSent
          ? "Reply sent live to chat & emailed to customer."
          : "Reply sent live to customer chat."
      );
    } catch {
      setError("Network error while sending reply.");
    } finally {
      setSending(false);
    }
  }

  async function handleStatusToggle(
    nextStatus: "open" | "waiting_customer" | "resolved"
  ) {
    if (!selectedConv || updatingStatus) return;
    setUpdatingStatus(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: selectedConv.id,
          status: nextStatus,
        }),
      });
      const json = (await res.json()) as {
        conversation?: AdminSupportConversation;
        error?: string;
      };
      if (!res.ok || !json.conversation) {
        setError(json.error ?? "Failed to update conversation status.");
        return;
      }
      setConversations((prev) =>
        prev.map((c) => (c.id === json.conversation!.id ? json.conversation! : c))
      );
    } finally {
      setUpdatingStatus(false);
    }
  }

  const filteredConversations = conversations.filter((c) => {
    if (statusFilter !== "all" && c.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      return (
        c.customer_name.toLowerCase().includes(q) ||
        c.customer_email.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        (c.last_message_preview ?? "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openCount = conversations.filter((c) => c.status === "open").length;
  const unreadTotal = conversations.reduce(
    (sum, c) => sum + (c.unread_by_admin || 0),
    0
  );
  const resolvedCount = conversations.filter(
    (c) => c.status === "resolved"
  ).length;

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-label text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
            Sales &amp; Desk
          </span>
          <h1 className="mt-0.5 font-headline text-[26px] font-bold tracking-tight text-on-surface">
            Live Customer Support
          </h1>
          <p className="mt-1 font-body text-[13.5px] text-on-surface-variant">
            Answer storefront chat messages directly from here. Every reply appears live in the customer&apos;s chat window and sends an email copy when email is configured.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchInbox({ conversationId: selectedId })}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3.5 py-2 font-body text-[13px] font-semibold text-on-surface transition-colors hover:bg-surface-container disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
          />
          <span>Refresh Inbox</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-outline-variant/90 bg-surface px-4 py-3.5 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
          <p className="font-label text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
            Needs Reply (Open)
          </p>
          <p className="mt-1 font-headline text-[24px] font-bold tabular-nums text-on-surface">
            {openCount}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant/90 bg-surface px-4 py-3.5 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
          <p className="font-label text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
            Unread Messages
          </p>
          <p className="mt-1 font-headline text-[24px] font-bold tabular-nums text-primary">
            {unreadTotal}
          </p>
        </div>
        <div className="rounded-xl border border-outline-variant/90 bg-surface px-4 py-3.5 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
          <p className="font-label text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
            Resolved Threads
          </p>
          <p className="mt-1 font-headline text-[24px] font-bold tabular-nums text-on-surface">
            {resolvedCount}
          </p>
        </div>
      </div>

      {migrationMissing && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 font-body text-[13.5px] text-amber-950">
          <strong>Database setup needed:</strong> Run{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[12px]">
            supabase/migrations/010_support_chat.sql
          </code>{" "}
          in your Supabase SQL Editor to activate the live support chat tables.
        </div>
      )}

      {/* Split-Pane Helpdesk */}
      <div className="grid min-h-[600px] grid-cols-1 overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_2px_10px_rgba(16,24,20,0.05)] lg:grid-cols-12">
        {/* LEFT PANE: Conversations Queue */}
        <aside
          className={`flex flex-col border-b border-outline-variant/80 lg:col-span-4 lg:border-b-0 lg:border-r ${
            mobileShowThread && selectedConv ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="flex flex-col gap-2.5 border-b border-outline-variant/80 p-3.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search customer, email, or topic..."
                className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-[13px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["all", "All"],
                  ["open", "Needs Reply"],
                  ["waiting_customer", "Replied"],
                  ["resolved", "Resolved"],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setStatusFilter(val)}
                  className={`rounded-md px-2.5 py-1 font-body text-[11.5px] font-semibold transition-colors ${
                    statusFilter === val
                      ? "bg-primary text-white"
                      : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex max-h-[540px] flex-1 flex-col divide-y divide-outline-variant/60 overflow-y-auto">
            {filteredConversations.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
                <Inbox className="h-9 w-9 text-on-surface-variant/40" />
                <p className="mt-3 font-headline text-[15px] font-bold text-on-surface">
                  No conversations here
                </p>
                <p className="mt-1 font-body text-[12.5px] text-on-surface-variant">
                  When a shopper sends a question from the storefront &ldquo;Ask TurfCraft&rdquo; bubble, it pops in right here.
                </p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const active = conv.id === selectedId;
                const hasUnread = conv.unread_by_admin > 0;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => void handleSelectConversation(conv)}
                    className={`flex flex-col gap-1.5 px-4 py-3.5 text-left transition-colors ${
                      active
                        ? "bg-primary-container/45"
                        : "hover:bg-surface-container-low/70"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2">
                        {hasUnread && (
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-primary" />
                        )}
                        <span
                          className={`truncate font-body text-[13.5px] ${
                            hasUnread
                              ? "font-bold text-on-surface"
                              : "font-semibold text-on-surface"
                          }`}
                        >
                          {conv.customer_name}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-[10.5px] text-on-surface-variant">
                        {formatRelativeTime(conv.last_message_at)}
                      </span>
                    </div>

                    <p className="truncate font-body text-[12px] font-medium text-on-surface">
                      {conv.subject}
                    </p>

                    <div className="flex items-center justify-between gap-2">
                      <p className="line-clamp-1 font-body text-[12px] text-on-surface-variant">
                        {conv.last_message_sender === "admin" ? "You: " : ""}
                        {conv.last_message_preview}
                      </p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase ${
                          conv.status === "resolved"
                            ? "bg-emerald-100 text-emerald-800"
                            : conv.status === "waiting_customer"
                              ? "bg-slate-100 text-slate-700"
                              : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {conv.status === "resolved"
                          ? "Resolved"
                          : conv.status === "waiting_customer"
                            ? "Replied"
                            : "Open"}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* RIGHT PANE: Active Chat Thread & Reply Composer */}
        <section
          className={`flex flex-col lg:col-span-8 ${
            !mobileShowThread || !selectedConv ? "hidden lg:flex" : "flex"
          }`}
        >
          {!selectedConv ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-container/60 text-primary">
                <MessageSquare className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-headline text-[18px] font-bold text-on-surface">
                Select a conversation to reply
              </h2>
              <p className="mt-1 max-w-sm font-body text-[13.5px] text-on-surface-variant">
                Pick any customer thread on the left to read their full question, see which product page they asked from, and send an instant reply.
              </p>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-outline-variant/80 bg-surface-container-low/55 px-5 py-4">
                <div className="flex min-w-0 items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-outline-variant bg-surface text-on-surface lg:hidden"
                    aria-label="Back to inbox"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-headline text-[17px] font-bold text-on-surface">
                        {selectedConv.customer_name}
                      </h2>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          selectedConv.status === "resolved"
                            ? "bg-emerald-100 text-emerald-800"
                            : selectedConv.status === "waiting_customer"
                              ? "bg-primary-container text-primary"
                              : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {selectedConv.status === "resolved"
                          ? "Resolved"
                          : selectedConv.status === "waiting_customer"
                            ? "Replied"
                            : "Needs Reply"}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-[12px] text-on-surface-variant">
                      <a
                        href={`mailto:${selectedConv.customer_email}`}
                        className="inline-flex items-center gap-1 hover:text-primary hover:underline"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        <span>{selectedConv.customer_email}</span>
                      </a>
                      {selectedConv.customer_phone && (
                        <a
                          href={`tel:${selectedConv.customer_phone.replace(/[^+\d]/g, "")}`}
                          className="inline-flex items-center gap-1 hover:text-primary hover:underline"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span>{selectedConv.customer_phone}</span>
                        </a>
                      )}
                      {selectedConv.page_url && (
                        <Link
                          href={selectedConv.page_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded bg-primary-container/50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-primary hover:bg-primary-container"
                        >
                          <span>
                            Asked from:{" "}
                            {(selectedConv.page_title || selectedConv.page_url).slice(
                              0,
                              40
                            )}
                          </span>
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {selectedConv.status === "resolved" ? (
                    <button
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => void handleStatusToggle("open")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12.5px] font-semibold text-on-surface hover:bg-surface-container disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reopen</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => void handleStatusToggle("resolved")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-body text-[12.5px] font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Mark Resolved</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Messages Transcript */}
              <div className="flex max-h-[380px] min-h-[280px] flex-1 flex-col gap-3.5 overflow-y-auto bg-[#F7F8F6] p-5">
                {loadingMessages ? (
                  <div className="flex flex-1 items-center justify-center text-on-surface-variant">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isAdmin = msg.sender_role === "admin";
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          isAdmin ? "items-end" : "items-start"
                        }`}
                      >
                        <div className="mb-1 flex items-center gap-2 px-1 font-body text-[11px] text-on-surface-variant">
                          <span className="font-semibold text-on-surface">
                            {isAdmin ? msg.sender_name : selectedConv.customer_name}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatMessageTime(msg.created_at)}
                          </span>
                          {isAdmin && msg.email_sent && (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-emerald-800">
                              Emailed copy
                            </span>
                          )}
                        </div>

                        <div
                          className={`max-w-[82%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 font-body text-[13.5px] leading-relaxed shadow-2xs ${
                            isAdmin
                              ? "rounded-br-sm bg-primary text-white"
                              : "rounded-bl-sm border border-outline-variant/90 bg-surface text-on-surface"
                          }`}
                        >
                          {msg.body}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Replies + Reply Composer */}
              <div className="flex flex-col gap-2.5 border-t border-outline-variant/80 bg-surface p-4">
                {error && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 font-body text-[12.5px] text-red-700">
                    {error}
                  </div>
                )}
                {notice && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 font-body text-[12.5px] text-emerald-800">
                    {notice}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 font-label text-[10.5px] font-bold uppercase tracking-wider text-on-surface-variant">
                    <Sparkles className="h-3 w-3 text-primary" />
                    Quick Replies:
                  </span>
                  {QUICK_REPLIES.map((qr) => (
                    <button
                      key={qr.label}
                      type="button"
                      onClick={() => setReplyBody(qr.text)}
                      className="rounded-full border border-outline-variant bg-surface-container-low px-2.5 py-1 font-body text-[11.5px] font-medium text-on-surface-variant transition-colors hover:border-primary/40 hover:bg-surface hover:text-primary"
                    >
                      {qr.label}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={3}
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                      e.preventDefault();
                      void handleSendReply(false);
                    }
                  }}
                  placeholder={`Write a reply to ${selectedConv.customer_name}... (Ctrl+Enter to send)`}
                  className="w-full resize-none rounded-xl border border-outline-variant bg-surface-container-low p-3 font-body text-[13.5px] leading-relaxed text-on-surface focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-body text-[11.5px] text-on-surface-variant">
                    Delivers instantly to the customer&apos;s storefront chat window.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={sending || !replyBody.trim()}
                      onClick={() => void handleSendReply(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3.5 py-2 font-body text-[12.5px] font-semibold text-on-surface transition-colors hover:bg-surface-container disabled:opacity-45"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                      <span>Send &amp; Resolve</span>
                    </button>
                    <button
                      type="button"
                      disabled={sending || !replyBody.trim()}
                      onClick={() => void handleSendReply(false)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-body text-[13px] font-semibold text-white shadow-xs transition-[transform,background-color] hover:bg-secondary active:scale-[0.97] disabled:opacity-45"
                    >
                      {sending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      <span>{sending ? "Sending..." : "Send Reply"}</span>
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
