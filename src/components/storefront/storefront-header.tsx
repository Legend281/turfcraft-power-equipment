"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Heart,
  Menu,
  Phone,
  Search,
  ShieldCheck,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { STORE_SETTINGS } from "@/lib/data/dev-storefront";
import { cn } from "@/lib/utils";
import { SectionContainer } from "@/components/ui";
import { useStorefront } from "./storefront-provider";
import { MiniCartDrawer } from "./mini-cart-drawer";

interface PrimaryNavItem {
  label: string;
  href: string;
  isActive: (pathname: string) => boolean;
}

const PRIMARY_NAV_ITEMS: PrimaryNavItem[] = [
  {
    label: "New Mowers",
    href: "/new-mowers",
    isActive: (p) =>
      p.startsWith("/new-mowers") || p === "/categories/zero-turn-riding",
  },
  {
    label: "Used Mowers",
    href: "/used-mowers",
    isActive: (p) => p.startsWith("/used-mowers") || p === "/used-fleet",
  },
  {
    label: "New Parts",
    href: "/new-parts",
    isActive: (p) =>
      p.startsWith("/new-parts") || p === "/categories/mower-engine-parts",
  },
  {
    label: "Used Parts",
    href: "/used-parts",
    isActive: (p) => p.startsWith("/used-parts"),
  },
  {
    label: "Engines",
    href: "/engines",
    isActive: (p) => p.startsWith("/engines"),
  },
  {
    label: "Junkyard",
    href: "/junkyard",
    isActive: (p) => p.startsWith("/junkyard"),
  },
  {
    label: "Shop All",
    href: "/shop",
    isActive: (p) => p === "/shop",
  },
];

export interface HeaderStoreSettings {
  legalName: string;
  logoUrl: string;
  phone: string;
  announcementTag: string;
  announcementMessage: string;
  announcementActive?: boolean;
  freeGroundThresholdCents?: number;
}

