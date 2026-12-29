"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Heart,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Truck,
  User,
  Wrench,
  X,
} from "lucide-react";
import {
  DEV_PRODUCTS,
  getEffectivePriceCents,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import { cn, formatMoney } from "@/lib/utils";
import { ProductImage, SectionContainer } from "@/components/ui";
import { useStorefront } from "./storefront-provider";

type AccountTab =
  | "overview"
  | "orders"
  | "wishlist"
  | "support"
  | "profile"
  | "addresses";

interface AccountSupportThread {
  id: string;
  subject: string;
  status: "open" | "waiting_customer" | "resolved";
  unread_by_customer: number;
  last_message_preview: string | null;
  last_message_sender: "customer" | "admin";
  last_message_at: string;
}

export interface AccountProfileData {
  id: string;
  email: string;
  fullName: string;
  companyName: string;
  phone: string;
  segment: string;
  taxExempt: boolean;
}

export interface AccountOrderSummary {
  id: string;
  orderNumber: string;
  createdAt: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  totalCents: number;
  summary: string;
}

export interface AccountAddressRecord {
  id: string;
  label: string | null;
  full_name: string;
  company: string | null;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  phone: string | null;
  is_default_shipping: boolean;
}

interface AccountPortalClientProps {
  isLiveSupabase: boolean;
  isAdmin?: boolean;
  initialProfile: AccountProfileData;
  initialOrders: AccountOrderSummary[];
  initialAddresses: AccountAddressRecord[];
  catalogProducts: StorefrontProduct[];
}

function statusPillClasses(status: string): string {
  const s = status.toLowerCase();
  if (s === "delivered" || s === "paid") {
    return "bg-emerald-50 text-emerald-800 border-emerald-200";
  }
  if (s === "shipped") {
    return "bg-primary-container text-primary border-primary/25";
  }
  if (s === "cancelled" || s === "failed") {
    return "bg-red-50 text-red-700 border-red-200";
  }
  return "bg-amber-50 text-amber-900 border-amber-200";
}

export function AccountPortalClient({
  isLiveSupabase,
  isAdmin = false,
  initialProfile,
  initialOrders,
  initialAddresses,
  catalogProducts,
}: AccountPortalClientProps) {
  const { storeSettings, wishlistIds, toggleWishlist, addToCart, signOut } =
    useStorefront();
  const [activeTab, setActiveTab] = React.useState<AccountTab>("overview");

  React.useEffect(() => {
    function syncFromHash() {
      const hash = window.location.hash.replace(/^#/, "").toLowerCase();
      if (
        hash === "wishlist" ||
        hash === "orders" ||
        hash === "support" ||
        hash === "profile" ||
        hash === "addresses" ||
        hash === "overview"
      ) {
        setActiveTab(hash as AccountTab);
      }
    }
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  // Profile form state
  const [fullName, setFullName] = React.useState(initialProfile.fullName);
  const [companyName, setCompanyName] = React.useState(
    initialProfile.companyName
  );
  const [phone, setPhone] = React.useState(initialProfile.phone);
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [profileFeedback, setProfileFeedback] = React.useState<string | null>(
    null
  );

  // Addresses CRUD state
  const [addresses, setAddresses] =
    React.useState<AccountAddressRecord[]>(initialAddresses);
  const [addingAddress, setAddingAddress] = React.useState(false);
  const [addrLabel, setAddrLabel] = React.useState("Shop / Home");
  const [addrRecipient, setAddrRecipient] = React.useState(
    initialProfile.fullName
  );
  const [addrLine1, setAddrLine1] = React.useState("");
  const [addrCity, setAddrCity] = React.useState("");
  const [addrState, setAddrState] = React.useState("");
  const [addrZip, setAddrZip] = React.useState("");
  const [addrDefault, setAddrDefault] = React.useState(true);
  const [savingAddr, setSavingAddr] = React.useState(false);
  const [addrError, setAddrError] = React.useState<string | null>(null);

  // Support conversation history state
  const [supportThreads, setSupportThreads] = React.useState<
    AccountSupportThread[]
  >([]);
  const [loadingSupport, setLoadingSupport] = React.useState(false);

  React.useEffect(() => {
    if (!isLiveSupabase) return;
    setLoadingSupport(true);
    fetch("/api/support/conversations", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { conversations?: AccountSupportThread[] } | null) => {
        if (json?.conversations) setSupportThreads(json.conversations);
      })
      .catch(() => {})
      .finally(() => setLoadingSupport(false));
  }, [isLiveSupabase]);

  const productPool =
    catalogProducts.length > 0 ? catalogProducts : DEV_PRODUCTS;
  const savedProducts = productPool.filter((p) => wishlistIds.includes(p.id));

  const initials = (fullName || initialProfile.email || "TC")
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s.charAt(0).toUpperCase())
    .join("");

  const phoneHref = `tel:${storeSettings.phone.replace(/[^+\d]/g, "")}`;

  const navItems: Array<{
    id: AccountTab;
    label: string;
    count?: number;
    icon: typeof LayoutDashboard;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "orders", label: "Orders", count: initialOrders.length, icon: Truck },
    {
      id: "wishlist",
      label: "Wishlist",
      count: savedProducts.length,
      icon: Heart,
    },
    {
      id: "support",
      label: "Support",
      count: supportThreads.length,
      icon: MessageCircle,
    },
    {
      id: "addresses",
      label: "Addresses",
      count: addresses.length,
      icon: MapPin,
    },
    { id: "profile", label: "Profile", icon: User },
  ];

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileFeedback(null);
    if (!isLiveSupabase) {
      setProfileFeedback(
        "Profile updated locally. Please sign in to save permanently."
      );
      return;
    }
    setSavingProfile(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, companyName, phone }),
      });
      const data = (await res.json()) as { ok: boolean; message?: string };
      setProfileFeedback(
        data.ok
          ? "Profile saved cleanly."
          : (data.message ?? "Could not save profile.")
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleCreateAddress(e: React.FormEvent) {
    e.preventDefault();
    setAddrError(null);
    if (
      !addrRecipient.trim() ||
      !addrLine1.trim() ||
      !addrCity.trim() ||
      !addrState.trim() ||
      !addrZip.trim()
    ) {
      setAddrError("Please complete all required address fields.");
      return;
    }

    if (!isLiveSupabase) {
      const localAddr: AccountAddressRecord = {
        id: `local-${Date.now()}`,
        label: addrLabel || "Primary",
        full_name: addrRecipient.trim(),
        company: companyName.trim() || null,
        line1: addrLine1.trim(),
        line2: null,
        city: addrCity.trim(),
        state: addrState.trim().toUpperCase(),
        postal_code: addrZip.trim(),
        phone: phone.trim() || null,
        is_default_shipping: addrDefault,
      };
      setAddresses((prev) => [localAddr, ...prev]);
      setAddingAddress(false);
      setAddrLine1("");
      setAddrCity("");
      setAddrState("");
      setAddrZip("");
      return;
    }

    setSavingAddr(true);
    try {
      const res = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: addrLabel,
          recipientName: addrRecipient,
          companyName,
          line1: addrLine1,
          city: addrCity,
          state: addrState,
          postalCode: addrZip,
          phone,
          isDefaultShipping: addrDefault,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        address?: AccountAddressRecord;
        message?: string;
      };
      if (!data.ok || !data.address) {
        setAddrError(data.message ?? "Could not save address.");
        return;
      }
      setAddresses((prev) => [
        data.address!,
        ...(addrDefault
          ? prev.map((a) => ({ ...a, is_default_shipping: false }))
          : prev),
      ]);
      setAddingAddress(false);
      setAddrLine1("");
      setAddrCity("");
      setAddrState("");
      setAddrZip("");
    } finally {
      setSavingAddr(false);
    }
  }

  async function handleDeleteAddress(id: string) {
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    if (isLiveSupabase) {
      await fetch(`/api/account/addresses?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      }).catch(() => {});
    }
  }

  return (
    <>
      {/* Cinematic Member Equipment Garage Hero */}
      <section className="relative overflow-hidden border-b border-secondary bg-[#07100B] text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/banners/account-garage-bg.jpg"
          alt="Organized commercial lawn care crew equipment garage workshop at dawn"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070F0A]/88 via-[#0E2116]/60 to-[#070F0A]/25"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(165,199,106,0.14),transparent_48%)]"
        />

        <SectionContainer className="relative z-10 flex flex-col gap-gutter-lg py-gutter-xl">
          <div className="flex flex-col justify-between gap-gutter-md md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-accent/35 bg-primary/80 font-headline text-[20px] font-bold text-accent shadow-[0_8px_24px_rgba(0,0,0,0.4)]">
                {initials || "TC"}
              </div>
              <div className="min-w-0">
                <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-primary/50 px-3 py-0.5 backdrop-blur-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-accent">
                    {isAdmin
                      ? "Store Owner Session"
                      : isLiveSupabase
                        ? `${initialProfile.segment.replace("_", " ")} Account`
                        : "Customer Portal"}
                  </span>
                </div>
                <h1 className="mt-1 truncate font-headline text-[24px] font-bold tracking-tight text-white sm:text-[30px]">
                  {companyName || fullName || "My TurfCraft Account"}
                </h1>
                <p className="truncate font-body text-body-sm text-white/70">
                  {initialProfile.email}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {isAdmin && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-2 rounded-lg border border-accent/40 bg-primary px-4 py-2.5 font-label text-label-md font-semibold text-white shadow-xs transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.97]"
                >
                  <ShieldCheck className="h-4 w-4 text-accent" aria-hidden="true" />
                  <span>Admin Dashboard</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 font-label text-label-md font-semibold text-on-accent shadow-[0_6px_18px_rgba(165,199,106,0.24)] transition-[transform,background-color] duration-150 hover:bg-accent-container active:scale-[0.97]"
              >
                <Wrench className="h-4 w-4" aria-hidden="true" />
                <span>Shop Equipment</span>
              </Link>
              {isLiveSupabase ? (
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] px-4 py-2.5 font-label text-label-md font-medium text-white/85 backdrop-blur-md transition-[transform,background-color,color] duration-150 hover:border-white/30 hover:bg-white/[0.12] hover:text-white active:scale-[0.97]"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] px-4 py-2.5 font-label text-label-md font-medium text-white/90 hover:bg-white/[0.12]"
                >
                  <span>Sign In / Register</span>
                </Link>
              )}
            </div>
          </div>

          {/* Integrated Glass KPI Strip */}
          <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-gutter-md sm:gap-4">
            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className="group rounded-xl border border-white/12 bg-white/[0.05] px-4 py-3 text-left backdrop-blur-md transition-colors hover:border-accent/40 hover:bg-white/[0.09]"
            >
              <span className="block font-mono text-[10.5px] uppercase tracking-wider text-white/60">
                Orders
              </span>
              <span className="mt-0.5 block font-headline text-[22px] font-bold tabular-nums text-white sm:text-[26px]">
                {initialOrders.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("wishlist")}
              className="group rounded-xl border border-white/12 bg-white/[0.05] px-4 py-3 text-left backdrop-blur-md transition-colors hover:border-accent/40 hover:bg-white/[0.09]"
            >
              <span className="block font-mono text-[10.5px] uppercase tracking-wider text-white/60">
                Saved Items
              </span>
              <span className="mt-0.5 block font-headline text-[22px] font-bold tabular-nums text-accent sm:text-[26px]">
                {savedProducts.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("addresses")}
              className="group rounded-xl border border-white/12 bg-white/[0.05] px-4 py-3 text-left backdrop-blur-md transition-colors hover:border-accent/40 hover:bg-white/[0.09]"
            >
              <span className="block font-mono text-[10.5px] uppercase tracking-wider text-white/60">
                Addresses
              </span>
              <span className="mt-0.5 block font-headline text-[22px] font-bold tabular-nums text-white sm:text-[26px]">
                {addresses.length}
              </span>
            </button>
          </div>
        </SectionContainer>
      </section>

      {/* Store Owner Notice Banner */}
      {isAdmin && (
        <div className="border-b border-primary/20 bg-primary-container/60">
          <SectionContainer className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center">
            <p className="inline-flex items-center gap-2 font-body text-body-sm text-on-surface">
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>
                You are browsing the storefront while signed into your{" "}
                <strong className="font-semibold">Store Owner Admin</strong>{" "}
                session. Regular shoppers never see this account.
              </span>
            </p>
            <Link
              href="/admin"
              className="inline-flex shrink-0 items-center gap-1 font-label text-label-sm font-semibold text-primary hover:underline"
            >
              <span>Return to Admin Console</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </SectionContainer>
        </div>
      )}

      {/* Account Workspace */}
      <section className="bg-background py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-gutter-lg">
          {/* Mobile Horizontal Tab Rail */}
          <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 font-label text-xs font-semibold transition-colors",
                    active
                      ? "bg-primary text-on-primary shadow-xs"
                      : "border border-outline-variant bg-surface text-on-surface"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                  {typeof item.count === "number" && (
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 font-mono text-[10px]",
                        active
                          ? "bg-white/15 text-accent"
                          : "bg-surface-container text-on-surface-variant"
                      )}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
            {/* Desktop Sticky Navigation + Dark Counter Support */}
            <aside className="hidden flex-col gap-gutter-md lg:sticky lg:top-28 lg:col-span-3 lg:flex">
              <nav
                aria-label="Account Navigation"
                className="flex flex-col gap-1 rounded-xl border border-outline-variant bg-surface p-2.5 shadow-xs"
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={cn(
                        "flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left font-label text-[13.5px] font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.98]",
                        active
                          ? "bg-primary text-white shadow-xs"
                          : "text-on-surface hover:bg-surface-container-low hover:text-primary"
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            active ? "text-accent" : "text-on-surface-variant"
                          )}
                          aria-hidden="true"
                        />
                        <span>{item.label}</span>
                      </span>
                      {typeof item.count === "number" && (
                        <span
                          className={cn(
                            "rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums",
                            active
                              ? "bg-white/15 text-accent"
                              : "bg-surface-container text-on-surface-variant"
                          )}
                        >
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="rounded-xl border border-secondary bg-[#0D1A13] p-gutter-lg text-white shadow-xs">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-accent">
                  Direct Parts Counter
                </span>
                <p className="mt-1 font-title text-title-md text-white">
                  {storeSettings.legalName}
                </p>
                <p className="mt-1 font-body text-xs leading-relaxed text-white/70">
                  Need OEM fitment verification, liftgate scheduling, or a
                  salvage yard pull?
                </p>
                <div className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-3 text-xs">
                  <a
                    href={phoneHref}
                    className="inline-flex items-center gap-2 font-mono font-semibold text-accent hover:underline"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    {storeSettings.phone}
                  </a>
                  <a
                    href={`mailto:${storeSettings.email}`}
                    className="inline-flex items-center gap-2 break-all text-white/80 hover:text-accent"
                  >
                    <Mail className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    {storeSettings.email}
                  </a>
                </div>
                <Link
                  href="/contact"
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-accent px-3 py-2 font-label text-xs font-semibold text-on-accent hover:bg-accent-container"
                >
                  <span>Message Counter</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </aside>

            {/* Right Primary Workspace */}
            <div className="flex flex-col gap-gutter-lg lg:col-span-9">
              {/* Orders Panel */}
              {(activeTab === "overview" || activeTab === "orders") && (
                <section
                  id="orders"
                  className="overflow-hidden rounded-xl border border-outline-variant bg-surface shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant bg-surface-container-low/55 px-gutter-lg py-gutter-md">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-accent">
                        <Truck className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <h2 className="font-headline text-title-lg text-on-surface">
                          Order History &amp; Dispatch
                        </h2>
                      </div>
                    </div>
                    <Link
                      href="/order-tracking"
                      className="inline-flex items-center gap-1 font-label text-xs font-semibold text-primary hover:underline"
                    >
                      <span>Track by Order #</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>

                  {initialOrders.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 p-gutter-xl text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-container text-primary">
                        <Package className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-title text-title-md text-on-surface">
                          No orders placed yet
                        </p>
                        <p className="mt-0.5 font-body text-body-sm text-on-surface-variant">
                          Your parcel parts orders, LTL mower shipments, and
                          invoices will appear right here.
                        </p>
                      </div>
                      <Link
                        href="/shop"
                        className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 font-label text-label-sm font-semibold text-on-primary hover:bg-secondary active:scale-[0.98]"
                      >
                        <span>Browse Equipment &amp; Parts</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  ) : (
                    <div className="divide-y divide-outline-variant/80">
                      {initialOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="flex flex-col justify-between gap-3 p-gutter-lg transition-colors hover:bg-surface-container-low/40 sm:flex-row sm:items-center"
                        >
                          <div className="flex flex-col gap-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-sm font-bold text-on-surface">
                                {ord.orderNumber}
                              </span>
                              <span
                                className={cn(
                                  "rounded-full border px-2.5 py-0.5 font-label text-[11px] font-semibold capitalize",
                                  statusPillClasses(ord.fulfillmentStatus)
                                )}
                              >
                                {ord.fulfillmentStatus.replace(/_/g, " ")}
                              </span>
                              <span
                                className={cn(
                                  "rounded-full border px-2.5 py-0.5 font-label text-[11px] font-semibold capitalize",
                                  statusPillClasses(ord.paymentStatus)
                                )}
                              >
                                {ord.paymentStatus}
                              </span>
                            </div>
                            <span className="font-body text-xs text-on-surface-variant">
                              Placed {ord.createdAt}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-4 sm:justify-end">
                            <span className="font-mono text-base font-bold tabular-nums text-on-surface">
                              {formatMoney(ord.totalCents)}
                            </span>
                            <Link
                              href={`/order-tracking?order=${encodeURIComponent(ord.orderNumber)}&email=${encodeURIComponent(initialProfile.email)}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 font-label text-xs font-semibold text-on-surface transition-colors hover:border-primary hover:text-primary"
                            >
                              <span>Track</span>
                              <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Wishlist Panel (Modern 2-Column Product Grid) */}
              {(activeTab === "overview" || activeTab === "wishlist") && (
                <section
                  id="wishlist"
                  className="overflow-hidden rounded-xl border border-outline-variant bg-surface shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant bg-surface-container-low/55 px-gutter-lg py-gutter-md">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-accent">
                        <Heart className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <h2 className="font-headline text-title-lg text-on-surface">
                        Saved Parts &amp; Wishlist ({savedProducts.length})
                      </h2>
                    </div>
                    <Link
                      href="/shop"
                      className="inline-flex items-center gap-1 font-label text-xs font-semibold text-primary hover:underline"
                    >
                      <span>Browse Catalog</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>

                  {savedProducts.length === 0 ? (
                    <div className="flex flex-col items-center gap-2.5 p-gutter-xl text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-container text-primary">
                        <Heart className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <p className="font-title text-title-md text-on-surface">
                        No saved mowers or parts yet
                      </p>
                      <p className="max-w-sm font-body text-body-sm text-on-surface-variant">
                        Tap the heart icon on any machine or OEM replacement
                        part to bookmark it for quick re-ordering.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-gutter-md p-gutter-lg sm:grid-cols-2">
                      {savedProducts.map((p) => (
                        <div
                          key={p.id}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-low/45 p-3.5 transition-colors hover:border-primary/40"
                        >
                          <div className="flex items-start gap-3">
                            <Link
                              href={`/products/${p.slug}`}
                              className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-outline-variant bg-surface"
                            >
                              <ProductImage
                                src={p.imageUrl}
                                alt={p.name}
                                label={p.brandName}
                                categoryHint={p.categoryHint}
                              />
                            </Link>
                            <div className="min-w-0 flex-1">
                              <span className="font-mono text-[11px] text-on-surface-variant">
                                {p.brandName} · MPN {p.mpn}
                              </span>
                              <h3 className="mt-0.5 line-clamp-2 font-title text-sm font-semibold text-on-surface">
                                <Link
                                  href={`/products/${p.slug}`}
                                  className="hover:text-primary"
                                >
                                  {p.name}
                                </Link>
                              </h3>
                              <span className="mt-1 block font-mono text-sm font-bold tabular-nums text-primary">
                                {formatMoney(getEffectivePriceCents(p))}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 border-t border-outline-variant/70 pt-2.5">
                            <button
                              type="button"
                              onClick={() => addToCart(p.id, 1)}
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 font-label text-xs font-semibold text-on-primary transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.97]"
                            >
                              <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Add to Cart</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleWishlist(p.id)}
                              aria-label={`Remove ${p.name} from wishlist`}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-outline-variant bg-surface text-on-surface-variant transition-colors hover:border-error hover:text-error"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Saved Addresses CRUD */}
              {(activeTab === "overview" || activeTab === "addresses") && (
                <section
                  id="addresses"
                  className="overflow-hidden rounded-xl border border-outline-variant bg-surface shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant bg-surface-container-low/55 px-gutter-lg py-gutter-md">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-accent">
                        <MapPin className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <h2 className="font-headline text-title-lg text-on-surface">
                        Saved Shipping Addresses
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAddingAddress((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 font-label text-xs font-semibold text-on-primary transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.97]"
                    >
                      {addingAddress ? (
                        <>
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Cancel</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add Address</span>
                        </>
                      )}
                    </button>
                  </div>

                  {addingAddress && (
                    <form
                      onSubmit={handleCreateAddress}
                      className="grid grid-cols-1 gap-gutter-md border-b border-outline-variant bg-surface-container-low/65 p-gutter-lg sm:grid-cols-2"
                    >
                      {addrError && (
                        <p
                          className="rounded-lg bg-error-container px-3 py-2 text-xs text-error sm:col-span-2"
                          role="alert"
                        >
                          {addrError}
                        </p>
                      )}
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-[11px] uppercase tracking-wider text-on-surface">
                          Label
                        </span>
                        <input
                          type="text"
                          value={addrLabel}
                          onChange={(e) => setAddrLabel(e.target.value)}
                          placeholder="Home / Shop Dock"
                          className="rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-[11px] uppercase tracking-wider text-on-surface">
                          Recipient Name *
                        </span>
                        <input
                          type="text"
                          required
                          value={addrRecipient}
                          onChange={(e) => setAddrRecipient(e.target.value)}
                          placeholder="Full name"
                          className="rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                        />
                      </label>
                      <label className="flex flex-col gap-1 sm:col-span-2">
                        <span className="font-label text-[11px] uppercase tracking-wider text-on-surface">
                          Street Address *
                        </span>
                        <input
                          type="text"
                          required
                          value={addrLine1}
                          onChange={(e) => setAddrLine1(e.target.value)}
                          placeholder="123 Main St"
                          className="rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-[11px] uppercase tracking-wider text-on-surface">
                          City *
                        </span>
                        <input
                          type="text"
                          required
                          value={addrCity}
                          onChange={(e) => setAddrCity(e.target.value)}
                          className="rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-gutter-sm">
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-[11px] uppercase tracking-wider text-on-surface">
                            State *
                          </span>
                          <input
                            type="text"
                            required
                            maxLength={2}
                            value={addrState}
                            onChange={(e) =>
                              setAddrState(e.target.value.toUpperCase())
                            }
                            placeholder="MO"
                            className="rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-[11px] uppercase tracking-wider text-on-surface">
                            ZIP *
                          </span>
                          <input
                            type="text"
                            required
                            value={addrZip}
                            onChange={(e) => setAddrZip(e.target.value)}
                            placeholder="65202"
                            className="rounded-lg border border-outline-variant bg-surface px-3 py-2 font-mono text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                          />
                        </label>
                      </div>
                      <label className="flex items-center gap-2 font-body text-sm text-on-surface sm:col-span-2">
                        <input
                          type="checkbox"
                          checked={addrDefault}
                          onChange={(e) => setAddrDefault(e.target.checked)}
                          className="h-4 w-4 rounded border-outline-variant text-primary focus:ring-primary"
                        />
                        <span>Set as default shipping address</span>
                      </label>
                      <div className="sm:col-span-2">
                        <button
                          type="submit"
                          disabled={savingAddr}
                          className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-label text-label-md font-semibold text-on-primary transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.98] disabled:opacity-60"
                        >
                          {savingAddr && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          )}
                          <span>Save Address</span>
                        </button>
                      </div>
                    </form>
                  )}

                  {addresses.length === 0 ? (
                    <div className="p-gutter-xl text-center font-body text-body-sm text-on-surface-variant">
                      No saved shipping addresses yet. Add a home or shop
                      delivery dock above for faster checkout.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-gutter-md p-gutter-lg md:grid-cols-2">
                      {addresses.map((addr) => (
                        <div
                          key={addr.id}
                          className="flex flex-col gap-1.5 rounded-xl border border-outline-variant bg-surface-container-low/55 p-4 transition-colors hover:border-primary/35"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                                {addr.label}
                              </span>
                              {addr.is_default_shipping && (
                                <span className="rounded-full bg-primary-container px-2 py-0.5 font-label text-[10.5px] font-semibold text-primary">
                                  Default
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleDeleteAddress(addr.id)}
                              aria-label={`Delete ${addr.label} address`}
                              className="rounded-md p-1 text-on-surface-variant transition-colors hover:bg-error-container hover:text-error"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                          <p className="font-title text-title-sm text-on-surface">
                            {addr.full_name}
                          </p>
                          <p className="font-body text-body-sm text-on-surface-variant">
                            {addr.line1}
                            <br />
                            {addr.city}, {addr.state} {addr.postal_code}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Profile Details Form */}
              {(activeTab === "overview" || activeTab === "profile") && (
                <section
                  id="profile"
                  className="overflow-hidden rounded-xl border border-outline-variant bg-surface shadow-xs"
                >
                  <div className="flex items-center gap-2.5 border-b border-outline-variant bg-surface-container-low/55 px-gutter-lg py-gutter-md">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-accent">
                      <User className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <h2 className="font-headline text-title-lg text-on-surface">
                      Profile Details
                    </h2>
                  </div>

                  <form
                    onSubmit={handleSaveProfile}
                    className="grid grid-cols-1 gap-gutter-md p-gutter-lg sm:grid-cols-2"
                  >
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-[11.5px] uppercase tracking-wider text-on-surface">
                        Full Name
                      </span>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="rounded-lg border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-body text-[14.5px] text-on-surface transition-colors focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-[11.5px] uppercase tracking-wider text-on-surface">
                        Company / Lawn Crew (Optional)
                      </span>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Miller Turf Care"
                        className="rounded-lg border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-body text-[14.5px] text-on-surface transition-colors focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-[11.5px] uppercase tracking-wider text-on-surface">
                        Phone Number
                      </span>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 (573) 555-0199"
                        className="rounded-lg border border-outline-variant bg-surface-container-low px-3.5 py-2.5 font-mono text-[14px] text-on-surface transition-colors focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-[11.5px] uppercase tracking-wider text-on-surface-variant">
                        Account Email (Read-only)
                      </span>
                      <input
                        type="email"
                        value={initialProfile.email}
                        readOnly
                        className="cursor-not-allowed rounded-lg border border-outline-variant bg-surface-container px-3.5 py-2.5 font-body text-[14.5px] text-on-surface-variant"
                      />
                    </label>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/75 pt-4 sm:col-span-2">
                      {profileFeedback ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-body text-xs font-medium text-emerald-800">
                          <CheckCircle2
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{profileFeedback}</span>
                        </span>
                      ) : (
                        <span className="font-body text-xs text-on-surface-variant">
                          Changes sync automatically across checkout and orders.
                        </span>
                      )}

                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-label text-label-md font-semibold text-on-primary shadow-xs transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.98] disabled:opacity-60"
                      >
                        {savingProfile && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        <span>Save Profile</span>
                      </button>
                    </div>
                  </form>
                </section>
              )}

              {/* SUPPORT CONVERSATIONS TAB */}
              {activeTab === "support" && (
                <section className="overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/80 px-gutter-lg py-5">
                    <div>
                      <span className="font-label text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
                        Live Support Desk
                      </span>
                      <h2 className="mt-0.5 font-headline text-[21px] font-bold text-on-surface">
                        Your Support Conversations
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        window.dispatchEvent(
                          new CustomEvent("turfcraft:open-support")
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 font-label text-label-md font-semibold text-on-primary shadow-xs transition-[transform,background-color] hover:bg-secondary active:scale-[0.98]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>Ask a Question</span>
                    </button>
                  </div>

                  <div className="p-gutter-lg">
                    {loadingSupport ? (
                      <div className="flex items-center justify-center py-10 text-on-surface-variant">
                        <Loader2 className="h-5 w-5 animate-spin" />
                      </div>
                    ) : supportThreads.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low/50 p-8 text-center">
                        <MessageCircle className="mx-auto h-8 w-8 text-primary/60" />
                        <p className="mt-3 font-headline text-[16px] font-bold text-on-surface">
                          No support chats yet
                        </p>
                        <p className="mt-1 font-body text-[13.5px] text-on-surface-variant">
                          Have a question about mower fitment, freight, or an order? Click &ldquo;Ask a Question&rdquo; above or use the chat button anytime.
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {supportThreads.map((thread) => (
                          <button
                            key={thread.id}
                            type="button"
                            onClick={() =>
                              window.dispatchEvent(
                                new CustomEvent("turfcraft:open-support", {
                                  detail: { conversationId: thread.id },
                                })
                              )
                            }
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-outline-variant/90 bg-surface-container-low/50 p-4 text-left transition-colors hover:border-primary/40 hover:bg-surface"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate font-headline text-[15px] font-bold text-on-surface">
                                  {thread.subject}
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                    thread.status === "resolved"
                                      ? "bg-emerald-100 text-emerald-800"
                                      : thread.status === "waiting_customer"
                                        ? "bg-primary-container text-primary"
                                        : "bg-amber-100 text-amber-900"
                                  }`}
                                >
                                  {thread.status === "resolved"
                                    ? "Resolved"
                                    : thread.status === "waiting_customer"
                                      ? "Replied"
                                      : "Open"}
                                </span>
                                {thread.unread_by_customer > 0 && (
                                  <span className="rounded-full bg-primary px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                                    {thread.unread_by_customer} new reply
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 line-clamp-1 font-body text-[13px] text-on-surface-variant">
                                {thread.last_message_sender === "admin"
                                  ? "TurfCraft: "
                                  : "You: "}
                                {thread.last_message_preview}
                              </p>
                            </div>
                            <span className="inline-flex items-center gap-1 font-label text-label-md font-semibold text-primary">
                              Open Chat
                              <ArrowRight className="h-3.5 w-3.5" />
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              )}
            </div>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
