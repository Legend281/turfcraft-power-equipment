"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  Heart,
  Menu,
  Phone,
  Search,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { STORE_SETTINGS } from "@/lib/data/dev-storefront";
import { cn } from "@/lib/utils";
import { SectionContainer } from "@/components/ui";
import { useStorefront } from "./storefront-provider";
import { MiniCartDrawer } from "./mini-cart-drawer";

type DropdownKey = "mowers" | "parts" | "accessories" | "brands";

interface MenuLink {
  label: string;
  desc: string;
  href: string;
}

const MOWERS_LINKS: MenuLink[] = [
  {
    label: "All Lawn Mowers",
    desc: "Browse every new & shop-certified used mower",
    href: "/categories/zero-turn-riding",
  },
  {
    label: "Zero-Turn Mowers",
    desc: "Commercial fabricated & residential zero-turns",
    href: "/categories/zero-turn-mowers",
  },
  {
    label: "Riding Lawn Mowers",
    desc: "Estate riding tractors for 1 to 5+ acre properties",
    href: "/categories/riding-mowers",
  },
  {
    label: "Walk-Behind Mowers",
    desc: "Wide-area commercial & dual-blade walk-behinds",
    href: "/categories/walk-behind-mowers",
  },
];

const PARTS_ENGINES_LINKS: MenuLink[] = [
  {
    label: "All Mower & Engine Parts",
    desc: "Full replacement parts & crate engine department",
    href: "/categories/mower-engine-parts",
  },
  {
    label: "Replacement Crate Engines",
    desc: "Factory Kohler & Briggs Vanguard V-Twin motors",
    href: "/categories/replacement-engines",
  },
  {
    label: "Deck Kits, Blades & Spindles",
    desc: "54\" rebuild kits, cast spindles & forged blades",
    href: "/categories/blades-spindles",
  },
  {
    label: "Kevlar Belts & Pulleys",
    desc: "Aramid-cord deck belts & steel idler pulleys",
    href: "/categories/belts-pulleys",
  },
  {
    label: "Filters & Tune-Up Kits",
    desc: "Oil, air, fuel & hydraulic maintenance packs",
    href: "/categories/filters-tune-up",
  },
  {
    label: "Drivetrain & Hydro-Gear",
    desc: "Serviceable hydrostatic transaxles & drives",
    href: "/categories/drivetrain-transaxles",
  },
];

const ACCESSORIES_LINKS: MenuLink[] = [
  {
    label: "Tires & Wheels",
    desc: "4-ply commercial turf tires & steel wheel rims",
    href: "/categories/tires-wheels",
  },
  {
    label: "Batteries & Chargers",
    desc: "56V lithium battery packs, chargers & AGM batteries",
    href: "/categories/batteries",
  },
  {
    label: "Attachments & Mulch Kits",
    desc: "OEM mulch baffles, chute covers & deck add-ons",
    href: "/categories/attachments",
  },
  {
    label: "Shop All Catalog",
    desc: "Filter every machine, part & accessory in one view",
    href: "/shop",
  },
];

const MOWER_BRAND_LINKS = [
  { label: "John Deere", href: "/brands/john-deere" },
  { label: "Cub Cadet", href: "/brands/cub-cadet" },
  { label: "Toro", href: "/brands/toro" },
  { label: "Husqvarna", href: "/brands/husqvarna" },
  { label: "Exmark", href: "/brands/exmark" },
  { label: "Ferris", href: "/brands/ferris" },
  { label: "Gravely", href: "/brands/gravely" },
  { label: "Scag", href: "/brands/scag" },
  { label: "Kubota", href: "/brands/kubota" },
  { label: "Craftsman", href: "/brands/craftsman" },
  { label: "Bad Boy Mowers", href: "/brands/bad-boy-mowers" },
  { label: "Ariens", href: "/brands/ariens" },
];

const ENGINE_BRAND_LINKS = [
  {
    label: "Kohler Engines",
    desc: "7000 Series, Command & tune-up kits",
    href: "/brands/kohler-engines",
  },
  {
    label: "Briggs & Stratton",
    desc: "Vanguard V-Twin, Intek & OEM filters",
    href: "/brands/briggs-stratton",
  },
  {
    label: "EGO Power+",
    desc: "56V commercial & residential battery fleet",
    href: "/brands/ego",
  },
];