export function StorefrontHeader({
  settings,
}: {
  settings?: HeaderStoreSettings;
} = {}) {
  const activeSettings = {
    legalName: settings?.legalName ?? STORE_SETTINGS.legalName,
    logoUrl: settings?.logoUrl ?? STORE_SETTINGS.logoUrl,
    phone: settings?.phone ?? STORE_SETTINGS.phone,
    announcementTag: settings?.announcementTag ?? STORE_SETTINGS.announcementTag,
    announcementMessage:
      settings?.announcementMessage ?? STORE_SETTINGS.announcementMessage,
    announcementActive: settings?.announcementActive ?? true,
    freeGroundThresholdCents:
      settings?.freeGroundThresholdCents ??
      STORE_SETTINGS.freeGroundThresholdCents,
  };
  const pathname = usePathname();
  const router = useRouter();
  const { cartCount, wishlistIds, setMiniCartOpen, currentUser } = useStorefront();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [scrolled, setScrolled] = React.useState(false);
  const [badgePulse, setBadgePulse] = React.useState(false);
  const prevCartCountRef = React.useRef(cartCount);
  const searchInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 24);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    if (cartCount !== prevCartCountRef.current) {
      prevCartCountRef.current = cartCount;
      setBadgePulse(true);
      const t = window.setTimeout(() => setBadgePulse(false), 300);
      return () => window.clearTimeout(t);
    }
  }, [cartCount]);

  React.useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  React.useEffect(() => {
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSearchOpen(false);
      }
    }
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  }

  return (
    <>
      {/* Slim Top Utility Strip */}
      {activeSettings.announcementActive && (
        <div className="bg-charcoal text-on-charcoal border-b border-secondary">
          <SectionContainer className="py-1.5 flex items-center justify-between gap-gutter-sm">
            <p className="font-body text-body-sm text-on-charcoal truncate">
              <span className="font-label text-label-sm text-accent uppercase mr-gutter-sm">
                {activeSettings.announcementTag}
              </span>
              <span className="hidden sm:inline">
                {activeSettings.announcementMessage}
              </span>
              <span className="sm:hidden">
                Free ground parts shipping over $
                {Math.round(activeSettings.freeGroundThresholdCents / 100)}
              </span>
            </p>
            <div className="hidden md:flex items-center gap-gutter-lg font-body text-body-sm text-on-charcoal shrink-0">
              <a
                href={`tel:${activeSettings.phone.replace(/[^+\d]/g, "")}`}
                className="inline-flex items-center gap-1.5 tabular-nums hover:text-accent transition-colors duration-state-change"
              >
                <Phone className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                {activeSettings.phone}
              </a>
              <Link
                href="/financing"
                className="font-label text-label-sm uppercase tracking-wide text-accent hover:underline transition-colors duration-state-change"
              >
                Mower Financing
              </Link>
              <Link
                href="/brands"
                className="hover:text-accent transition-colors duration-state-change"
              >
                All Brands
              </Link>
              <Link
                href="/order-tracking"
                className="hover:text-accent transition-colors duration-state-change"
              >
                Order Tracking
              </Link>
              <Link
                href="/contact"
                className="hover:text-accent transition-colors duration-state-change"
              >
                Contact
              </Link>
            </div>
          </SectionContainer>
        </div>
      )}

      {/* Unified Single-Row Sticky Navbar */}
      <header
        className={cn(
          "sticky top-0 z-40 border-b border-outline-variant transition-all duration-surface-enter ease-surface-enter",
          scrolled
            ? "bg-surface/95 backdrop-blur-md shadow-[0_4px_20px_rgba(19,24,21,0.07)]"
            : "bg-surface"
        )}
      >
        <SectionContainer>
          <div className="h-20 sm:h-[88px] lg:h-[96px] flex items-center justify-between gap-gutter-md">
            {/* Official TurfCraft Logo (Fixed clean size — zero scroll jump) */}
            <Link
              href="/"
              aria-label={activeSettings.legalName}
              className="flex items-center shrink-0 py-1"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeSettings.logoUrl}
                alt={activeSettings.legalName}
                className="h-14 sm:h-[72px] lg:h-[82px] w-auto object-contain"
              />
            </Link>

            {/* Client 5-Department Brand-First Menu + Shop All */}
            <nav
              aria-label="Primary Navigation"
              className="hidden lg:flex items-center gap-gutter-md xl:gap-gutter-lg font-label text-label-md xl:text-label-lg text-on-surface"
            >
              {PRIMARY_NAV_ITEMS.map((item) => {
                const active = item.isActive(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative py-2 whitespace-nowrap transition-colors duration-state-change",
                      active
                        ? "text-primary font-semibold after:content-[''] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-0.5 after:bg-primary after:rounded-full"
                        : "text-on-surface hover:text-primary"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Compact Right Utility Actions */}
            <div className="flex items-center gap-gutter-xs sm:gap-gutter-sm shrink-0">
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                aria-label="Toggle product search"
                aria-expanded={searchOpen}
                className={cn(
                  "inline-flex items-center gap-gutter-xs h-10 px-3 rounded border font-label text-label-md transition-colors duration-state-change",
                  searchOpen
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-surface-container-low text-on-surface border-outline-variant hover:border-primary hover:text-primary"
                )}
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span className="hidden xl:inline">Search</span>
              </button>

              {currentUser?.isAdmin ? (
                <Link
                  href="/admin"
                  aria-label="Open Store Admin Dashboard"
                  title="Signed in as Store Owner — Open Admin Dashboard"
                  className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3 rounded border border-primary/40 bg-primary-container text-primary font-label text-xs font-semibold hover:bg-primary hover:text-on-primary transition-colors duration-state-change"
                >
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Admin</span>
                </Link>
              ) : (
                <Link
                  href={currentUser ? "/account" : "/login"}
                  aria-label={
                    currentUser
                      ? `Account (${currentUser.fullName ?? currentUser.email})`
                      : "Sign In / Account"
                  }
                  title={
                    currentUser
                      ? `Signed in as ${currentUser.fullName ?? currentUser.email}`
                      : "Sign In / Account"
                  }
                  className={cn(
                    "hidden sm:inline-flex items-center justify-center w-10 h-10 rounded border transition-colors duration-state-change",
                    currentUser
                      ? "bg-primary-container border-primary text-primary font-label text-xs font-bold"
                      : "text-on-surface border-outline-variant hover:border-primary hover:text-primary"
                  )}
                >
                  {currentUser ? (
                    <span>
                      {(currentUser.fullName ?? currentUser.email)
                        .slice(0, 2)
                        .toUpperCase()}
                    </span>
                  ) : (
                    <User className="w-4 h-4" aria-hidden="true" />
                  )}
                </Link>
              )}

              <Link
                href="/account#wishlist"
                aria-label={`Wishlist (${wishlistIds.length} saved items)`}
                className="relative inline-flex items-center justify-center w-10 h-10 text-on-surface border border-outline-variant rounded hover:border-primary hover:text-primary transition-colors duration-state-change"
              >
                <Heart className="w-4 h-4" aria-hidden="true" />
                <span
                  aria-hidden="true"
                  className="absolute -top-1.5 -right-1.5 inline-flex items-center justify-center min-w-5 h-5 px-1 bg-surface-container-high text-on-surface rounded-full border border-outline-variant font-label text-label-sm tabular-nums"
                >
                  {wishlistIds.length}
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setMiniCartOpen(true)}
                aria-label={`Open Shopping Cart (${cartCount} items)`}
                className="relative inline-flex items-center gap-gutter-sm h-10 px-gutter-md bg-primary text-on-primary rounded hover:bg-secondary active:scale-[0.98] transition-all duration-state-change"
              >
                <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline font-label text-label-md">
                  Cart
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "inline-flex items-center justify-center min-w-5 h-5 px-1.5 bg-accent text-on-accent rounded-full font-label text-label-sm tabular-nums",
                    badgePulse && "animate-badge-pop"
                  )}
                >
                  {cartCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                aria-expanded={mobileOpen}
                className="lg:hidden inline-flex items-center justify-center w-10 h-10 text-on-surface border border-outline-variant rounded hover:bg-surface-container"
              >
                {mobileOpen ? (
                  <X className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Menu className="w-5 h-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Expandable Full-Width Search Bar */}
          {searchOpen && (
            <div className="pb-gutter-md pt-gutter-sm border-t border-outline-variant">
              <form
                onSubmit={handleSearch}
                className="flex items-center gap-gutter-sm max-w-3xl mx-auto"
              >
                <label className="relative flex items-center flex-1">
                  <span className="sr-only">
                    Search mowers, OEM part numbers, or SKUs
                  </span>
                  <Search
                    className="w-4 h-4 absolute left-3.5 text-on-surface-variant pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search OEM part # (e.g. 918-04822B), model (ZT1-54), or brand..."
                    className="w-full pl-10 pr-4 py-2.5 bg-surface-container-low text-on-surface font-body text-body-md placeholder:text-on-surface-variant border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>
                <button
                  type="submit"
                  className="px-gutter-lg py-2.5 bg-primary text-on-primary font-label text-label-md rounded hover:bg-secondary shrink-0"
                >
                  Search
                </button>
              </form>
            </div>
          )}

          {/* Mobile Drawer */}
          {mobileOpen && (
            <div className="lg:hidden pb-gutter-md pt-gutter-sm border-t border-outline-variant flex flex-col gap-gutter-md">
              <form onSubmit={handleSearch}>
                <label className="relative flex items-center w-full">
                  <span className="sr-only">Search mowers or part numbers</span>
                  <Search
                    className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search mowers, OEM parts, or SKUs..."
                    className="w-full pl-10 pr-gutter-md py-2 bg-surface-container-low text-on-surface font-body text-body-md border border-outline-variant rounded"
                  />
                </label>
              </form>
              <ul className="grid grid-cols-2 gap-gutter-sm font-label text-label-md text-on-surface">
                {PRIMARY_NAV_ITEMS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "block py-1.5",
                        item.isActive(pathname) && "text-primary font-semibold"
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/financing"
                    className="block py-1.5 text-primary font-semibold"
                  >
                    Mower Financing
                  </Link>
                </li>
                <li>
                  <Link href="/brands" className="block py-1.5">
                    All Brands
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="block py-1.5">
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link href="/order-tracking" className="block py-1.5">
                    Track Order
                  </Link>
                </li>
                <li>
                  {currentUser?.isAdmin ? (
                    <Link
                      href="/admin"
                      className="inline-flex items-center gap-1.5 py-1.5 text-primary font-semibold"
                    >
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                      <span>Admin Dashboard</span>
                    </Link>
                  ) : (
                    <Link
                      href={currentUser ? "/account" : "/login"}
                      className="inline-flex items-center gap-1.5 py-1.5 text-primary font-semibold"
                    >
                      <User className="w-4 h-4" aria-hidden="true" />
                      <span>{currentUser ? "My Account" : "Sign In / Register"}</span>
                    </Link>
                  )}
                </li>
              </ul>
            </div>
          )}
        </SectionContainer>
      </header>

      <MiniCartDrawer />
    </>
  );
}
