"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  Loader2,
  MessageCircle,
  Plus,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useStorefront } from "./storefront-provider";

const STORAGE_KEY = "tc_support_session_v1";

interface SupportConversationItem {
  id: string;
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

interface SupportMessageItem {
  id: string;
  conversation_id: string;
  sender_role: "customer" | "admin";
  sender_name: string;
  body: string;
  created_at: string;
}

const STARTER_TOPICS = [
  "Check part fitment for my mower",
  "Freight & delivery quote",
  "Used mower condition & hours",
  "Order status or tracking help",
];

function formatChatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function getCleanPageTitle(): string {
  if (typeof document === "undefined") return "";
  return document.title
    .replace(/\s*[|\-–—]\s*TurfCraft Power Equipment.*$/i, "")
    .trim();
}

export function SupportChatWidget() {
  const pathname = usePathname();
  const { currentUser, storeSettings } = useStorefront();

  const [open, setOpen] = React.useState(false);
  const [view, setView] = React.useState<"start" | "thread" | "history">("start");
  const [accessToken, setAccessToken] = React.useState<string>("");
  const [activeConversation, setActiveConversation] =
    React.useState<SupportConversationItem | null>(null);
  const [conversations, setConversations] = React.useState<
    SupportConversationItem[]
  >([]);
  const [messages, setMessages] = React.useState<SupportMessageItem[]>([]);
  const [unreadCount, setUnreadCount] = React.useState(0);

  // Start form state
  const [customerName, setCustomerName] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [firstMessage, setFirstMessage] = React.useState("");

  // Active thread reply state
  const [replyText, setReplyText] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [loadingThread, setLoadingThread] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const messagesEndRef = React.useRef<HTMLDivElement | null>(null);

  // Pre-fill signed-in user identity
  React.useEffect(() => {
    if (currentUser) {
      setCustomerName((prev) => prev || currentUser.fullName || "");
      setCustomerEmail((prev) => prev || currentUser.email || "");
      setCustomerPhone((prev) => prev || currentUser.phone || "");
    }
  }, [currentUser]);

  // Load saved guest token from localStorage + listen for open-support event or ?support=open
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { accessToken?: string };
        if (parsed.accessToken) {
          setAccessToken(parsed.accessToken);
        }
      }
    } catch {
      // Ignore storage restrictions
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get("support") === "open") {
      setOpen(true);
    }

    const onOpenEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<{ conversationId?: string }>).detail;
      setOpen(true);
      if (detail?.conversationId) {
        void loadConversation({
          conversationId: detail.conversationId,
          markRead: true,
        });
      }
    };

    window.addEventListener("turfcraft:open-support", onOpenEvent);
    return () =>
      window.removeEventListener("turfcraft:open-support", onOpenEvent);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadConversation = React.useCallback(
    async (opts?: {
      tokenOverride?: string;
      conversationId?: string;
      markRead?: boolean;
      silent?: boolean;
    }) => {
      const tok = opts?.tokenOverride ?? accessToken;
      const convId = opts?.conversationId;
      if (!tok && !currentUser && !convId) return;

      if (!opts?.silent) setLoadingThread(true);
      try {
        const qs = new URLSearchParams();
        if (convId) {
          qs.set("conversationId", convId);
        } else if (tok) {
          qs.set("token", tok);
        }
        if (opts?.markRead) qs.set("markRead", "1");

        const res = await fetch(`/api/support/conversations?${qs.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          conversation: SupportConversationItem | null;
          conversations: SupportConversationItem[];
          messages: SupportMessageItem[];
        };

        const list = Array.isArray(json.conversations) ? json.conversations : [];
        setConversations(list);

        if (json.conversation) {
          setActiveConversation(json.conversation);
          setMessages(Array.isArray(json.messages) ? json.messages : []);
          if (!opts?.silent) {
            setView("thread");
          }
        }

        const totalUnread = list.reduce(
          (sum, c) => sum + (c.unread_by_customer || 0),
          0
        );
        setUnreadCount(opts?.markRead ? 0 : totalUnread);
      } catch {
        // Non-blocking polling failure
      } finally {
        if (!opts?.silent) setLoadingThread(false);
      }
    },
    [accessToken, currentUser]
  );

  // Initial sync once token or user is known
  React.useEffect(() => {
    if (!accessToken && !currentUser) return;
    void loadConversation({ markRead: open, silent: !open });
  }, [accessToken, currentUser, open, loadConversation]);

  // Live polling: fast (5s) when open on a thread; lightweight (30s) when closed for unread badge
  React.useEffect(() => {
    if (!accessToken && !currentUser) return;
    const intervalMs = open && view === "thread" ? 5000 : 30000;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void loadConversation({
        conversationId: activeConversation?.id,
        markRead: open && view === "thread",
        silent: true,
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [open, view, accessToken, currentUser, activeConversation?.id, loadConversation]);

  // Auto-scroll to newest message when messages change
  React.useEffect(() => {
    if (open && view === "thread") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, open, view]);

  async function handleStartConversation(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (customerName.trim().length < 2) {
      setError("Please enter your name.");
      return;
    }
    if (!customerEmail.includes("@")) {
      setError("Please enter a valid email address so we can also email your reply.");
      return;
    }
    if (firstMessage.trim().length < 2) {
      setError("Please type your question.");
      return;
    }

    setSending(true);
    try {
      const pageTitle = getCleanPageTitle();
      const res = await fetch("/api/support/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          subject: subject.trim(),
          message: firstMessage.trim(),
          pageUrl: pathname || "/",
          pageTitle,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        accessToken?: string;
        conversation?: SupportConversationItem;
        messages?: SupportMessageItem[];
      };

      if (!res.ok || !json.conversation) {
        setError(json.error ?? "Unable to start chat right now. Please try again.");
        return;
      }

      if (json.accessToken) {
        setAccessToken(json.accessToken);
        try {
          window.localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
              conversationId: json.conversation.id,
              accessToken: json.accessToken,
            })
          );
        } catch {
          // Ignore storage error
        }
      }

      setActiveConversation(json.conversation);
      setMessages(json.messages ?? []);
      setConversations((prev) => [
        json.conversation!,
        ...prev.filter((c) => c.id !== json.conversation!.id),
      ]);
      setFirstMessage("");
      setSubject("");
      setView("thread");
    } catch {
      setError("Network error while sending message.");
    } finally {
      setSending(false);
    }
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeConversation || !replyText.trim() || sending) return;
    setError(null);

    const textToSend = replyText.trim();
    setSending(true);
    try {
      const res = await fetch("/api/support/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "message",
          conversationId: activeConversation.id,
          accessToken,
          message: textToSend,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        conversation?: SupportConversationItem;
        message?: SupportMessageItem;
      };

      if (!res.ok || !json.message) {
        setError(json.error ?? "Could not send message.");
        return;
      }

      setReplyText("");
      if (json.conversation) setActiveConversation(json.conversation);
      setMessages((prev) => [...prev, json.message!]);
    } catch {
      setError("Network error while sending message.");
    } finally {
      setSending(false);
    }
  }

  const pageContextLabel =
    pathname && pathname.startsWith("/products/")
      ? getCleanPageTitle() || "Current Product"
      : null;

  return (
    <div className="fixed bottom-4 right-4 z-40 sm:bottom-5 sm:right-5">
      {/* Expanded Chat Window */}
      {open && (
        <div
          role="dialog"
          aria-label="TurfCraft Customer Support Chat"
          className="mb-3 flex h-[540px] max-h-[calc(100vh-96px)] w-[calc(100vw-32px)] flex-col overflow-hidden rounded-2xl border border-outline-variant/90 bg-surface shadow-[0_24px_64px_rgba(12,24,18,0.22)] sm:w-[396px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 bg-[#14291E] px-4 py-3.5 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              {view === "thread" && conversations.length > 1 && (
                <button
                  type="button"
                  onClick={() => setView("history")}
                  aria-label="All conversations"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-white/75 hover:bg-white/10 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-accent">
                <MessageCircle className="h-4 w-4" />
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#14291E] bg-accent" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-headline text-[14.5px] font-bold leading-tight text-white">
                  TurfCraft Support Desk
                </p>
                <p className="truncate font-body text-[11px] text-white/70">
                  Ask anything · Replies appear live here &amp; by email
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {view !== "start" && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setView("start");
                  }}
                  title="Start a new question"
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 font-body text-[11px] font-semibold text-white/90 transition-colors hover:bg-white/20"
                >
                  <Plus className="h-3 w-3" />
                  <span>New</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close support chat"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="border-b border-red-200 bg-red-50 px-4 py-2 font-body text-[12px] text-red-700">
              {error}
            </div>
          )}

          {/* VIEW 1: History list (for users with multiple threads) */}
          {view === "history" && (
            <div className="flex flex-1 flex-col overflow-y-auto p-3.5">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="font-label text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                  Your Conversations ({conversations.length})
                </span>
                <button
                  type="button"
                  onClick={() => setView("start")}
                  className="font-body text-[12px] font-semibold text-primary hover:underline"
                >
                  + New Question
                </button>
              </div>
              <div className="flex flex-col gap-2">
                {conversations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      void loadConversation({
                        conversationId: c.id,
                        markRead: true,
                      })
                    }
                    className="flex flex-col gap-1 rounded-xl border border-outline-variant/90 bg-surface-container-low/60 p-3 text-left transition-colors hover:border-primary/40 hover:bg-surface"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-body text-[13px] font-bold text-on-surface">
                        {c.subject}
                      </span>
                      {c.unread_by_customer > 0 && (
                        <span className="rounded-full bg-primary px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                          {c.unread_by_customer} new
                        </span>
                      )}
                    </div>
                    <p className="line-clamp-1 font-body text-[12px] text-on-surface-variant">
                      {c.last_message_sender === "admin" ? "TurfCraft: " : "You: "}
                      {c.last_message_preview}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* VIEW 2: Start New Conversation Form */}
          {view === "start" && (
            <form
              onSubmit={handleStartConversation}
              className="flex flex-1 flex-col gap-3 overflow-y-auto p-4"
            >
              <div className="rounded-xl border border-primary/15 bg-primary-container/35 p-3">
                <p className="font-body text-[12.5px] leading-relaxed text-on-surface">
                  Have a question about mower specs, OEM part fitment, LTL freight, or an order? Message our team directly below.
                </p>
                {pageContextLabel && (
                  <p className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-surface px-2 py-0.5 font-mono text-[10.5px] font-semibold text-primary">
                    <Sparkles className="h-3 w-3" />
                    Page: {pageContextLabel.slice(0, 42)}
                  </p>
                )}
              </div>

              {conversations.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (activeConversation) {
                      setView("thread");
                    } else {
                      setView("history");
                    }
                  }}
                  className="flex items-center justify-between rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-left font-body text-[12px] font-semibold text-primary hover:bg-surface-container"
                >
                  <span>Return to your active conversation</span>
                  <span className="font-mono text-[11px]">→</span>
                </button>
              )}

              {/* Quick topic chips */}
              <div className="flex flex-wrap gap-1.5">
                {STARTER_TOPICS.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => {
                      setSubject(topic);
                      if (!firstMessage) setFirstMessage(`${topic}: `);
                    }}
                    className={`rounded-full border px-2.5 py-1 font-body text-[11px] font-medium transition-colors ${
                      subject === topic
                        ? "border-primary bg-primary text-white"
                        : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-primary/40 hover:text-on-surface"
                    }`}
                  >
                    {topic}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="flex flex-col gap-1">
                  <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                    Your Name *
                  </span>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="John Miller"
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[13px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                    Email *
                  </span>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@email.com"
                    className="rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[13px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-body text-[11px] font-semibold uppercase text-on-surface-variant">
                  How can we help? *
                </span>
                <textarea
                  rows={4}
                  required
                  value={firstMessage}
                  onChange={(e) => setFirstMessage(e.target.value)}
                  placeholder="Ask about any mower, OEM part number, deck fitment, pricing, or shipping..."
                  className="resize-none rounded-lg border border-outline-variant bg-surface-container-low p-3 font-body text-[13px] leading-relaxed text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
                />
              </label>

              <button
                type="submit"
                disabled={sending}
                className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-body text-[13.5px] font-semibold text-white shadow-xs transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.98] disabled:opacity-55"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>{sending ? "Sending..." : "Send Message"}</span>
              </button>

              <p className="text-center font-body text-[11px] text-on-surface-variant">
                Need to call? {storeSettings.phone} · {storeSettings.hours}
              </p>
            </form>
          )}

          {/* VIEW 3: Active Live Chat Thread */}
          {view === "thread" && activeConversation && (
            <>
              <div className="flex items-center justify-between gap-2 border-b border-outline-variant/80 bg-surface-container-low/75 px-4 py-2">
                <span className="truncate font-body text-[12px] font-semibold text-on-surface">
                  {activeConversation.subject}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                    activeConversation.status === "resolved"
                      ? "bg-emerald-100 text-emerald-800"
                      : activeConversation.status === "waiting_customer"
                        ? "bg-primary-container text-primary"
                        : "bg-amber-100 text-amber-900"
                  }`}
                >
                  {activeConversation.status === "resolved"
                    ? "Resolved"
                    : activeConversation.status === "waiting_customer"
                      ? "Replied"
                      : "Open"}
                </span>
              </div>

              <div className="flex flex-1 flex-col gap-3 overflow-y-auto bg-[#F7F8F6] p-4">
                {loadingThread && messages.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center py-8 text-on-surface-variant">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isCustomer = msg.sender_role === "customer";
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          isCustomer ? "items-end" : "items-start"
                        }`}
                      >
                        <span className="mb-1 px-1 font-body text-[10.5px] font-medium text-on-surface-variant">
                          {isCustomer ? "You" : msg.sender_name} ·{" "}
                          {formatChatTime(msg.created_at)}
                        </span>
                        <div
                          className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 font-body text-[13px] leading-relaxed shadow-2xs ${
                            isCustomer
                              ? "rounded-br-sm bg-primary text-white"
                              : "rounded-bl-sm border border-outline-variant/80 bg-surface text-on-surface"
                          }`}
                        >
                          {msg.body}
                        </div>
                      </div>
                    );
                  })
                )}

                {activeConversation.status === "open" &&
                  messages.length > 0 &&
                  messages[messages.length - 1]?.sender_role === "customer" && (
                    <div className="flex items-center gap-2 rounded-xl border border-primary/15 bg-surface px-3 py-2 font-body text-[11.5px] text-on-surface-variant">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>
                        Message received! Our desk will reply right here (and send a copy to{" "}
                        <strong className="text-on-surface">
                          {activeConversation.customer_email}
                        </strong>
                        ).
                      </span>
                    </div>
                  )}

                <div ref={messagesEndRef} />
              </div>

              {/* Message Composer */}
              <form
                onSubmit={handleSendReply}
                className="flex items-end gap-2 border-t border-outline-variant/80 bg-surface p-3"
              >
                <textarea
                  rows={1}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void handleSendReply(e);
                    }
                  }}
                  placeholder={
                    activeConversation.status === "resolved"
                      ? "Write a reply to reopen this chat..."
                      : "Write a follow-up message..."
                  }
                  className="max-h-24 flex-1 resize-none rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[13px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  aria-label="Send message"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white transition-[transform,background-color] hover:bg-secondary active:scale-95 disabled:opacity-45"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      )}

      {/* Floating Launcher Pill */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close TurfCraft Support" : "Open TurfCraft Support Chat"}
        className="group relative ml-auto flex items-center gap-2.5 rounded-full bg-[#173F2B] px-4 py-3 text-white shadow-[0_12px_32px_rgba(14,38,26,0.34)] ring-1 ring-white/15 transition-[transform,background-color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#1E4F37] active:scale-[0.96]"
      >
        <span className="relative flex h-6 w-6 items-center justify-center">
          {open ? (
            <X className="h-5 w-5" />
          ) : (
            <MessageCircle className="h-5 w-5 text-accent" />
          )}
          {!open && unreadCount === 0 && (
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#173F2B] bg-accent" />
          )}
        </span>
        <span className="hidden font-body text-[13.5px] font-semibold tracking-tight sm:inline">
          {open ? "Close Support" : "Ask TurfCraft"}
        </span>
        {!open && unreadCount > 0 && (
          <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1.5 font-mono text-[11px] font-bold text-on-accent">
            {unreadCount}
          </span>
        )}
      </button>
    </div>
  );
}
