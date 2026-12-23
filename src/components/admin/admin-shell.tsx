"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  PlusSquare,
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
  ShieldCheck,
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

  const isSuperAdmin = roles.includes("super_admin");
  const can = (perm?: PermissionKey) =>
    !perm || isSuperAdmin || permissions.includes(perm);

  const groups: NavGroup[] = [
    {
      heading: "Operations",
      items: [
        {
          label: "Dashboard Overview",
          href: "/admin",
          icon: LayoutDashboard,
          permission: "dashboard.read",
          exact: true,
        },
      ],
    },
    {
      heading: "Catalog & Stock",
      items: [
        {
          label: "Products",
          href: "/admin/products",
          icon: Package,
          permission: "products.read",
          badge: counts.productsTotal,
          badgeTone: "muted",
          exact: true,
        },
        {
          label: "Add Product",
          href: "/admin/products/new",
          icon: PlusSquare,
          permission: "products.write",
        },
        {
          label: "CSV Import / Export",
          href: "/admin/products/import",
          icon: Upload,
          permission: "products.write",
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
          label: "Brands & Categories",
          href: "/admin/taxonomy",
          icon: Tags,
          permission: "taxonomy.read",
        },
        {
          label: "Junkyard Yard",
          href: "/admin/junkyard",
          icon: Wrench,
          permission: "products.read",
          badge: counts.activeJunkyardCount,
          badgeTone: "muted",
        },
      ],
    },
    {
      heading: "Sales & Service Desk",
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
          label: "Payments & MoonPay",
          href: "/admin/payments",
          icon: CreditCard,
          permission: "payments.read",
        },
        {
          label: "Customers & Roles",
          href: "/admin/customers",
          icon: Users,
          permission: "customers.read",
        },
        {
          label: "Coupons & Promos",
          href: "/admin/coupons",
          icon: TicketPercent,
          permission: "coupons.read",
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
      ],
    },
    {
      heading: "Content & Configuration",
      items: [
        {
          label: "Guides, Pages & FAQs",
          href: "/admin/content",
          icon: FileText,
          permission: "content.read",
        },
        {
          label: "Product Reviews",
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
    <div className="flex h-full flex-col justify-between bg-charcoal text-on-charcoal">
      <div className="flex flex-col overflow-y-auto">
        <div className="flex items-center justify-between border-b border-secondary px-5 py-5">
          <Link
            href="/admin"
            className="flex items-center gap-2.5"
            onClick={() => setMobileOpen(false)}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-primary text-accent">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-title-md leading-none tracking-tight text-surface">
                TURFCRAFT
              </span>
              <span className="mt-1 font-label text-[11px] uppercase tracking-wider text-accent">
                Admin Console
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded text-on-charcoal/80 hover:bg-secondary lg:hidden"
            aria-label="Close admin menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Admin Navigation" className="flex flex-col gap-6 p-4">
          {visibleGroups.map((group) => (
            <div key={group.heading} className="flex flex-col gap-1">
              <span className="px-2.5 pb-1 font-label text-[11px] uppercase tracking-wider text-accent">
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
                    className={`flex items-center justify-between rounded px-2.5 py-2 font-label text-label-md transition-colors ${
                      active
                        ? "bg-primary text-on-primary"
                        : "text-on-charcoal/90 hover:bg-secondary hover:text-surface"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === "number" && (
                      <span
                        className={`rounded-sm px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                          item.badgeTone === "accent"
                            ? "bg-accent text-on-accent"
                            : "bg-secondary text-surface"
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

      <div className="space-y-2 border-t border-secondary p-4">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded bg-secondary px-3 py-2.5 font-label text-label-md text-surface transition-colors hover:bg-primary"
        >
          <span className="flex items-center gap-2">
            <Store className="h-4 w-4 text-accent" />
            <span>View Live Storefront</span>
          </span>
          <ExternalLink className="h-3.5 w-3.5 opacity-80" />
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="flex w-full items-center justify-center gap-2 rounded border border-secondary px-3 py-2 font-label text-label-sm text-on-charcoal/80 transition-colors hover:bg-secondary/60 hover:text-surface disabled:opacity-60"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-on-background">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-secondary">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-charcoal/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-secondary shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface">
          <div className="flex items-center justify-between gap-4 px-4 py-3 lg:px-8">
            <div className="flex max-w-xl flex-1 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open admin menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded border border-outline-variant text-on-surface hover:bg-surface-container lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <form onSubmit={handleQuickSearch} className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
                <input
                  type="search"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="Search SKUs, MPNs, products, or #TC-order..."
                  className="w-full rounded border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-body-md text-on-surface focus:border-primary focus:bg-surface focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </form>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              {can("products.write") && (
                <Link
                  href="/admin/products/new"
                  className="hidden items-center gap-1.5 rounded bg-primary px-3.5 py-2 font-label text-label-md text-on-primary transition-colors hover:bg-secondary sm:inline-flex"
                >
                  <PlusSquare className="h-4 w-4" />
                  <span>Add Product</span>
                </Link>
              )}

              <div className="hidden items-center gap-2.5 border-l border-outline-variant pl-3 md:flex">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-container font-label text-label-md text-on-primary-container">
                  {initials}
                </div>
                <div className="flex flex-col">
                  <span className="font-title text-title-sm leading-tight text-on-surface">
                    {userName || userEmail}
                  </span>
                  <span className="font-body text-body-sm leading-tight text-on-surface-variant">
                    {roleLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
