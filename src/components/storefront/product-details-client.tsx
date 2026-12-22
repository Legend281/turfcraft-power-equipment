"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Expand,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  X,
} from "lucide-react";
import {
  DEV_EQUIPMENT_MODELS,
  DEV_PRODUCTS,
  STOREFRONT_DEPARTMENTS,
  getEffectivePriceCents,
  type StorefrontDepartmentKey,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import { cn, formatMoney } from "@/lib/utils";
import { Badge, ProductImage, SectionContainer } from "@/components/ui";
import { ProductCard } from "./product-card";
import { useStorefront } from "./storefront-provider";

interface ReviewItem {
  id: string;
  title: string;
  author: string;
  rating: number;
  date: string;
  body: string;
}

function getContextualReviews(product: StorefrontProduct): ReviewItem[] {
  if (product.categoryHint === "mower" && product.condition !== "new") {
    return [
      {
        id: "um1",
        title: "Arrived deck-leveled and ready to mow",
        author: "Travis M. · Ohio",
        rating: 5,
        date: "March 2026",
        body: "Hour meter matched the listing and all fluids were spotless. Went straight off the liftgate onto our crew trailer without needing a single adjustment.",
      },
      {
        id: "um2",
        title: "Honest inspection report saved us thousands",
        author: "Kevin R. · Greenline Turf",
        rating: 5,
        date: "February 2026",
        body: "Having compression readings and a 90-day powertrain guarantee made buying a used commercial zero-turn online completely stress-free.",
      },
      {
        id: "um3",
        title: "Smooth LTL liftgate delivery",
        author: "Paul D. · Indiana",
        rating: 5,
        date: "February 2026",
        body: "Freight carrier called a day ahead, lowered it smoothly into our driveway, and the blades were freshly sharpened.",
      },
    ];
  }

  if (product.categoryHint === "mower") {
    return [
      {
        id: "nm1",
        title: "Zero assembly headaches — true dealer PDI",
        author: "Brian S. · Michigan",
        rating: 5,
        date: "March 2026",
        body: "Unlike big-box stores, TurfCraft leveled the deck, torqued the spindles, and tested the hydro drive before crating it.",
      },
      {
        id: "nm2",
        title: "Cut quality is razor sharp at full ground speed",
        author: "Marcus V. · Vance Lawn Care",
        rating: 5,
        date: "February 2026",
        body: "Added this machine to our commercial lineup for spring. Heavy fabricated deck holds a clean stripe even in thick damp grass.",
      },
      {
        id: "nm3",
        title: "Responsive counter & easy warranty registration",
        author: "Greg T. · Pennsylvania",
        rating: 5,
        date: "February 2026",
        body: "Counter rep confirmed our acreage sizing before ordering and sent full warranty paperwork with the bill of lading.",
      },
    ];
  }

  if (product.condition !== "new") {
    return [
      {
        id: "up1",
        title: "Clean OEM pull — saved over 50% vs new",
        author: "Wayne B. · Kentucky",
        rating: 5,
        date: "March 2026",
        body: "Bench-tested condition was exactly as described. Bolted straight up with clean threads and saved our mower from being sidelined.",
      },
      {
        id: "up2",
        title: "Packed properly and shipped same afternoon",
        author: "Chris L. · Ohio",
        rating: 5,
        date: "February 2026",
        body: "Drained clean, double-boxed with heavy foam, and arrived two days later. Exact factory part for half the dealer list price.",
      },
      {
        id: "up3",
        title: "Trustworthy used parts desk",
        author: "Dan K. · West Virginia",
        rating: 5,
        date: "January 2026",
        body: "Staff verified the OEM part cross-reference before shipping so we didn't waste a week on returns.",
      },
    ];
  }

  return [
    {
      id: "np1",
      title: "Genuine OEM fitment — bolted right on",
      author: "Dale H. · Ohio",
      rating: 5,
      date: "March 2026",
      body: "Matched the factory dimensions and part number exactly. Zero wobble or belt alignment issues after installation.",
    },
    {
      id: "np2",
      title: "Heavy commercial quality, not bargain knockoff",
      author: "Marcus V. · Vance Lawn Care",
      rating: 5,
      date: "February 2026",
      body: "We run our decks 40 hours a week. Authentic OEM parts hold up all season and pay for themselves in avoided downtime.",
    },
    {
      id: "np3",
      title: "Fast same-day shipping before spring rush",
      author: "Robert K. · Michigan",
      rating: 5,
      date: "February 2026",
      body: "Ordered at 1:45 PM EST and UPS tracking updated that afternoon. Arrived in 2 days well-boxed.",
    },
  ];
}

function resolveProductDepartment(
  product: StorefrontProduct
): StorefrontDepartmentKey {
  if (product.categoryHint === "mower") {
    return product.condition === "new" ? "new-mowers" : "used-mowers";
  }
  return product.condition === "new" ? "new-parts" : "used-parts";
}

export function ProductDetailsClient({
  product,
}: {
  product: StorefrontProduct;
}) {
  const router = useRouter();
  const { addToCart, toggleWishlist, isWishlisted } = useStorefront();
  const [qty, setQty] = React.useState(1);
  const [activeThumb, setActiveThumb] = React.useState(0);
  const [addedToast, setAddedToast] = React.useState(false);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const [showStickyMobileBar, setShowStickyMobileBar] = React.useState(false);
  const buyActionsRef = React.useRef<HTMLDivElement | null>(null);

  const departmentKey = resolveProductDepartment(product);
  const deptConfig = STOREFRONT_DEPARTMENTS[departmentKey];
  const reviews = React.useMemo(() => getContextualReviews(product), [product]);

  // Frequently bought together: prefer same-brand or compatible OEM parts
  const fbtProducts = React.useMemo(() => {
    const sameBrandParts = DEV_PRODUCTS.filter(
      (p) =>
        p.id !== product.id &&
        p.categoryHint !== "mower" &&
        p.condition === "new" &&
        p.brandSlug === product.brandSlug
    );
    const fallbackParts = DEV_PRODUCTS.filter(
      (p) =>
        p.id !== product.id &&
        p.categorySlug === "mower-engine-parts" &&
        p.condition === "new" &&
        !sameBrandParts.some((sb) => sb.id === p.id)
    );
    return [...sameBrandParts, ...fallbackParts].slice(0, 2);
  }, [product.id, product.brandSlug]);

  const [selectedFbt, setSelectedFbt] = React.useState<string[]>(() =>
    fbtProducts.map((p) => p.id)
  );

  const effectivePrice = getEffectivePriceCents(product);
  const hasSale =
    product.salePriceCents != null &&
    product.salePriceCents < product.priceCents;
  const saved = isWishlisted(product.id);

  const compatibleModels = React.useMemo(
    () =>
      DEV_EQUIPMENT_MODELS.filter((m) =>
        product.compatibleModelSlugs.includes(m.slug)
      ),
    [product.compatibleModelSlugs]
  );

  const relatedProducts = React.useMemo(() => {
    const sameDept = DEV_PRODUCTS.filter(
      (p) =>
        p.id !== product.id && resolveProductDepartment(p) === departmentKey
    );
    const sameBrand = DEV_PRODUCTS.filter(
      (p) =>
        p.id !== product.id &&
        p.brandSlug === product.brandSlug &&
        !sameDept.some((sd) => sd.id === p.id)
    );
    const others = DEV_PRODUCTS.filter(
      (p) =>
        p.id !== product.id &&
        !sameDept.some((sd) => sd.id === p.id) &&
        !sameBrand.some((sb) => sb.id === p.id)
    );
    return [...sameDept, ...sameBrand, ...others].slice(0, 4);
  }, [product.id, product.brandSlug, departmentKey]);

  // Only show genuine gallery images belonging to this product (no unrelated part thumbnails!)
  const thumbs = React.useMemo(() => {
    const list =
      product.galleryUrls && product.galleryUrls.length > 0
        ? product.galleryUrls
        : [product.imageUrl];
    return list.map((url, idx) => ({
      url,
      label:
        idx === 0
          ? product.name
          : `${product.brandName} — Detail View ${idx + 1}`,
    }));
  }, [product.galleryUrls, product.imageUrl, product.name, product.brandName]);

  // Observe buy box on mobile to reveal sticky bottom Add-to-Cart bar cleanly
  React.useEffect(() => {
    const el = buyActionsRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry) {
          setShowStickyMobileBar(!entry.isIntersecting);
        }
      },
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Keyboard navigation for Lightbox
  React.useEffect(() => {
    if (!lightboxOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight" && thumbs.length > 1) {
        setActiveThumb((prev) => (prev + 1) % thumbs.length);
      }
      if (e.key === "ArrowLeft" && thumbs.length > 1) {
        setActiveThumb((prev) => (prev - 1 + thumbs.length) % thumbs.length);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, thumbs.length]);

  function handleAddMain() {
    addToCart(product.id, qty);
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 1400);
  }

  function handleBuyNow() {
    addToCart(product.id, qty);
    router.push("/checkout");
  }

  function toggleFbt(id: string) {
    setSelectedFbt((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function addSelectedBundle() {
    addToCart(product.id, 1);
    selectedFbt.forEach((id) => addToCart(id, 1));
    router.push("/cart");
  }

  const bundleTotal =
    effectivePrice +
    fbtProducts
      .filter((p) => selectedFbt.includes(p.id))
      .reduce((sum, p) => sum + getEffectivePriceCents(p), 0);

  return (
    <>
      {/* Accurate Department > Brand Breadcrumbs */}
      <div className="bg-surface border-b border-outline-variant py-gutter-sm">
        <SectionContainer>
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-gutter-xs font-body text-body-sm text-on-surface-variant"
          >
            <Link href="/" className="hover:text-primary">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <Link href={deptConfig.basePath} className="hover:text-primary">
              {deptConfig.label}
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <Link
              href={`${deptConfig.basePath}/${product.brandSlug}`}
              className="hover:text-primary"
            >
              {product.brandName}
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-on-surface font-medium line-clamp-1">
              {product.name}
            </span>
          </nav>
        </SectionContainer>
      </div>

      {/* Product Primary Overview */}
      <section className="bg-surface border-b border-outline-variant py-gutter-xl">
        <SectionContainer>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
            {/* Left Column: Authentic Gallery + Click-to-Zoom Lightbox */}
            <div className="lg:col-span-6 flex flex-col gap-gutter-md">
              <div className="group relative aspect-[4/3] bg-surface-container-low border border-outline-variant rounded overflow-hidden">
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label="Inspect full-screen product photograph"
                  className="block w-full h-full cursor-zoom-in text-left"
                >
                  <ProductImage
                    src={thumbs[activeThumb]?.url ?? product.imageUrl}
                    alt={thumbs[activeThumb]?.label ?? product.name}
                    label={thumbs[activeThumb]?.label}
                    mpn={product.mpn}
                    categoryHint={product.categoryHint}
                    className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-charcoal/85 text-surface rounded-sm border border-secondary font-label text-xs backdrop-blur-xs">
                    <Expand className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                    <span>Zoom Photo</span>
                  </span>
                </button>
              </div>

              {thumbs.length > 1 && (
                <div className="grid grid-cols-4 gap-gutter-sm">
                  {thumbs.map((t, idx) => (
                    <button
                      key={`${t.url}-${idx}`}
                      type="button"
                      onClick={() => setActiveThumb(idx)}
                      className={cn(
                        "aspect-square rounded border overflow-hidden text-left transition-colors bg-surface-container-low active:scale-[0.97]",
                        activeThumb === idx
                          ? "border-primary ring-1 ring-primary"
                          : "border-outline-variant hover:border-outline"
                      )}
                    >
                      <ProductImage
                        src={t.url}
                        alt={t.label}
                        label={`View ${idx + 1}`}
                        categoryHint={product.categoryHint}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: Purchase Panel & OEM Fitment */}
            <div className="lg:col-span-6 flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <Link
                  href={`${deptConfig.basePath}/${product.brandSlug}`}
                  className="font-label text-label-md text-primary uppercase hover:underline"
                >
                  {product.brandName}
                </Link>
                <Badge variant="default" className="capitalize">
                  {product.condition}
                </Badge>
                {product.badgeText && (
                  <Badge variant="primary">{product.badgeText}</Badge>
                )}
              </div>

              <h1 className="font-headline text-headline-lg text-on-surface">
                {product.name}
              </h1>

              {/* Prominent Part Numbers */}
              <div className="flex flex-wrap items-center gap-gutter-md py-gutter-sm px-gutter-md bg-surface-container-low border border-outline-variant rounded font-mono text-mono-sm text-on-surface-variant">
                <span>
                  OEM MPN:{" "}
                  <strong className="text-on-surface">{product.mpn}</strong>
                </span>
                <span>
                  SKU:{" "}
                  <strong className="text-on-surface">{product.sku}</strong>
                </span>
                {product.crossReferenceMpns.length > 0 && (
                  <span>
                    Replaces:{" "}
                    <strong className="text-on-surface">
                      {product.crossReferenceMpns.slice(0, 3).join(", ")}
                    </strong>
                  </span>
                )}
              </div>

              {/* Rating */}
              <div className="flex items-center gap-gutter-sm">
                <div className="flex items-center gap-0.5 text-primary">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className="w-4 h-4 fill-primary"
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <span className="font-label text-label-md text-on-surface tabular-nums">
                  {product.rating.toFixed(1)}
                </span>
                <a
                  href="#reviews"
                  className="font-body text-body-sm text-on-surface-variant hover:text-primary underline"
                >
                  ({product.reviewCount} verified reviews)
                </a>
              </div>

              {/* Price & Stock */}
              <div className="py-gutter-md border-y border-outline-variant flex flex-wrap items-baseline justify-between gap-gutter-md">
                <div className="flex items-baseline gap-gutter-sm">
                  <span className="font-display text-headline-lg text-on-surface tabular-nums">
                    {formatMoney(effectivePrice)}
                  </span>
                  {hasSale && (
                    <span className="font-body text-body-lg text-on-surface-variant line-through tabular-nums">
                      {formatMoney(product.priceCents)}
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1.5 font-label text-label-md text-success">
                  <BadgeCheck className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {product.stockQty} in stock · {product.shippingNote}
                  </span>
                </span>
              </div>

              {/* What's Included */}
              {product.includedItems && product.includedItems.length > 0 && (
                <div className="bg-surface-container-low border border-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-primary uppercase">
                    What&apos;s Included in This Kit
                  </span>
                  <ul className="flex flex-col gap-1 font-body text-body-sm text-on-surface">
                    {product.includedItems.map((item) => (
                      <li key={item} className="flex items-start gap-gutter-xs">
                        <Check
                          className="w-4 h-4 text-primary shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Quantity + Primary Actions */}
              <div
                ref={buyActionsRef}
                className="flex flex-wrap items-stretch gap-gutter-sm pt-gutter-xs"
              >
                <div className="inline-flex items-center border border-outline-variant rounded bg-surface-container-low">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-10 h-11 flex items-center justify-center text-on-surface hover:bg-surface-container active:scale-[0.95] transition-transform"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center font-mono text-mono-md text-on-surface tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() =>
                      setQty((q) => Math.min(product.stockQty, q + 1))
                    }
                    className="w-10 h-11 flex items-center justify-center text-on-surface hover:bg-surface-container active:scale-[0.95] transition-transform"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddMain}
                  className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 bg-primary text-on-primary font-label text-label-lg rounded hover:bg-secondary active:scale-[0.97] transition-[transform,background-color] duration-150"
                >
                  {addedToast ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Added to Cart</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-4 h-4" aria-hidden="true" />
                      <span>Add to Cart</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="px-gutter-lg py-3 bg-accent text-on-accent font-label text-label-lg rounded hover:bg-accent-container active:scale-[0.97] transition-[transform,background-color] duration-150"
                >
                  Buy Now
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
                  className={cn(
                    "w-12 flex items-center justify-center rounded border active:scale-[0.95] transition-[transform,border-color,color] duration-150",
                    saved
                      ? "border-error/40 bg-error-container text-error"
                      : "border-outline-variant text-on-surface hover:border-primary"
                  )}
                >
                  <Heart className={cn("w-5 h-5", saved && "fill-current")} />
                </button>
              </div>

              {/* Shipping & Guarantee Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm pt-gutter-sm">
                <div className="flex items-start gap-gutter-sm p-gutter-sm bg-surface-container-low rounded border border-outline-variant">
                  <Truck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div className="font-body text-body-sm">
                    <strong className="text-on-surface block">
                      {product.shippingClass === "freight_ltl"
                        ? "LTL Liftgate Freight / Pickup"
                        : "Same-Day Ground Dispatch"}
                    </strong>
                    <span className="text-on-surface-variant">
                      Ships from Greenwich, OH
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-gutter-sm p-gutter-sm bg-surface-container-low rounded border border-outline-variant">
                  <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div className="font-body text-body-sm">
                    <strong className="text-on-surface block">
                      {product.condition === "new"
                        ? "OEM Exact-Fit Guarantee"
                        : product.categoryHint === "mower"
                          ? "90-Day Powertrain Guarantee"
                          : "30-Day Used Parts Guarantee"}
                    </strong>
                    <span className="text-on-surface-variant">
                      {product.condition === "new"
                        ? "30-day returns on uninstalled parts"
                        : "Shop-inspected before release"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </SectionContainer>
      </section>

      {/* Frequently Bought Together */}
      {fbtProducts.length > 0 && (
        <section className="py-gutter-xl border-b border-outline-variant bg-background">
          <SectionContainer>
            <div className="bg-surface border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-on-surface">
                Frequently Bought Together
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center">
                <div className="lg:col-span-8 flex flex-col gap-gutter-sm">
                  <label className="flex items-center justify-between gap-gutter-md p-gutter-sm bg-surface-container-low rounded border border-primary">
                    <div className="flex items-center gap-gutter-sm">
                      <input
                        type="checkbox"
                        checked
                        readOnly
                        className="rounded-sm border-outline text-primary"
                      />
                      <span className="font-title text-title-sm text-on-surface">
                        This item: {product.name}
                      </span>
                    </div>
                    <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">
                      {formatMoney(effectivePrice)}
                    </span>
                  </label>

                  {fbtProducts.map((p) => (
                    <label
                      key={p.id}
                      className="flex items-center justify-between gap-gutter-md p-gutter-sm bg-surface rounded border border-outline-variant cursor-pointer hover:border-primary"
                    >
                      <div className="flex items-center gap-gutter-sm">
                        <input
                          type="checkbox"
                          checked={selectedFbt.includes(p.id)}
                          onChange={() => toggleFbt(p.id)}
                          className="rounded-sm border-outline text-primary focus:ring-primary"
                        />
                        <div>
                          <span className="font-title text-title-sm text-on-surface block">
                            {p.name}
                          </span>
                          <span className="font-mono text-mono-sm text-on-surface-variant">
                            MPN: {p.mpn}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">
                        {formatMoney(getEffectivePriceCents(p))}
                      </span>
                    </label>
                  ))}
                </div>

                <div className="lg:col-span-4 bg-surface-container-low border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
                  <div>
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Bundle Total ({1 + selectedFbt.length} items)
                    </span>
                    <span className="font-headline text-headline-md text-on-surface tabular-nums block mt-0.5">
                      {formatMoney(bundleTotal)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={addSelectedBundle}
                    className="w-full py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary active:scale-[0.97] transition-[transform,background-color]"
                  >
                    Add Selected to Cart
                  </button>
                </div>
              </div>
            </div>
          </SectionContainer>
        </section>
      )}

      {/* Description, Technical Specifications & Verified Compatible Models */}
      <section className="py-gutter-xl lg:py-section-sm bg-surface border-b border-outline-variant">
        <SectionContainer className="flex flex-col gap-section-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
            <div className="lg:col-span-7 flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-md text-on-surface">
                Product Description
              </h2>
              <p className="font-body text-body-lg text-on-surface-variant text-pretty max-w-[65ch]">
                {product.description}
              </p>
            </div>

            <div className="lg:col-span-5 bg-surface-container-low border border-outline-variant rounded overflow-hidden">
              <div className="px-gutter-md py-gutter-sm border-b border-outline-variant bg-surface">
                <h3 className="font-headline text-title-lg text-on-surface">
                  Technical Specifications
                </h3>
              </div>
              <dl className="divide-y divide-outline-variant">
                {Object.entries(product.specifications).map(([key, val]) => (
                  <div
                    key={key}
                    className="px-gutter-md py-2.5 flex items-center justify-between gap-gutter-md"
                  >
                    <dt className="font-label text-label-sm text-on-surface-variant">
                      {key}
                    </dt>
                    <dd className="font-mono text-mono-sm text-on-surface text-right">
                      {val}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* Compatible Equipment Models Table — rendered ONLY when real verified models exist */}
          {compatibleModels.length > 0 && (
            <div id="compatibility" className="flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-end justify-between gap-gutter-sm">
                <div>
                  <h2 className="font-headline text-headline-md text-on-surface">
                    Compatible Equipment Models
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
                    Verified OEM model fitments maintained by our parts counter.
                  </p>
                </div>
                <Link
                  href="/new-parts"
                  className="font-label text-label-md text-primary hover:underline"
                >
                  Browse all OEM parts by brand →
                </Link>
              </div>

              <div className="border border-outline-variant rounded overflow-hidden overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-outline-variant font-label text-label-sm text-on-surface-variant uppercase">
                      <th className="py-3 px-gutter-md">Manufacturer</th>
                      <th className="py-3 px-gutter-md">Model Number</th>
                      <th className="py-3 px-gutter-md">Equipment Type</th>
                      <th className="py-3 px-gutter-md">Deck / Engine Spec</th>
                      <th className="py-3 px-gutter-md">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant font-body text-body-md">
                    {compatibleModels.map((m) => (
                      <tr key={m.slug}>
                        <td className="py-3 px-gutter-md font-title text-title-sm text-on-surface">
                          {m.brandName}
                        </td>
                        <td className="py-3 px-gutter-md font-mono text-mono-sm text-primary">
                          <Link
                            href={`/new-parts/${m.brandSlug}`}
                            className="hover:underline"
                          >
                            {m.modelNumber}
                          </Link>
                        </td>
                        <td className="py-3 px-gutter-md text-on-surface-variant">
                          {m.equipmentType}
                        </td>
                        <td className="py-3 px-gutter-md text-on-surface-variant">
                          {m.deckSpec} · {m.engineSpec}
                        </td>
                        <td className="py-3 px-gutter-md">
                          <Badge variant="primary">Verified Fit</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Customer Feedback */}
          <div id="reviews" className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="font-headline text-headline-md text-on-surface">
                Customer Feedback
              </h2>
              <span className="font-body text-xs text-on-surface-variant">
                Verified buyer reviews · Live review submission enabled in Phase 4
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
              {reviews.map((r) => (
                <article
                  key={r.id}
                  className="bg-surface-container-low border border-outline-variant rounded p-gutter-lg flex flex-col justify-between gap-gutter-sm"
                >
                  <div>
                    <div className="flex items-center gap-0.5 text-primary mb-2">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star
                          key={i}
                          className="w-3.5 h-3.5 fill-primary"
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <h3 className="font-title text-title-md text-on-surface">
                      {r.title}
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-variant mt-1">
                      {r.body}
                    </p>
                  </div>
                  <div className="pt-gutter-sm border-t border-outline-variant flex items-center justify-between font-body text-body-sm text-on-surface-variant">
                    <span className="font-medium text-on-surface">
                      {r.author}
                    </span>
                    <span>{r.date}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </SectionContainer>
      </section>

      {/* Related Listings */}
      <section className="py-gutter-xl lg:py-section-sm bg-background pb-24 sm:pb-section-sm">
        <SectionContainer className="flex flex-col gap-gutter-lg">
          <h2 className="font-headline text-headline-md text-on-surface">
            More in {deptConfig.label}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </SectionContainer>
      </section>

      {/* Mobile Sticky Quick-Buy Bar */}
      <div
        aria-hidden={!showStickyMobileBar}
        className={cn(
          "sm:hidden fixed inset-x-0 bottom-0 z-40 bg-surface/95 backdrop-blur-md border-t border-outline-variant px-gutter-md py-3 shadow-[0_-8px_24px_rgba(19,24,21,0.12)] flex items-center justify-between gap-gutter-md transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
          showStickyMobileBar ? "translate-y-0" : "translate-y-full pointer-events-none"
        )}
      >
        <div className="min-w-0">
          <span className="font-headline text-title-lg text-on-surface tabular-nums block leading-tight">
            {formatMoney(effectivePrice)}
          </span>
          <span className="font-body text-xs text-success block truncate">
            {product.shippingNote}
          </span>
        </div>
        <button
          type="button"
          onClick={handleAddMain}
          className="inline-flex items-center justify-center gap-1.5 px-gutter-lg py-2.5 bg-primary text-on-primary font-label text-label-md rounded active:scale-[0.97] transition-transform shrink-0"
        >
          {addedToast ? (
            <>
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Added</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              <span>Add to Cart</span>
            </>
          )}
        </button>
      </div>

      {/* Full-Screen Product Photo Lightbox */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full-screen product photograph"
          className="fixed inset-0 z-50 bg-charcoal/92 backdrop-blur-sm flex flex-col items-center justify-center p-gutter-md sm:p-gutter-xl"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative w-full max-w-4xl flex flex-col gap-gutter-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-gutter-md text-surface">
              <div className="min-w-0">
                <span className="font-mono text-xs text-accent block">
                  {product.brandName} · MPN: {product.mpn}
                </span>
                <p className="font-title text-title-sm text-surface truncate">
                  {thumbs[activeThumb]?.label ?? product.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close full-screen photo"
                className="w-10 h-10 rounded bg-surface/10 hover:bg-surface/20 border border-surface/20 flex items-center justify-center text-surface shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative aspect-[4/3] w-full bg-surface rounded overflow-hidden border border-secondary shadow-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbs[activeThumb]?.url ?? product.imageUrl}
                alt={thumbs[activeThumb]?.label ?? product.name}
                className="w-full h-full object-contain bg-surface"
              />
              {thumbs.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() =>
                      setActiveThumb(
                        (prev) => (prev - 1 + thumbs.length) % thumbs.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-charcoal/80 hover:bg-charcoal text-surface flex items-center justify-center border border-surface/20"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() =>
                      setActiveThumb((prev) => (prev + 1) % thumbs.length)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-charcoal/80 hover:bg-charcoal text-surface flex items-center justify-center border border-surface/20"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
