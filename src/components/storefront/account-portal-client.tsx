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
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  Truck,
  User,
  Wrench,
} from "lucide-react";
import {
  DEV_PRODUCTS,
  getEffectivePriceCents,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import { formatMoney } from "@/lib/utils";
import { Badge, ProductImage, SectionContainer } from "@/components/ui";
import { useStorefront } from "./storefront-provider";

type AccountTab = "overview" | "orders" | "wishlist" | "profile" | "addresses";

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

  const productPool =
    catalogProducts.length > 0 ? catalogProducts : DEV_PRODUCTS;
  const savedProducts = productPool.filter((p) => wishlistIds.includes(p.id));

  const initials = (fullName || initialProfile.email || "TC")
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s.charAt(0).toUpperCase())
    .join("");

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
          ? "Profile saved."
          : (data.message ?? "Could not save profile.")
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleCreateAddress(e: React.FormEvent) {
    e.preventDefault();
    setAddrError(null);
    if (!addrRecipient.trim() || !addrLine1.trim() || !addrCity.trim() || !addrState.trim() || !addrZip.trim()) {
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
      {/* Account Header */}
      <section className="bg-charcoal text-on-charcoal border-b border-secondary py-gutter-xl">
        <SectionContainer className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <div className="w-12 h-12 rounded bg-primary text-accent flex items-center justify-center font-headline text-title-lg shrink-0">
              {initials || "TC"}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="font-label text-label-sm text-accent uppercase">
                  {isLiveSupabase
                    ? `${initialProfile.segment.replace("_", " ")} Account`
                    : "Customer Account Preview"}
                </span>
              </div>
              <h1 className="font-headline text-headline-lg text-surface mt-0.5">
                {companyName || fullName || "My TurfCraft Account"}
              </h1>
              <p className="font-body text-body-sm text-on-charcoal">
                {initialProfile.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 bg-primary text-on-primary border border-accent/40 rounded font-label text-label-md hover:bg-secondary active:scale-[0.97] transition-[transform,background-color]"
              >
                <ShieldCheck className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Admin Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            )}
            <Link
              href="/new-parts"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 bg-accent text-on-accent rounded font-label text-label-md hover:bg-accent-container active:scale-[0.97] transition-[transform,background-color]"
            >
              <Wrench className="w-4 h-4" aria-hidden="true" />
              <span>Shop Parts</span>
            </Link>
            {isLiveSupabase ? (
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 bg-surface/10 text-surface border border-secondary rounded font-label text-label-md hover:bg-surface/20 active:scale-[0.97] transition-[transform,background-color]"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 bg-surface/10 text-surface border border-secondary rounded font-label text-label-md hover:bg-surface/20"
              >
                <span>Sign In / Register</span>
              </Link>
            )}
          </div>
        </SectionContainer>
      </section>

      {/* Store Owner Notice Banner */}
      {isAdmin && (
        <div className="bg-primary-container/60 border-b border-primary/20">
          <SectionContainer className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="inline-flex items-center gap-2 font-body text-body-sm text-on-surface">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <span>
                You are browsing the storefront while signed into your{" "}
                <strong className="font-semibold">Store Owner Admin</strong>{" "}
                session. Regular shoppers never see this account.
              </span>
            </p>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline shrink-0"
            >
              <span>Return to Admin Console</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </SectionContainer>
        </div>
      )}

      {/* Account Content */}
      <section className="py-gutter-xl lg:py-section-sm">
        <SectionContainer>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
            {/* Sidebar Navigation */}
            <aside className="lg:col-span-3 flex flex-col gap-gutter-lg">
              <nav
                aria-label="Account Navigation"
                className="bg-surface border border-outline-variant rounded p-gutter-sm flex flex-col gap-1"
              >
                {[
                  {
                    id: "overview" as const,
                    label: "Overview",
                    icon: LayoutDashboard,
                  },
                  {
                    id: "orders" as const,
                    label: `Orders (${initialOrders.length})`,
                    icon: Truck,
                  },
                  {
                    id: "wishlist" as const,
                    label: `Wishlist (${savedProducts.length})`,
                    icon: Heart,
                  },
                  {
                    id: "addresses" as const,
                    label: `Addresses (${addresses.length})`,
                    icon: MapPin,
                  },
                  {
                    id: "profile" as const,
                    label: "Profile Details",
                    icon: User,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded font-label text-label-md text-left transition-colors ${
                        active
                          ? "bg-primary text-on-primary"
                          : "text-on-surface hover:bg-surface-container-low"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="bg-surface-container border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-sm">
                <span className="font-label text-label-sm text-primary uppercase">
                  Dealership Support Desk
                </span>
                <p className="font-title text-title-md text-on-surface">
                  {storeSettings.legalName}
                </p>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Need help with OEM fitment, LTL liftgate scheduling, or a
                  junkyard part pull?
                </p>
                <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-primary pt-1">
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  {storeSettings.phone}
                </span>
              </div>
            </aside>

            {/* Right Workspace */}
            <div className="lg:col-span-9 flex flex-col gap-gutter-xl">
              {/* KPI Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                <div className="bg-surface border border-outline-variant rounded p-gutter-md">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    Orders Placed
                  </span>
                  <span className="font-headline text-headline-md text-on-surface tabular-nums block mt-0.5">
                    {initialOrders.length}
                  </span>
                </div>
                <div className="bg-surface border border-outline-variant rounded p-gutter-md">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    Saved Addresses
                  </span>
                  <span className="font-headline text-headline-md text-primary tabular-nums block mt-0.5">
                    {addresses.length}
                  </span>
                </div>
                <div className="bg-surface border border-outline-variant rounded p-gutter-md">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    Saved Wishlist Items
                  </span>
                  <span className="font-headline text-headline-md text-on-surface tabular-nums block mt-0.5">
                    {savedProducts.length}
                  </span>
                </div>
              </div>

              {/* Orders Panel */}
              {(activeTab === "overview" || activeTab === "orders") && (
                <section
                  id="orders"
                  className="bg-surface border border-outline-variant rounded overflow-hidden"
                >
                  <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Order History &amp; Status
                    </h2>
                    <Link
                      href="/order-tracking"
                      className="font-label text-label-sm text-primary hover:underline"
                    >
                      Track by Order #
                    </Link>
                  </div>
                  {initialOrders.length === 0 ? (
                    <div className="p-gutter-lg flex flex-col items-start gap-gutter-sm">
                      <p className="font-body text-body-md text-on-surface-variant">
                        No orders placed on this account yet.
                      </p>
                      <Link
                        href="/shop"
                        className="px-gutter-md py-2 bg-primary text-on-primary rounded font-label text-label-sm hover:bg-secondary"
                      >
                        Browse Catalog
                      </Link>
                    </div>
                  ) : (
                    <div className="divide-y divide-outline-variant">
                      {initialOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
                        >
                          <div className="flex flex-col gap-1">
                            <div className="flex flex-wrap items-center gap-gutter-sm">
                              <span className="font-mono text-mono-md font-semibold text-on-surface">
                                {ord.orderNumber}
                              </span>
                              <Badge variant="primary" className="capitalize">
                                {ord.fulfillmentStatus.replace("_", " ")}
                              </Badge>
                              <Badge variant="success" className="capitalize">
                                {ord.paymentStatus}
                              </Badge>
                            </div>
                            <p className="font-title text-title-sm text-on-surface">
                              {ord.summary}
                            </p>
                            <span className="font-body text-body-sm text-on-surface-variant">
                              Ordered {ord.createdAt}
                            </span>
                          </div>
                          <div className="flex items-center gap-gutter-md shrink-0">
                            <Link
                              href={`/order-tracking?order=${encodeURIComponent(ord.orderNumber)}&email=${encodeURIComponent(initialProfile.email)}`}
                              className="font-label text-label-sm text-primary hover:underline"
                            >
                              Track
                            </Link>
                            <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                              {formatMoney(ord.totalCents)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Wishlist Panel */}
              {(activeTab === "overview" || activeTab === "wishlist") && (
                <section
                  id="wishlist"
                  className="bg-surface border border-outline-variant rounded overflow-hidden"
                >
                  <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Saved Parts &amp; Wishlist ({savedProducts.length})
                    </h2>
                    <Link
                      href="/shop"
                      className="font-label text-label-sm text-primary hover:underline"
                    >
                      Browse Catalog
                    </Link>
                  </div>
                  {savedProducts.length === 0 ? (
                    <div className="p-gutter-lg font-body text-body-md text-on-surface-variant">
                      No saved items yet. Click the heart icon on any mower or
                      part to save it here.
                    </div>
                  ) : (
                    <div className="divide-y divide-outline-variant">
                      {savedProducts.map((p) => (
                        <div
                          key={p.id}
                          className="p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
                        >
                          <div className="flex items-center gap-gutter-md">
                            <div className="w-16 h-16 rounded border border-outline-variant overflow-hidden shrink-0">
                              <ProductImage
                                src={p.imageUrl}
                                alt={p.name}
                                label={p.brandName}
                                categoryHint={p.categoryHint}
                              />
                            </div>
                            <div>
                              <span className="font-mono text-mono-sm text-on-surface-variant">
                                MPN: {p.mpn}
                              </span>
                              <h3 className="font-title text-title-sm text-on-surface">
                                <Link
                                  href={`/products/${p.slug}`}
                                  className="hover:text-primary"
                                >
                                  {p.name}
                                </Link>
                              </h3>
                              <span className="font-mono text-mono-sm text-primary tabular-nums">
                                {formatMoney(getEffectivePriceCents(p))}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-gutter-sm shrink-0">
                            <button
                              type="button"
                              onClick={() => addToCart(p.id, 1)}
                              className="px-gutter-md py-2 bg-primary text-on-primary rounded font-label text-label-sm hover:bg-secondary active:scale-[0.97] transition-[transform,background-color]"
                            >
                              Add to Cart
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleWishlist(p.id)}
                              className="px-gutter-sm py-2 border border-outline-variant rounded font-label text-label-sm text-on-surface-variant hover:border-error hover:text-error"
                            >
                              Remove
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
                  className="bg-surface border border-outline-variant rounded overflow-hidden"
                >
                  <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Saved Shipping Addresses
                    </h2>
                    <button
                      type="button"
                      onClick={() => setAddingAddress((v) => !v)}
                      className="inline-flex items-center gap-1 px-gutter-sm py-1.5 bg-primary text-on-primary rounded font-label text-xs hover:bg-secondary"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{addingAddress ? "Cancel" : "Add Address"}</span>
                    </button>
                  </div>

                  {addingAddress && (
                    <form
                      onSubmit={handleCreateAddress}
                      className="p-gutter-lg border-b border-outline-variant bg-surface-container-low grid grid-cols-1 sm:grid-cols-2 gap-gutter-md"
                    >
                      {addrError && (
                        <p className="sm:col-span-2 text-xs text-error" role="alert">
                          {addrError}
                        </p>
                      )}
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-xs uppercase text-on-surface">
                          Label
                        </span>
                        <input
                          type="text"
                          value={addrLabel}
                          onChange={(e) => setAddrLabel(e.target.value)}
                          placeholder="Home / Shop Dock"
                          className="px-3 py-2 bg-surface border border-outline-variant rounded font-body text-sm"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-xs uppercase text-on-surface">
                          Recipient Name *
                        </span>
                        <input
                          type="text"
                          required
                          value={addrRecipient}
                          onChange={(e) => setAddrRecipient(e.target.value)}
                          placeholder="Full name"
                          className="px-3 py-2 bg-surface border border-outline-variant rounded font-body text-sm"
                        />
                      </label>
                      <label className="sm:col-span-2 flex flex-col gap-1">
                        <span className="font-label text-xs uppercase text-on-surface">
                          Street Address *
                        </span>
                        <input
                          type="text"
                          required
                          value={addrLine1}
                          onChange={(e) => setAddrLine1(e.target.value)}
                          placeholder="123 Main St"
                          className="px-3 py-2 bg-surface border border-outline-variant rounded font-body text-sm"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-xs uppercase text-on-surface">
                          City *
                        </span>
                        <input
                          type="text"
                          required
                          value={addrCity}
                          onChange={(e) => setAddrCity(e.target.value)}
                          className="px-3 py-2 bg-surface border border-outline-variant rounded font-body text-sm"
                        />
                      </label>
                      <div className="grid grid-cols-2 gap-gutter-sm">
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-xs uppercase text-on-surface">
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
                            placeholder="OH"
                            className="px-3 py-2 bg-surface border border-outline-variant rounded font-body text-sm"
                          />
                        </label>
                        <label className="flex flex-col gap-1">
                          <span className="font-label text-xs uppercase text-on-surface">
                            ZIP *
                          </span>
                          <input
                            type="text"
                            required
                            value={addrZip}
                            onChange={(e) => setAddrZip(e.target.value)}
                            placeholder="44837"
                            className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-sm"
                          />
                        </label>
                      </div>
                      <label className="sm:col-span-2 flex items-center gap-2 font-body text-sm text-on-surface">
                        <input
                          type="checkbox"
                          checked={addrDefault}
                          onChange={(e) => setAddrDefault(e.target.checked)}
                          className="rounded-sm border-outline text-primary"
                        />
                        <span>Set as default shipping address</span>
                      </label>
                      <div className="sm:col-span-2">
                        <button
                          type="submit"
                          disabled={savingAddr}
                          className="inline-flex items-center gap-2 px-gutter-lg py-2 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary disabled:opacity-60"
                        >
                          {savingAddr && (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          )}
                          <span>Save Address</span>
                        </button>
                      </div>
                    </form>
                  )}

                  {addresses.length === 0 ? (
                    <div className="p-gutter-lg font-body text-body-md text-on-surface-variant">
                      No saved shipping addresses yet. Add one above for faster
                      checkout.
                    </div>
                  ) : (
                    <div className="p-gutter-lg grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                      {addresses.map((addr) => (
                        <div
                          key={addr.id}
                          className="p-gutter-md bg-surface-container-low border border-outline-variant rounded flex flex-col gap-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-label text-xs uppercase text-primary">
                              {addr.label}
                            </span>
                            <div className="flex items-center gap-2">
                              {addr.is_default_shipping && (
                                <Badge variant="primary">Default</Badge>
                              )}
                              <button
                                type="button"
                                onClick={() => void handleDeleteAddress(addr.id)}
                                aria-label={`Delete ${addr.label} address`}
                                className="text-on-surface-variant hover:text-error"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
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

              {/* Profile Form */}
              {(activeTab === "overview" || activeTab === "profile") && (
                <section
                  id="profile"
                  className="bg-surface border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md"
                >
                  <h2 className="font-headline text-headline-sm text-on-surface border-b border-outline-variant pb-gutter-sm">
                    Profile Details
                  </h2>
                  <form
                    onSubmit={handleSaveProfile}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md"
                  >
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-xs uppercase text-on-surface">
                        Full Name
                      </span>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-xs uppercase text-on-surface">
                        Company / Lawn Crew (Optional)
                      </span>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-xs uppercase text-on-surface">
                        Phone Number
                      </span>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-mono text-mono-sm text-on-surface focus:bg-surface focus:border-primary"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-xs uppercase text-on-surface-variant">
                        Account Email (Read-only)
                      </span>
                      <input
                        type="email"
                        value={initialProfile.email}
                        readOnly
                        className="px-3 py-2.5 bg-surface-container border border-outline-variant rounded font-body text-body-md text-on-surface-variant"
                      />
                    </label>

                    <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-gutter-sm pt-1">
                      {profileFeedback ? (
                        <span className="inline-flex items-center gap-1.5 font-body text-body-sm text-primary">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>{profileFeedback}</span>
                        </span>
                      ) : (
                        <span />
                      )}
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="inline-flex items-center gap-2 px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary disabled:opacity-60"
                      >
                        {savingProfile && (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        )}
                        <span>Save Profile</span>
                      </button>
                    </div>
                  </form>
                </section>
              )}
            </div>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
