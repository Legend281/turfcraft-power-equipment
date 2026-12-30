"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  Tag,
  X,
} from "lucide-react";
import {
  DEV_BRANDS,
  getEffectivePriceCents,
  type StorefrontBrand,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import { cn, normalizePartNumber } from "@/lib/utils";
import { PaginationBar, SectionContainer, usePagination } from "@/components/ui";
import { ProductCard } from "./product-card";
import { ProductListRow } from "./product-list-row";

const ACCESSORY_SLUGS = new Set([
  "accessories",
  "attachments",
  "batteries",
  "tires-wheels",
]);

function matchesShopCategory(
  p: StorefrontProduct,
  categorySlug: string
): boolean {
  if (categorySlug === "all") return true;
  if (
    categorySlug === "zero-turn-riding" ||
    categorySlug === "lawn-mowers" ||
    categorySlug === "new-mowers"
  ) {
    return p.categoryHint === "mower" && p.condition === "new";
  }
  if (categorySlug === "used-equipment" || categorySlug === "used-mowers") {
    return p.categoryHint === "mower" && p.condition !== "new";
  }
  if (categorySlug === "mower-engine-parts" || categorySlug === "new-parts") {
    return p.categoryHint !== "mower" && p.condition === "new";
  }
  if (categorySlug === "used-parts") {
    return p.categoryHint !== "mower" && p.condition !== "new";
  }
  if (categorySlug === "accessories") {
    return (
      ACCESSORY_SLUGS.has(p.categorySlug) ||
      (p.subcategorySlug ? ACCESSORY_SLUGS.has(p.subcategorySlug) : false)
    );
  }
  return p.categorySlug === categorySlug || p.subcategorySlug === categorySlug;
}

const CATEGORY_FILTERS = [
  { slug: "all", label: "All Equipment & Parts" },
  { slug: "zero-turn-riding", label: "New Mowers" },
  { slug: "used-equipment", label: "Used Mowers" },
  { slug: "mower-engine-parts", label: "New OEM Parts" },
  { slug: "used-parts", label: "Used OEM Parts" },
  { slug: "accessories", label: "Accessories" },
] as const;

const PART_GROUP_FILTERS = [
  { value: "all", label: "All Subsystems" },
  { value: "Deck & Blades", label: "Deck Kits, Spindles & Blades" },
  { value: "Engine & Tune-Up", label: "Crate Engines & Tune-Up" },
  { value: "Drivetrain & Tires", label: "Hydro-Gear, Drivetrain & Tires" },
] as const;

const CONDITION_FILTERS = [
  { value: "all", label: "All Conditions" },
  { value: "new", label: "New" },
  { value: "used", label: "Certified Used" },
  { value: "refurbished", label: "Refurbished" },
] as const;

const FULFILLMENT_FILTERS = [
  { value: "all", label: "All Fulfillment" },
  { value: "parcel", label: "Ground Parcel (Ships Today)" },
  { value: "freight_ltl", label: "LTL Freight / Local Pickup" },
] as const;

const PRICE_BUCKETS = [
  { value: "all", label: "Any Price" },
  { value: "under-100", label: "Under $100" },
  { value: "100-500", label: "$100 – $500" },
  { value: "500-2500", label: "$500 – $2,500" },
  { value: "over-2500", label: "$2,500+" },
] as const;

type SortKey = "featured" | "price-asc" | "price-desc" | "savings" | "rating";
type ViewMode = "grid" | "list";

function FilterAccordion({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <div className="pt-gutter-sm border-t border-outline-variant first:border-t-0 first:pt-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between py-1 font-label text-label-sm text-on-surface uppercase tracking-wide hover:text-primary"
      >
        <span>{title}</span>
        <ChevronDown
          className={cn(
            "w-4 h-4 text-on-surface-variant transition-transform duration-state-change",
            open && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>
      {open && <div className="pt-2">{children}</div>}
    </div>
  );
}

export function ShopCatalogClient({
  products = [],
  brands = DEV_BRANDS,
}: {
  products?: StorefrontProduct[];
  brands?: StorefrontBrand[];
} = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [query, setQuery] = React.useState(searchParams.get("q") ?? "");
  const [category, setCategory] = React.useState(
    searchParams.get("category") ?? "all"
  );
  const [partGroup, setPartGroup] = React.useState(
    searchParams.get("group") ?? "all"
  );
  const [selectedBrands, setSelectedBrands] = React.useState<string[]>(() => {
    const raw = searchParams.get("brand");
    return raw ? raw.split(",").filter(Boolean) : [];
  });
  const [condition, setCondition] = React.useState(
    searchParams.get("condition") ?? "all"
  );
  const [fulfillment, setFulfillment] = React.useState(
    searchParams.get("fulfillment") ?? "all"
  );
  const [priceBucket, setPriceBucket] = React.useState(
    searchParams.get("price") ?? "all"
  );
  const [onSaleOnly, setOnSaleOnly] = React.useState(
    searchParams.get("sale") === "1"
  );
  const [inStockOnly, setInStockOnly] = React.useState(
    searchParams.get("stock") === "1"
  );
  const [sortBy, setSortBy] = React.useState<SortKey>(
    (searchParams.get("sort") as SortKey) || "featured"
  );
  const [viewMode, setViewMode] = React.useState<ViewMode>(
    searchParams.get("view") === "list" ? "list" : "grid"
  );
  const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);
  const headerRef = React.useRef<HTMLElement | null>(null);
  const resultsRef = React.useRef<HTMLDivElement | null>(null);

  const searchParamsString = searchParams.toString();
  const lastSyncedUrlRef = React.useRef(searchParamsString);

  // Sync local filter state whenever external navigation (e.g. Header dropdowns) updates URL params
  React.useEffect(() => {
    if (searchParamsString === lastSyncedUrlRef.current) return;
    lastSyncedUrlRef.current = searchParamsString;
    const sp = new URLSearchParams(searchParamsString);
    setQuery(sp.get("q") ?? "");
    setCategory(sp.get("category") ?? "all");
    setPartGroup(sp.get("group") ?? "all");
    const rawBrand = sp.get("brand");
    setSelectedBrands(rawBrand ? rawBrand.split(",").filter(Boolean) : []);
    setCondition(sp.get("condition") ?? "all");
    setFulfillment(sp.get("fulfillment") ?? "all");
    setPriceBucket(sp.get("price") ?? "all");
    setOnSaleOnly(sp.get("sale") === "1");
    setInStockOnly(sp.get("stock") === "1");
    setSortBy((sp.get("sort") as SortKey) || "featured");
    setViewMode(sp.get("view") === "list" ? "list" : "grid");
  }, [searchParamsString]);

  // Keep URL query params cleanly synchronized for refresh, Back navigation, and sharing
  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (category !== "all") params.set("category", category);
      if (partGroup !== "all") params.set("group", partGroup);
      if (selectedBrands.length > 0) params.set("brand", selectedBrands.join(","));
      if (condition !== "all") params.set("condition", condition);
      if (fulfillment !== "all") params.set("fulfillment", fulfillment);
      if (priceBucket !== "all") params.set("price", priceBucket);
      if (onSaleOnly) params.set("sale", "1");
      if (inStockOnly) params.set("stock", "1");
      if (sortBy !== "featured") params.set("sort", sortBy);
      if (viewMode === "list") params.set("view", "list");

      const nextQs = params.toString();
      if (nextQs !== searchParamsString) {
        lastSyncedUrlRef.current = nextQs;
        router.replace(nextQs ? `${pathname}?${nextQs}` : pathname, {
          scroll: false,
        });
      }
    }, 180);

    return () => window.clearTimeout(timer);
  }, [
    query,
    category,
    partGroup,
    selectedBrands,
    condition,
    fulfillment,
    priceBucket,
    onSaleOnly,
    inStockOnly,
    sortBy,
    viewMode,
    pathname,
    router,
    searchParamsString,
  ]);

  // Close mobile filter drawer on Escape
  React.useEffect(() => {
    if (!mobileDrawerOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileDrawerOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileDrawerOpen]);

  // Crisp header entrance on initial mount (browser-only GSAP, honors reduced motion)
  React.useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    let cancelled = false;
    let revert: (() => void) | null = null;

    async function animateHeader() {
      const { default: gsap } = await import("gsap");
      if (cancelled || !headerRef.current) return;
      const ctx = gsap.context(() => {
        gsap.from('[data-shop-gsap="header-el"]', {
          y: 18,
          opacity: 0,
          duration: 0.45,
          stagger: 0.06,
          ease: "power2.out",
          clearProps: "transform,opacity",
        });
      }, headerRef);
      revert = () => ctx.revert();
    }

    void animateHeader();
    return () => {
      cancelled = true;
      revert?.();
    };
  }, []);

  function toggleBrand(slug: string) {
    setSelectedBrands((prev) =>
      prev.includes(slug) ? prev.filter((x) => x !== slug) : [...prev, slug]
    );
  }

  function clearAllFilters() {
    setQuery("");
    setCategory("all");
    setPartGroup("all");
    setSelectedBrands([]);
    setCondition("all");
    setFulfillment("all");
    setPriceBucket("all");
    setOnSaleOnly(false);
    setInStockOnly(false);
  }

  // Filter predicate helper
  const matchesFilters = React.useCallback(
    (
      p: StorefrontProduct,
      omit?: "category" | "brand" | "condition" | "fulfillment"
    ) => {
      if (omit !== "category" && !matchesShopCategory(p, category)) {
        return false;
      }
      if (partGroup !== "all" && p.partGroup !== partGroup) {
        return false;
      }
      if (
        omit !== "brand" &&
        selectedBrands.length > 0 &&
        !selectedBrands.includes(p.brandSlug)
      ) {
        return false;
      }
      if (omit !== "condition" && condition !== "all" && p.condition !== condition) {
        return false;
      }
      if (
        omit !== "fulfillment" &&
        fulfillment !== "all" &&
        p.shippingClass !== fulfillment
      ) {
        return false;
      }
      if (inStockOnly && p.stockQty <= 0) return false;
      if (
        onSaleOnly &&
        !(p.salePriceCents != null && p.salePriceCents < p.priceCents)
      ) {
        return false;
      }

      const price = getEffectivePriceCents(p);
      if (priceBucket === "under-100" && price >= 10000) return false;
      if (priceBucket === "100-500" && (price < 10000 || price > 50000)) {
        return false;
      }
      if (priceBucket === "500-2500" && (price < 50000 || price > 250000)) {
        return false;
      }
      if (priceBucket === "over-2500" && price <= 250000) return false;

      const qLower = query.trim().toLowerCase();
      if (qLower) {
        const qNorm = normalizePartNumber(query);
        const haystack =
          `${p.name} ${p.brandName} ${p.categoryName} ${p.sku} ${p.mpn} ${p.crossReferenceMpns.join(" ")}`.toLowerCase();
        const partHit =
          normalizePartNumber(p.sku).includes(qNorm) ||
          normalizePartNumber(p.mpn).includes(qNorm) ||
          p.crossReferenceMpns.some((x) =>
            normalizePartNumber(x).includes(qNorm)
          );
        if (!haystack.includes(qLower) && !partHit) return false;
      }

      return true;
    },
    [
      category,
      partGroup,
      selectedBrands,
      condition,
      fulfillment,
      inStockOnly,
      onSaleOnly,
      priceBucket,
      query,
    ]
  );

  const filteredProducts = React.useMemo(() => {
    const list = products.filter((p) => matchesFilters(p));
    return [...list].sort((a, b) => {
      if (sortBy === "price-asc") {
        return getEffectivePriceCents(a) - getEffectivePriceCents(b);
      }
      if (sortBy === "price-desc") {
        return getEffectivePriceCents(b) - getEffectivePriceCents(a);
      }
      if (sortBy === "savings") {
        const savA = a.salePriceCents ? a.priceCents - a.salePriceCents : 0;
        const savB = b.salePriceCents ? b.priceCents - b.salePriceCents : 0;
        return savB - savA;
      }
      if (sortBy === "rating") {
        return b.rating - a.rating;
      }
      return Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
    });
  }, [matchesFilters, sortBy, products]);

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalPages,
    paginatedItems: paginatedProducts,
  } = usePagination(filteredProducts, 24);

  // Snappy staggered product ripple on initial load, filter change, sort, or Grid/List switch
  const resultSignature = React.useMemo(
    () => `${viewMode}:${page}:${paginatedProducts.map((p) => p.id).join(",")}`,
    [viewMode, page, paginatedProducts]
  );

  React.useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    let cancelled = false;
    let revert: (() => void) | null = null;

    async function animateResults() {
      const { default: gsap } = await import("gsap");
      if (cancelled || !resultsRef.current) return;
      const ctx = gsap.context(() => {
        const cards = gsap.utils.toArray<HTMLElement>(
          '[data-shop-gsap="result-item"]'
        );
        if (cards.length === 0) return;
        gsap.fromTo(
          cards,
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.36,
            stagger: 0.04,
            ease: "power2.out",
            clearProps: "transform,opacity",
          }
        );
      }, resultsRef);
      revert = () => ctx.revert();
    }

    void animateResults();
    return () => {
      cancelled = true;
      revert?.();
    };
  }, [resultSignature]);

  // Live dynamic facet counts
  const categoryCounts = React.useMemo(() => {
    const counts: Record<string, number> = { all: 0 };
    CATEGORY_FILTERS.forEach((c) => {
      counts[c.slug] = 0;
    });
    products.forEach((p) => {
      if (!matchesFilters(p, "category")) return;
      counts.all = (counts.all ?? 0) + 1;
      CATEGORY_FILTERS.forEach((c) => {
        if (c.slug !== "all" && matchesShopCategory(p, c.slug)) {
          counts[c.slug] = (counts[c.slug] ?? 0) + 1;
        }
      });
    });
    return counts;
  }, [matchesFilters, products]);

  const brandCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    products.forEach((p) => {
      if (!matchesFilters(p, "brand")) return;
      counts[p.brandSlug] = (counts[p.brandSlug] ?? 0) + 1;
    });
    return counts;
  }, [matchesFilters, products]);

  const conditionCounts = React.useMemo(() => {
    const counts: Record<string, number> = { all: 0 };
    products.forEach((p) => {
      if (!matchesFilters(p, "condition")) return;
      counts.all = (counts.all ?? 0) + 1;
      counts[p.condition] = (counts[p.condition] ?? 0) + 1;
    });
    return counts;
  }, [matchesFilters, products]);

  const fulfillmentCounts = React.useMemo(() => {
    const counts: Record<string, number> = { all: 0 };
    products.forEach((p) => {
      if (!matchesFilters(p, "fulfillment")) return;
      counts.all = (counts.all ?? 0) + 1;
      counts[p.shippingClass] = (counts[p.shippingClass] ?? 0) + 1;
    });
    return counts;
  }, [matchesFilters, products]);

  const sidebarBrands = React.useMemo(
    () =>
      brands.filter((b) => products.some((p) => p.brandSlug === b.slug)),
    [brands, products]
  );

  const activeFilterCount =
    (category !== "all" ? 1 : 0) +
    (partGroup !== "all" ? 1 : 0) +
    selectedBrands.length +
    (condition !== "all" ? 1 : 0) +
    (fulfillment !== "all" ? 1 : 0) +
    (priceBucket !== "all" ? 1 : 0) +
    (onSaleOnly ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (query.trim() ? 1 : 0);

  const filterSidebarContent = (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-primary" aria-hidden="true" />
          <h2 className="font-headline text-title-lg text-on-surface">
            Filter Catalog
          </h2>
        </div>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="font-label text-label-sm text-primary hover:underline"
          >
            Reset ({activeFilterCount})
          </button>
        )}
      </div>

      {/* Category Accordion */}
      <FilterAccordion title="Department" defaultOpen>
        <div className="flex flex-col gap-1">
          {CATEGORY_FILTERS.map((cat) => {
            const count = categoryCounts[cat.slug] ?? 0;
            const active = category === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setCategory(cat.slug)}
                className={cn(
                  "flex items-center justify-between gap-2 text-left px-gutter-sm py-1.5 rounded font-body text-body-md transition-colors",
                  active
                    ? "bg-primary text-on-primary font-medium"
                    : "text-on-surface hover:bg-surface-container-low"
                )}
              >
                <span className="truncate">{cat.label}</span>
                <span
                  className={cn(
                    "font-mono text-mono-sm tabular-nums shrink-0",
                    active ? "text-accent" : "text-on-surface-variant"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </FilterAccordion>

      {/* Part Subsystem Accordion */}
      <FilterAccordion title="Parts & Engine Group" defaultOpen={partGroup !== "all"}>
        <div className="flex flex-col gap-1.5">
          {PART_GROUP_FILTERS.map((g) => (
            <label
              key={g.value}
              className="flex items-center gap-gutter-sm cursor-pointer font-body text-body-sm text-on-surface"
            >
              <input
                type="radio"
                name="part-group"
                checked={partGroup === g.value}
                onChange={() => {
                  setPartGroup(g.value);
                  if (g.value !== "all") setCategory("mower-engine-parts");
                }}
                className="border-outline text-primary focus:ring-primary"
              />
              <span>{g.label}</span>
            </label>
          ))}
        </div>
      </FilterAccordion>

      {/* Brand Accordion */}
      <FilterAccordion title="Brand / Manufacturer" defaultOpen>
        <div className="flex flex-col gap-1.5">
          {sidebarBrands.map((b) => {
            const count = brandCounts[b.slug] ?? 0;
            return (
              <label
                key={b.slug}
                className="flex items-center justify-between gap-gutter-sm cursor-pointer font-body text-body-md text-on-surface hover:text-primary"
              >
                <span className="flex items-center gap-gutter-sm min-w-0">
                  <input
                    type="checkbox"
                    checked={selectedBrands.includes(b.slug)}
                    onChange={() => toggleBrand(b.slug)}
                    className="rounded-sm border-outline text-primary focus:ring-primary"
                  />
                  <span className="truncate">{b.name}</span>
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums shrink-0">
                  {count}
                </span>
              </label>
            );
          })}
        </div>
      </FilterAccordion>

      {/* Condition Accordion */}
      <FilterAccordion title="Condition" defaultOpen>
        <div className="flex flex-col gap-1.5">
          {CONDITION_FILTERS.map((c) => (
            <label
              key={c.value}
              className="flex items-center justify-between gap-gutter-sm cursor-pointer font-body text-body-md text-on-surface"
            >
              <span className="flex items-center gap-gutter-sm">
                <input
                  type="radio"
                  name="condition"
                  checked={condition === c.value}
                  onChange={() => setCondition(c.value)}
                  className="border-outline text-primary focus:ring-primary"
                />
                <span>{c.label}</span>
              </span>
              <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                {conditionCounts[c.value] ?? 0}
              </span>
            </label>
          ))}
        </div>
      </FilterAccordion>

      {/* Fulfillment Type Accordion */}
      <FilterAccordion title="Shipping & Fulfillment" defaultOpen={false}>
        <div className="flex flex-col gap-1.5">
          {FULFILLMENT_FILTERS.map((f) => (
            <label
              key={f.value}
              className="flex items-center justify-between gap-gutter-sm cursor-pointer font-body text-body-sm text-on-surface"
            >
              <span className="flex items-center gap-gutter-sm min-w-0">
                <input
                  type="radio"
                  name="fulfillment"
                  checked={fulfillment === f.value}
                  onChange={() => setFulfillment(f.value)}
                  className="border-outline text-primary focus:ring-primary"
                />
                <span className="truncate">{f.label}</span>
              </span>
              <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums shrink-0">
                {fulfillmentCounts[f.value] ?? 0}
              </span>
            </label>
          ))}
        </div>
      </FilterAccordion>

      {/* Price Range Accordion */}
      <FilterAccordion title="Price Range" defaultOpen={false}>
        <div className="flex flex-col gap-1.5">
          {PRICE_BUCKETS.map((b) => (
            <label
              key={b.value}
              className="flex items-center gap-gutter-sm cursor-pointer font-body text-body-md text-on-surface"
            >
              <input
                type="radio"
                name="price-bucket"
                checked={priceBucket === b.value}
                onChange={() => setPriceBucket(b.value)}
                className="border-outline text-primary focus:ring-primary"
              />
              <span>{b.label}</span>
            </label>
          ))}
        </div>
      </FilterAccordion>

      {/* Availability Accordion */}
      <FilterAccordion title="Availability & Deals" defaultOpen>
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-gutter-sm cursor-pointer font-body text-body-md text-on-surface">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="rounded-sm border-outline text-primary focus:ring-primary"
            />
            <span>In Stock &amp; Ready to Ship</span>
          </label>
          <label className="flex items-center gap-gutter-sm cursor-pointer font-body text-body-md text-on-surface">
            <input
              type="checkbox"
              checked={onSaleOnly}
              onChange={(e) => setOnSaleOnly(e.target.checked)}
              className="rounded-sm border-outline text-primary focus:ring-primary"
            />
            <span>On Sale / Markdowns Only</span>
          </label>
        </div>
      </FilterAccordion>
    </div>
  );

  return (
    <>
      {/* Compact Industrial Dark Catalog Header with Exclusive Dealership Showroom Photo */}
      <section
        ref={headerRef}
        className="relative overflow-hidden bg-charcoal text-on-charcoal border-b border-secondary"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/banners/shop-catalog-header.jpg"
          alt="TurfCraft Power Equipment commercial mower showroom"
          className="absolute inset-0 w-full h-full object-cover object-[center_65%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1710]/94 via-[#10291B]/78 to-[#0B1710]/40"
        />
        <SectionContainer className="relative z-10 py-gutter-xl lg:py-section-sm flex flex-col gap-gutter-md">
          <nav
            data-shop-gsap="header-el"
            aria-label="Breadcrumb"
            className="flex items-center gap-gutter-xs font-body text-body-sm text-accent"
          >
            <Link href="/" className="hover:underline">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-surface">Shop All Equipment &amp; Parts</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
            <div data-shop-gsap="header-el">
              <h1 className="font-display text-display-md-mobile md:text-display-md text-surface">
                Shop All Equipment &amp; Parts
              </h1>
              <p className="font-body text-body-md text-on-charcoal/85 mt-gutter-xs max-w-2xl">
                Filter commercial zero-turn mowers, inspected used fleet, crate
                V-twin engines, and genuine OEM replacement parts by MPN, brand,
                or fulfillment method.
              </p>
            </div>
            <Link
              data-shop-gsap="header-el"
              href="/brands"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 bg-accent text-on-accent rounded font-label text-label-md hover:bg-accent-container active:scale-[0.98] transition-all shrink-0 self-start md:self-auto"
            >
              <span>Browse by Brand</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </SectionContainer>

        {/* Quick 1-Click Department Tab Bar */}
        <div className="relative z-10 bg-charcoal/75 backdrop-blur-xs border-t border-secondary">
          <SectionContainer className="py-2 flex items-center gap-gutter-xs overflow-x-auto">
            {CATEGORY_FILTERS.map((cat) => {
              const active = category === cat.slug;
              const count = categoryCounts[cat.slug] ?? 0;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setCategory(cat.slug)}
                  className={cn(
                    "inline-flex items-center gap-2 px-gutter-md py-1.5 rounded-sm font-label text-label-md whitespace-nowrap transition-colors",
                    active
                      ? "bg-accent text-on-accent"
                      : "text-on-charcoal hover:bg-secondary/80 hover:text-surface"
                  )}
                >
                  <span>{cat.label}</span>
                  <span
                    className={cn(
                      "font-mono text-mono-sm tabular-nums",
                      active ? "text-on-accent/80" : "text-accent"
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </SectionContainer>
        </div>
      </section>

      {/* Catalog Workspace */}
      <section className="py-gutter-xl lg:py-section-sm">
        <SectionContainer>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
            {/* Scroll-Safe Sticky Desktop Sidebar */}
            <aside className="hidden lg:block lg:col-span-3 bg-surface border border-outline-variant rounded p-gutter-lg sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto">
              {filterSidebarContent}
            </aside>

            {/* Main Catalog Column */}
            <div className="lg:col-span-9 flex flex-col gap-gutter-md">
              {/* Modern Catalog Toolbar */}
              <div className="bg-surface border border-outline-variant rounded p-gutter-md flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm flex-1">
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(true)}
                    className="lg:hidden inline-flex items-center gap-gutter-xs px-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-label text-label-md text-on-surface hover:border-primary shrink-0"
                  >
                    <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                    <span>Filters</span>
                    {activeFilterCount > 0 && (
                      <span className="px-1.5 py-0.5 bg-primary text-on-primary rounded-full text-label-sm tabular-nums">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>

                  <label className="relative flex items-center flex-1">
                    <span className="sr-only">
                      Filter catalog by model, SKU, or OEM part number
                    </span>
                    <Search
                      className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Filter by model, SKU, MPN (e.g. 918-04822B), or keyword..."
                      className="w-full pl-9 pr-gutter-md py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between xl:justify-end gap-gutter-sm shrink-0">
                  <button
                    type="button"
                    onClick={() => setOnSaleOnly((v) => !v)}
                    aria-pressed={onSaleOnly}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-2 rounded border font-label text-label-sm transition-colors",
                      onSaleOnly
                        ? "bg-accent text-on-accent border-accent"
                        : "bg-surface-container-low text-on-surface border-outline-variant hover:border-primary"
                    )}
                  >
                    <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>On Sale</span>
                  </button>

                  <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums px-1">
                    <strong className="text-on-surface">
                      {filteredProducts.length}
                    </strong>{" "}
                    {filteredProducts.length === 1 ? "item" : "items"}
                  </span>

                  <select
                    aria-label="Sort products"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortKey)}
                    className="pl-3 pr-9 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  >
                    <option value="featured">Sort: Featured</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="savings">Biggest Savings</option>
                    <option value="rating">Customer Rating</option>
                  </select>

                  {/* Grid / Technical List View Switcher */}
                  <div
                    role="group"
                    aria-label="Catalog view layout"
                    className="inline-flex items-center border border-outline-variant rounded overflow-hidden bg-surface-container-low"
                  >
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      aria-label="Grid view"
                      aria-pressed={viewMode === "grid"}
                      className={cn(
                        "w-9 h-9 flex items-center justify-center transition-colors",
                        viewMode === "grid"
                          ? "bg-primary text-on-primary"
                          : "text-on-surface-variant hover:text-on-surface"
                      )}
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("list")}
                      aria-label="Technical list view"
                      aria-pressed={viewMode === "list"}
                      className={cn(
                        "w-9 h-9 flex items-center justify-center transition-colors",
                        viewMode === "list"
                          ? "bg-primary text-on-primary"
                          : "text-on-surface-variant hover:text-on-surface"
                      )}
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Complete Active Filter Chips Bar (Covers EVERY Active Filter) */}
              {activeFilterCount > 0 && (
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  {query.trim() && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-container text-on-primary-container rounded-sm font-label text-label-sm"
                    >
                      <span>Search: {query.trim()}</span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {category !== "all" && (
                    <button
                      type="button"
                      onClick={() => {
                        setCategory("all");
                        setPartGroup("all");
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-container text-on-primary-container rounded-sm font-label text-label-sm"
                    >
                      <span>
                        {
                          CATEGORY_FILTERS.find((c) => c.slug === category)
                            ?.label
                        }
                      </span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {partGroup !== "all" && (
                    <button
                      type="button"
                      onClick={() => setPartGroup("all")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-container text-on-primary-container rounded-sm font-label text-label-sm"
                    >
                      <span>
                        {
                          PART_GROUP_FILTERS.find((g) => g.value === partGroup)
                            ?.label
                        }
                      </span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {selectedBrands.map((slug) => (
                    <button
                      key={slug}
                      type="button"
                      onClick={() => toggleBrand(slug)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-container text-on-primary-container rounded-sm font-label text-label-sm"
                    >
                      <span>
                        {brands.find((b) => b.slug === slug)?.name ?? slug}
                      </span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ))}
                  {condition !== "all" && (
                    <button
                      type="button"
                      onClick={() => setCondition("all")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-container text-on-primary-container rounded-sm font-label text-label-sm"
                    >
                      <span>
                        Condition:{" "}
                        {
                          CONDITION_FILTERS.find((c) => c.value === condition)
                            ?.label
                        }
                      </span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {fulfillment !== "all" && (
                    <button
                      type="button"
                      onClick={() => setFulfillment("all")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-container text-on-primary-container rounded-sm font-label text-label-sm"
                    >
                      <span>
                        {
                          FULFILLMENT_FILTERS.find(
                            (f) => f.value === fulfillment
                          )?.label
                        }
                      </span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {priceBucket !== "all" && (
                    <button
                      type="button"
                      onClick={() => setPriceBucket("all")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-container text-on-primary-container rounded-sm font-label text-label-sm"
                    >
                      <span>
                        Price:{" "}
                        {
                          PRICE_BUCKETS.find((b) => b.value === priceBucket)
                            ?.label
                        }
                      </span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onSaleOnly && (
                    <button
                      type="button"
                      onClick={() => setOnSaleOnly(false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-accent-container text-on-accent-container rounded-sm font-label text-label-sm"
                    >
                      <span>On Sale Only</span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {inStockOnly && (
                    <button
                      type="button"
                      onClick={() => setInStockOnly(false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-container text-on-primary-container rounded-sm font-label text-label-sm"
                    >
                      <span>In Stock Only</span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="font-label text-label-sm text-on-surface-variant hover:text-primary underline ml-1"
                  >
                    Clear all
                  </button>
                </div>
              )}

              {/* Results: Empty State, Grid View, or Technical List View */}
              <div ref={resultsRef}>
                {filteredProducts.length === 0 ? (
                  <div className="bg-surface border border-outline-variant rounded p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
                    <p className="font-headline text-headline-sm text-on-surface">
                      No matching equipment or parts found
                    </p>
                    <p className="font-body text-body-md text-on-surface-variant max-w-md">
                      Try clearing one or more filters or searching directly by
                      your OEM part number.
                    </p>
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                    >
                      Reset All Filters
                    </button>
                  </div>
                ) : viewMode === "list" ? (
                  <div className="flex flex-col gap-gutter-md">
                    {paginatedProducts.map((product) => (
                      <div key={product.id} data-shop-gsap="result-item">
                        <ProductListRow product={product} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-gutter-lg items-stretch">
                    {paginatedProducts.map((product) => (
                      <div
                        key={product.id}
                        data-shop-gsap="result-item"
                        className="h-full"
                      >
                        <ProductCard product={product} showShortDescription />
                      </div>
                    ))}
                  </div>
                )}

                <PaginationBar
                  page={page}
                  totalPages={totalPages}
                  totalItems={filteredProducts.length}
                  pageSize={pageSize}
                  onPageChange={setPage}
                  onPageSizeChange={setPageSize}
                  pageSizeOptions={[12, 24, 48]}
                  itemLabel="products"
                  scrollTargetRef={resultsRef}
                  className="mt-gutter-lg"
                />
              </div>
            </div>
          </div>
        </SectionContainer>
      </section>

      {/* Slide-Over Mobile Filter Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Catalog Filters"
        >
          <div
            onClick={() => setMobileDrawerOpen(false)}
            className="fixed inset-0 bg-charcoal/60 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-w-sm bg-surface h-full flex flex-col border-r border-outline-variant shadow-2xl">
            <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
              <span className="font-headline text-headline-sm text-on-surface">
                Filter Catalog
              </span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close filters"
                className="w-9 h-9 rounded border border-outline-variant flex items-center justify-center text-on-surface"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-gutter-lg">
              {filterSidebarContent}
            </div>

            <div className="p-gutter-md border-t border-outline-variant bg-surface-container-low flex items-center gap-gutter-sm">
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-gutter-md py-2.5 bg-surface border border-outline-variant rounded font-label text-label-md text-on-surface"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex-1 py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
              >
                Show {filteredProducts.length}{" "}
                {filteredProducts.length === 1 ? "Result" : "Results"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
