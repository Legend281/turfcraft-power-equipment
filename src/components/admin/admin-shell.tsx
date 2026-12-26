"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Upload,
  Warehouse,
  Tags,
  Wrench,
  ReceiptText,
  CreditCard,
  Users,
  TicketPercent,
  Truck,
  FileText,
  MessageCircle,
  MessageSquareHeart,
  Activity,
  Inbox,
  Settings,
  Store,
  ExternalLink,
  Search,
  Menu,
  X,
  LogOut,
  Plus,
} from "lucide-react";
import type { PermissionKey, RoleSlug } from "@/types/database";
import type { AdminSidebarCounts } from "@/lib/admin/server";

interface AdminShellProps {
  children: ReactNode;
  userEmail: string;
  userName: string;
  roles: RoleSlug[];
  permissions: PermissionKey[];
  counts: AdminSidebarCounts;
}

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  permission?: PermissionKey;
  badge?: number;
  badgeTone?: "accent" | "muted";
  exact?: boolean;
}

interface NavGroup {
  heading: string;
  items: NavItem[];
}

export function AdminShell({
  children,
  userEmail,
  userName,
  roles,
  permissions,
  counts,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const searchRef = useRef<HTMLInputElement | null>(null);

  // Lock background scroll cleanly when mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  // Keyboard "/" shortcut to focus global admin search cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const isSuperAdmin = roles.includes("super_admin");
  const can = (perm?: PermissionKey) =>
    !perm || isSuperAdmin || permissions.includes(perm);

  const groups: NavGroup[] = [
    {
      heading: "Overview",
      items: [
        {
          label: "Dashboard",
          href: "/admin",
          icon: LayoutDashboard,
          permission: "dashboard.read",
          exact: true,
        },
      ],
    },
    {
      heading: "Catalog & Yard",
      items: [
        {
          label: "Products",
          href: "/admin/products",
          icon: Package,
          permission: "products.read",
          badge: counts.productsTotal,
          badgeTone: "muted",
        },
        {
          label: "Inventory",
          href: "/admin/inventory",
          icon: Warehouse,
          permission: "inventory.read",
          badge: counts.lowStockCount > 0 ? counts.lowStockCount : undefined,
          badgeTone: "accent",
        },
        {
          label: "Mower Junkyard",
          href: "/admin/junkyard",
          icon: Wrench,
          permission: "products.read",
          badge: counts.activeJunkyardCount,
          badgeTone: "muted",
        },
        {
          label: "Brands & Categories",
          href: "/admin/taxonomy",
          icon: Tags,
          permission: "taxonomy.read",
        },
        {
          label: "Bulk Import / Export",
          href: "/admin/products/import",
          icon: Upload,
          permission: "products.write",
          exact: true,
        },
      ],
    },
    {
      heading: "Sales & Desk",
      items: [
        {
          label: "Orders",
          href: "/admin/orders",
          icon: ReceiptText,
          permission: "orders.read",
          badge:
            counts.pendingOrdersCount > 0 ? counts.pendingOrdersCount : undefined,
          badgeTone: "accent",
        },
        {
          label: "Live Support",
          href: "/admin/support",
          icon: MessageCircle,
          permission: "orders.read",
          badge:
            counts.unreadSupportCount > 0 ? counts.unreadSupportCount : undefined,
          badgeTone: "accent",
        },
        {
          label: "Inquiries & Pulls",
          href: "/admin/inquiries",
          icon: Inbox,
          permission: "orders.read",
          badge:
            counts.openInquiriesCount > 0 ? counts.openInquiriesCount : undefined,
          badgeTone: "accent",
        },
        {
          label: "Payments",
          href: "/admin/payments",
          icon: CreditCard,
          permission: "payments.read",
        },
        {
          label: "Customers",
          href: "/admin/customers",
          icon: Users,
          permission: "customers.read",
        },
        {
          label: "Coupons",
          href: "/admin/coupons",
          icon: TicketPercent,
          permission: "coupons.read",
        },
      ],
    },
    {
      heading: "Store & System",
      items: [
        {
          label: "Guides",
          href: "/admin/content",
          icon: FileText,
          permission: "content.read",
        },
        {
          label: "Reviews",
          href: "/admin/reviews",
          icon: MessageSquareHeart,
          permission: "reviews.moderate",
        },
        {
          label: "Shipping & Freight",
          href: "/admin/shipping",
          icon: Truck,
          permission: "shipping.read",
        },
        {
          label: "Store Settings",
          href: "/admin/settings",
          icon: Settings,
          permission: "settings.read",
        },
        {
          label: "Audit Logs",
          href: "/admin/audit-logs",
          icon: Activity,
          permission: "audit.read",
        },
      ],
    },
  ];

  const visibleGroups = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => can(item.permission)),
    }))
    .filter((group) => group.items.length > 0);

  const isActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    if (item.href === "/admin/products") {
      return (
        pathname === "/admin/products" ||
        (pathname.startsWith("/admin/products/") &&
          pathname !== "/admin/products/import")
      );
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const handleQuickSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim();
    if (!q) return;
    if (q.toUpperCase().startsWith("TC-") || q.startsWith("#")) {
      router.push(`/admin/orders?q=${encodeURIComponent(q.replace(/^#/, ""))}`);
    } else {
      router.push(`/admin/products?q=${encodeURIComponent(q)}`);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/signout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const initials = (userName || userEmail || "TC")
    .split(/[\s@]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  const roleLabel = roles[0]
    ? roles[0]
        .split("_")
        .filter(Boolean)
        .map((w) => (w[0]?.toUpperCase() ?? "") + w.slice(1))
        .join(" ")
    : "Staff";

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#111714] text-on-charcoal">
      <div className="admin-sidebar-scroll flex flex-col overflow-y-auto">
        {/* Official TurfCraft Logo Header — Centered & Prominent */}
        <div className="relative flex items-center justify-center border-b border-white/[0.08] px-4 py-5">
          <Link
            href="/admin"
            className="flex items-center justify-center"
            onClick={() => setMobileOpen(false)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/turfcraft-logo-dark.png"
              alt="TurfCraft Power Equipment"
              className="h-[82px] w-auto max-w-[208px] object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
            />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-md text-white/70 hover:bg-white/10 lg:hidden"
            aria-label="Close admin menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Admin Navigation" className="flex flex-col gap-5 p-3.5">
          {visibleGroups.map((group) => (
            <div key={group.heading} className="flex flex-col gap-0.5">
              <span className="px-2.5 pb-1.5 font-label text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/40">
                {group.heading}
              </span>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`group flex items-center justify-between rounded-lg px-2.5 py-2 font-body text-[13.5px] font-medium transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] ${
                      active
                        ? "bg-primary text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                        : "text-white/72 hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          active
                            ? "text-accent"
                            : "text-white/50 group-hover:text-white/85"
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === "number" && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
                          item.badgeTone === "accent"
                            ? "bg-accent text-on-accent"
                            : active
                              ? "bg-white/15 text-white"
                              : "bg-white/[0.08] text-white/65"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Storefront Link & Sign Out */}
      <div className="space-y-2 border-t border-white/[0.08] p-3.5">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 font-body text-[13px] font-medium text-white/90 transition-colors hover:bg-primary hover:text-white"
        >
          <span className="flex items-center gap-2">
            <Store className="h-4 w-4 text-accent" />
            <span>Live Storefront</span>
          </span>
          <ExternalLink className="h-3.5 w-3.5 opacity-70" />
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 font-body text-[12.5px] font-medium text-white/55 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F6F3] text-on-background">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[252px] lg:shrink-0 lg:flex-col lg:border-r lg:border-black/10">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-charcoal/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-outline-variant/80 bg-surface/90 backdrop-blur-md">
          <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-4 py-3 lg:px-8">
            <div className="flex max-w-md flex-1 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open admin menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <form onSubmit={handleQuickSearch} className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
                <input
                  ref={searchRef}
                  type="search"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="Jump to SKU, MPN, product, or #TC-order..."
                  className="w-full rounded-lg border border-outline-variant/90 bg-surface-container-low py-1.5 pl-9 pr-9 font-body text-[13.5px] text-on-surface transition-colors placeholder:text-on-surface-variant/75 focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
                />
                <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-outline-variant bg-surface px-1.5 py-0.5 font-mono text-[10px] text-on-surface-variant sm:inline-block">
                  /
                </kbd>
              </form>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              {can("products.write") && (
                <Link
                  href="/admin/products/new"
                  aria-label="Add Product"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-2.5 font-body text-[13px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.97] sm:px-3.5"
                >
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">Add Product</span>
                </Link>
              )}

              <div className="hidden items-center gap-2.5 border-l border-outline-variant/80 pl-3 md:flex">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-[12px] font-semibold text-accent">
                  {initials}
                </div>
                <div className="flex flex-col">
                  <span className="font-body text-[13px] font-semibold leading-tight text-on-surface">
                    {userName || userEmail}
                  </span>
                  <span className="font-body text-[11px] leading-tight text-on-surface-variant">
                    {roleLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
