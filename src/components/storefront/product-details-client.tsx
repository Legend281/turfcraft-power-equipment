"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Check,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
} from "lucide-react";
import {
  DEV_EQUIPMENT_MODELS,
  DEV_PRODUCTS,
  getEffectivePriceCents,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import { cn, formatMoney } from "@/lib/utils";
import { Badge, ProductImage, SectionContainer } from "@/components/ui";
import { ProductCard } from "./product-card";
import { useStorefront } from "./storefront-provider";

const SAMPLE_REVIEWS = [
  {
    id: "r1",
    title: "Bolted right onto my ZT1-54",
    author: "Dale H. · Ohio",
    rating: 5,
    date: "March 2026",
    body: "Zero vibration after swapping all three spindles and the Kevlar belt. Threads and star mounts matched the factory deck perfectly.",
  },
  {
    id: "r2",
    title: "Genuine OEM spindles, not cheap cast",
    author: "Marcus V. · Vance Lawn Care",
    rating: 5,
    date: "February 2026",
    body: "We run 54-inch decks 40 hours a week. These are authentic heavy bearings with grease zerks—worth every penny over bargain kits.",
  },
  {
    id: "r3",
    title: "Fast shipping before spring rush",
    author: "Robert K. · Michigan",
    rating: 5,
    date: "February 2026",
    body: "Ordered at 1:45 PM EST and UPS tracking updated that afternoon. Arrived in 2 days well-boxed.",
  },
];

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

  const fbtProducts = DEV_PRODUCTS.filter(
    (p) => p.id !== product.id && p.categorySlug === "mower-engine-parts"
  ).slice(0, 2);

  const [selectedFbt, setSelectedFbt] = React.useState<string[]>(
    fbtProducts.map((p) => p.id)
  );

  const effectivePrice = getEffectivePriceCents(product);
  const hasSale =
    product.salePriceCents != null &&
    product.salePriceCents < product.priceCents;
  const saved = isWishlisted(product.id);

  const compatibleModels = DEV_EQUIPMENT_MODELS.filter((m) =>
    product.compatibleModelSlugs.includes(m.slug)
  );

  const relatedProducts = DEV_PRODUCTS.filter((p) => p.id !== product.id).slice(
    0,
    4
  );

  const galleryList =
    product.galleryUrls && product.galleryUrls.length > 0
      ? product.galleryUrls
      : [
          product.imageUrl,
          "/images/banners/hero-workshop-parts.jpg",
          "/images/products/spindle-assembly.jpg",
          "/images/products/kevlar-belt.jpg",
        ];

  const thumbs = galleryList.map((url, idx) => ({
    url,
    label:
      idx === 0
        ? product.name
        : `${product.brandName} — Detail View ${idx + 1}`,
  }));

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
      {/* Breadcrumbs */}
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
            <Link href="/shop" className="hover:text-primary">
              Shop All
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
            {/* Left Column: Gallery */}
            <div className="lg:col-span-6 flex flex-col gap-gutter-md">
              <div className="aspect-[4/3] bg-surface-container-low border border-outline-variant rounded overflow-hidden">
                <ProductImage
                  src={thumbs[activeThumb]?.url ?? product.imageUrl}
                  alt={thumbs[activeThumb]?.label ?? product.name}
                  label={thumbs[activeThumb]?.label}
                  mpn={product.mpn}
                  categoryHint={product.categoryHint}
                />
              </div>
              <div className="grid grid-cols-4 gap-gutter-sm">
                {thumbs.map((t, idx) => (
                  <button
                    key={`${t.url}-${idx}`}
                    type="button"
                    onClick={() => setActiveThumb(idx)}
                    className={cn(
                      "aspect-square rounded border overflow-hidden text-left transition-colors bg-surface-container-low",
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
            </div>

            {/* Right Column: Purchase Panel & OEM Fitment */}
            <div className="lg:col-span-6 flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <Link
                  href={`/shop?brand=${product.brandSlug}`}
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
                  OEM MPN: <strong className="text-on-surface">{product.mpn}</strong>
                </span>
                <span>
                  SKU: <strong className="text-on-surface">{product.sku}</strong>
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
              <div className="flex flex-wrap items-stretch gap-gutter-sm pt-gutter-xs">
                <div className="inline-flex items-center border border-outline-variant rounded bg-surface-container-low">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-10 h-11 flex items-center justify-center text-on-surface hover:bg-surface-container"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center font-mono text-mono-md text-on-surface tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQty((q) => Math.min(product.stockQty, q + 1))}
                    className="w-10 h-11 flex items-center justify-center text-on-surface hover:bg-surface-container"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddMain}
                  className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 bg-primary text-on-primary font-label text-label-lg rounded hover:bg-secondary transition-colors"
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
                  className="px-gutter-lg py-3 bg-accent text-on-accent font-label text-label-lg rounded hover:bg-accent-container transition-colors"
                >
                  Buy Now
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
                  className={cn(
                    "w-12 flex items-center justify-center rounded border transition-colors",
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
                      OEM Exact-Fit Guarantee
                    </strong>
                    <span className="text-on-surface-variant">
                      30-day returns on uninstalled parts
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
                    className="w-full py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                  >
                    Add Selected to Cart
                  </button>
                </div>
              </div>
            </div>
          </SectionContainer>
        </section>
      )}

      {/* Description, Technical Specifications & Compatible Equipment Models */}
      <section className="py-gutter-xl lg:py-section-sm bg-surface border-b border-outline-variant">
        <SectionContainer className="flex flex-col gap-section-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
            <div className="lg:col-span-7 flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-md text-on-surface">
                Product Description
              </h2>
              <p className="font-body text-body-lg text-on-surface-variant text-pretty">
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

          {/* Compatible Equipment Models Table */}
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
                href="/categories/mower-engine-parts"
                className="font-label text-label-md text-primary hover:underline"
              >
                Browse all mower &amp; engine parts →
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
                  {(compatibleModels.length > 0
                    ? compatibleModels
                    : DEV_EQUIPMENT_MODELS.slice(0, 2)
                  ).map((m) => (
                    <tr key={m.slug}>
                      <td className="py-3 px-gutter-md font-title text-title-sm text-on-surface">
                        {m.brandName}
                      </td>
                      <td className="py-3 px-gutter-md font-mono text-mono-sm text-primary">
                        <Link
                          href={`/shop?brand=${m.brandSlug}`}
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

          {/* Customer Reviews */}
          <div id="reviews" className="flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-on-surface">
              Customer Reviews
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
              {SAMPLE_REVIEWS.map((r) => (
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

      {/* Related Replacement Parts */}
      <section className="py-gutter-xl lg:py-section-sm bg-background">
        <SectionContainer className="flex flex-col gap-gutter-lg">
          <h2 className="font-headline text-headline-md text-on-surface">
            Related Replacement Parts &amp; Recently Viewed
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