export function StorefrontHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { cartCount, wishlistIds, setMiniCartOpen } = useStorefront();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [openDropdown, setOpenDropdown] = React.useState<DropdownKey | null>(
    null
  );
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [scrolled, setScrolled] = React.useState(false);
  const [badgePulse, setBadgePulse] = React.useState(false);
  const prevCartCountRef = React.useRef(cartCount);
  const navRef = React.useRef<HTMLElement | null>(null);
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
    setOpenDropdown(null);
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  React.useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenDropdown(null);
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, []);

  function toggleDropdown(key: DropdownKey) {
    setOpenDropdown((prev) => (prev === key ? null : key));
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  }

  return (
    <>
      {/* Slim Top Utility Strip (~28px) */}
      <div className="bg-charcoal text-on-charcoal border-b border-secondary">
        <SectionContainer className="py-1.5 flex items-center justify-between gap-gutter-sm">
          <p className="font-body text-body-sm text-on-charcoal truncate">
            <span className="font-label text-label-sm text-accent uppercase mr-gutter-sm">
              {STORE_SETTINGS.announcementTag}
            </span>
            <span className="hidden sm:inline">
              {STORE_SETTINGS.announcementMessage}
            </span>
            <span className="sm:hidden">Free ground parts shipping over $99</span>
          </p>
          <div className="hidden md:flex items-center gap-gutter-lg font-body text-body-sm text-on-charcoal shrink-0">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Phone className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              {STORE_SETTINGS.phone}
            </span>
            <Link
              href="/order-tracking"
              className="hover:text-accent transition-colors duration-state-change"
            >
              Order Tracking
            </Link>
          </div>
        </SectionContainer>
      </div>

      {/* Unified Slim Single-Row Sticky Navbar */}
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
              aria-label={STORE_SETTINGS.legalName}
              className="flex items-center shrink-0 py-1"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={STORE_SETTINGS.logoUrl}
                alt={STORE_SETTINGS.legalName}
                className="h-14 sm:h-[72px] lg:h-[82px] w-auto object-contain"
              />
            </Link>

            {/* Clean 6-Item Adams-Style Dropdown Navigation (Zero Overlap / Zero Redundancy) */}
            <nav
              ref={navRef}
              aria-label="Primary Navigation"
              className="hidden lg:flex items-center gap-gutter-md xl:gap-gutter-lg font-label text-label-md xl:text-label-lg text-on-surface"
            >
              {/* 1. Mowers Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggleDropdown("mowers")}
                  aria-expanded={openDropdown === "mowers"}
                  className={cn(
                    "inline-flex items-center gap-1 py-2 whitespace-nowrap transition-colors duration-state-change",
                    openDropdown === "mowers" ||
                      pathname === "/categories/zero-turn-riding" ||
                      pathname === "/categories/zero-turn-mowers" ||
                      pathname === "/categories/riding-mowers" ||
                      pathname === "/categories/walk-behind-mowers"
                      ? "text-primary"
                      : "text-on-surface hover:text-primary"
                  )}
                >
                  <span>Mowers</span>
                  <ChevronDown
                    className={cn(
                      "w-4 h-4 transition-transform duration-state-change",
                      openDropdown === "mowers" && "rotate-180"
                    )}
                    aria-hidden="true"
                  />
                </button>

                {openDropdown === "mowers" && (
                  <div className="absolute left-0 top-full mt-2 w-[360px] bg-surface border border-outline-variant rounded-md shadow-[0_20px_48px_rgba(19,24,21,0.14)] p-gutter-md z-50">
                    <span className="font-label text-label-sm text-primary uppercase pb-1.5 mb-1.5 border-b border-outline-variant block">
                      Complete Mower Machines
                    </span>
                    <ul className="flex flex-col gap-1">
                      {MOWERS_LINKS.map((item) => (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={() => setOpenDropdown(null)}
                            className="group block p-2 rounded hover:bg-surface-container-low transition-colors"
                          >
                            <span className="font-title text-title-sm text-on-surface group-hover:text-primary block">
                              {item.label}
                            </span>
                            <span className="font-body text-body-sm text-on-surface-variant">
                              {item.desc}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* 2. Parts & Engines Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggleDropdown("parts")}
                  aria-expanded={openDropdown === "parts"}
                  className={cn(
                    "inline-flex items-center gap-1 py-2 whitespace-nowrap transition-colors duration-state-change",
                    openDropdown === "parts" ||
                      pathname === "/categories/mower-engine-parts" ||
                      pathname === "/categories/replacement-engines" ||
                      pathname === "/categories/blades-spindles" ||
                      pathname === "/categories/belts-pulleys" ||
                      pathname === "/categories/filters-tune-up" ||
                      pathname === "/categories/drivetrain-transaxles"
                      ? "text-primary"
                      : "text-on-surface hover:text-primary"
                  )}
                >
                  <span>Parts &amp; Engines</span>
                  <ChevronDown
                    className={cn(
                      "w-4 h-4 transition-transform duration-state-change",
                      openDropdown === "parts" && "rotate-180"
                    )}
                    aria-hidden="true"
                  />
                </button>

                {openDropdown === "parts" && (
                  <div className="absolute left-0 top-full mt-2 w-[560px] bg-surface border border-outline-variant rounded-md shadow-[0_20px_48px_rgba(19,24,21,0.14)] p-gutter-lg z-50">
                    <span className="font-label text-label-sm text-primary uppercase pb-1.5 mb-2 border-b border-outline-variant block">
                      Repair &amp; Repower — OEM Parts &amp; Crate Engines
                    </span>
                    <ul className="grid grid-cols-2 gap-gutter-sm">
                      {PARTS_ENGINES_LINKS.map((item) => (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={() => setOpenDropdown(null)}
                            className="group block p-2 -mx-1 rounded hover:bg-surface-container-low transition-colors"
                          >
                            <span className="font-title text-title-sm text-on-surface group-hover:text-primary block">
                              {item.label}
                            </span>
                            <span className="font-body text-body-sm text-on-surface-variant">
                              {item.desc}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* 3. Accessories Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggleDropdown("accessories")}
                  aria-expanded={openDropdown === "accessories"}
                  className={cn(
                    "inline-flex items-center gap-1 py-2 whitespace-nowrap transition-colors duration-state-change",
                    openDropdown === "accessories" ||
                      pathname === "/categories/tires-wheels" ||
                      pathname === "/categories/batteries" ||
                      pathname === "/categories/attachments" ||
                      pathname === "/shop"
                      ? "text-primary"
                      : "text-on-surface hover:text-primary"
                  )}
                >
                  <span>Accessories</span>
                  <ChevronDown
                    className={cn(
                      "w-4 h-4 transition-transform duration-state-change",
                      openDropdown === "accessories" && "rotate-180"
                    )}
                    aria-hidden="true"
                  />
                </button>

                {openDropdown === "accessories" && (
                  <div className="absolute left-0 top-full mt-2 w-[360px] bg-surface border border-outline-variant rounded-md shadow-[0_20px_48px_rgba(19,24,21,0.14)] p-gutter-md z-50">
                    <span className="font-label text-label-sm text-primary uppercase pb-1.5 mb-1.5 border-b border-outline-variant block">
                      Attachments, Add-Ons &amp; Wear Items
                    </span>
                    <ul className="flex flex-col gap-1">
                      {ACCESSORIES_LINKS.map((item) => (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={() => setOpenDropdown(null)}
                            className="group block p-2 rounded hover:bg-surface-container-low transition-colors"
                          >
                            <span className="font-title text-title-sm text-on-surface group-hover:text-primary block">
                              {item.label}
                            </span>
                            <span className="font-body text-body-sm text-on-surface-variant">
                              {item.desc}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* 4. Brands Dropdown (Direct Brand Landing Pages) */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => toggleDropdown("brands")}
                  aria-expanded={openDropdown === "brands"}
                  className={cn(
                    "inline-flex items-center gap-1 py-2 whitespace-nowrap transition-colors duration-state-change",
                    openDropdown === "brands" || pathname.startsWith("/brands")
                      ? "text-primary"
                      : "text-on-surface hover:text-primary"
                  )}
                >
                  <span>Brands</span>
                  <ChevronDown
                    className={cn(
                      "w-4 h-4 transition-transform duration-state-change",
                      openDropdown === "brands" && "rotate-180"
                    )}
                    aria-hidden="true"
                  />
                </button>

                {openDropdown === "brands" && (
                  <div className="absolute right-0 lg:left-1/2 lg:-translate-x-1/2 top-full mt-2 w-[600px] bg-surface border border-outline-variant rounded-md shadow-[0_20px_48px_rgba(19,24,21,0.14)] p-gutter-lg z-50 flex flex-col gap-gutter-md">
                    <div className="grid grid-cols-12 gap-gutter-lg">
                      <div className="col-span-7 flex flex-col gap-gutter-sm">
                        <span className="font-label text-label-sm text-primary uppercase pb-1.5 border-b border-outline-variant">
                          Mower Brands
                        </span>
                        <ul className="grid grid-cols-2 gap-x-gutter-md gap-y-0.5">
                          {MOWER_BRAND_LINKS.map((b) => (
                            <li key={b.href}>
                              <Link
                                href={b.href}
                                onClick={() => setOpenDropdown(null)}
                                className="block px-2 py-1.5 -mx-2 rounded font-title text-title-sm text-on-surface hover:bg-surface-container-low hover:text-primary transition-colors"
                              >
                                {b.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="col-span-5 flex flex-col gap-gutter-sm">
                        <span className="font-label text-label-sm text-primary uppercase pb-1.5 border-b border-outline-variant">
                          Engine &amp; Power Brands
                        </span>
                        <ul className="flex flex-col gap-1">
                          {ENGINE_BRAND_LINKS.map((b) => (
                            <li key={b.href}>
                              <Link
                                href={b.href}
                                onClick={() => setOpenDropdown(null)}
                                className="group block p-2 -mx-2 rounded hover:bg-surface-container-low transition-colors"
                              >
                                <span className="font-title text-title-sm text-on-surface group-hover:text-primary block">
                                  {b.label}
                                </span>
                                <span className="font-body text-body-sm text-on-surface-variant">
                                  {b.desc}
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="pt-gutter-sm border-t border-outline-variant flex items-center justify-between">
                      <span className="font-body text-body-sm text-on-surface-variant">
                        26+ authorized mower &amp; small-engine manufacturers
                      </span>
                      <Link
                        href="/brands"
                        onClick={() => setOpenDropdown(null)}
                        className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline"
                      >
                        <span>View All 26+ Brands</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* 5. Used & Deals */}
              <Link
                href="/used-fleet"
                aria-current={pathname === "/used-fleet" ? "page" : undefined}
                className={cn(
                  "py-2 whitespace-nowrap transition-colors duration-state-change",
                  pathname === "/used-fleet"
                    ? "text-primary"
                    : "hover:text-primary"
                )}
              >
                Used &amp; Deals
              </Link>

              {/* 6. Contact */}
              <Link
                href="/contact"
                aria-current={pathname === "/contact" ? "page" : undefined}
                className={cn(
                  "py-2 whitespace-nowrap transition-colors duration-state-change",
                  pathname === "/contact"
                    ? "text-primary"
                    : "hover:text-primary"
                )}
              >
                Contact
              </Link>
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

              <Link
                href="/account"
                aria-label="Account"
                className="hidden sm:inline-flex items-center justify-center w-10 h-10 text-on-surface border border-outline-variant rounded hover:border-primary hover:text-primary transition-colors duration-state-change"
              >
                <User className="w-4 h-4" aria-hidden="true" />
              </Link>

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
                <li>
                  <Link
                    href="/categories/zero-turn-riding"
                    className="block py-1.5"
                  >
                    Lawn Mowers
                  </Link>
                </li>
                <li>
                  <Link
                    href="/categories/mower-engine-parts"
                    className="block py-1.5 text-primary"
                  >
                    Parts &amp; Engines
                  </Link>
                </li>
                <li>
                  <Link
                    href="/categories/replacement-engines"
                    className="block py-1.5"
                  >
                    Crate Engines
                  </Link>
                </li>
                <li>
                  <Link
                    href="/categories/attachments"
                    className="block py-1.5"
                  >
                    Accessories
                  </Link>
                </li>
                <li>
                  <Link href="/brands" className="block py-1.5">
                    All Brands
                  </Link>
                </li>
                <li>
                  <Link href="/used-fleet" className="block py-1.5">
                    Used &amp; Deals
                  </Link>
                </li>
                <li>
                  <Link href="/shop" className="block py-1.5">
                    Shop All
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="block py-1.5">
                    Contact Us
                  </Link>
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
