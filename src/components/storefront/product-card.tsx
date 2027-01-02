"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, Heart, ShoppingCart, Star } from "lucide-react";
import {
  getEffectivePriceCents,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import { cn, formatMoney } from "@/lib/utils";
import { Badge, ProductImage } from "@/components/ui";
import { useStorefront } from "./storefront-provider";

export interface ProductCardProps {
  product: StorefrontProduct;
  ctaLabel?: string;
  showShortDescription?: boolean;
}

function isMeaningfulSpec(key: string, value: string): boolean {
  const k = key.trim().toLowerCase();
  const v = value.trim().toLowerCase();
  if (!k || !v) return false;
  // Filter out empty or zero-value scraped shipping dimensions (e.g. "0 Inch", "0 Gram", "Width Weight Height Length")
  if (k.includes("width weight height") || k.includes("height length")) return false;
  if (/^(0(\.0+)?\s*(inch|inches|in|gram|grams|g|lb|lbs|oz|cm|mm|kg)?\s*)+$/i.test(v)) {
    return false;
  }
  if (v === "n/a" || v === "none" || v === "null" || v === "-" || v === "no") {
    return false;
  }
  return true;
}

export function ProductCard({
  product,
  ctaLabel = "Add",
  showShortDescription = false,
}: ProductCardProps) {
  const { addToCart, toggleWishlist, isWishlisted } = useStorefront();
  const [justAdded, setJustAdded] = React.useState(false);

  const effectivePrice = getEffectivePriceCents(product);
  const hasSale =
    product.salePriceCents != null &&
    product.salePriceCents < product.priceCents;
  const saved = isWishlisted(product.id);

  // Pull first meaningful technical spec for the hover mechanical spec bar
  const primarySpecEntry = Object.entries(product.specifications).find(([k, v]) =>
    isMeaningfulSpec(k, String(v ?? ""))
  );

  function handleAdd() {
    addToCart(product.id, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  }

  return (
    <article className="group hover-card-lift h-full flex flex-col justify-between bg-surface border border-outline-variant rounded overflow-hidden hover:border-primary/60 transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]">
      <div>
        <div className="relative aspect-[4/3] bg-surface-container-low overflow-hidden border-b border-outline-variant">
          <Link
            href={`/products/${product.slug}`}
            className="block w-full h-full"
          >
            <ProductImage
              src={product.imageUrl}
              alt={product.name}
              label={`${product.brandName} · ${product.categoryName}`}
              mpn={product.mpn}
              categoryHint={product.categoryHint}
              className="group-hover:scale-105 transition-transform duration-surface-enter ease-surface-enter"
            />
          </Link>

          {product.badgeText && (
            <Badge
              variant={
                product.badgeTone === "accent"
                  ? "accent-solid"
                  : product.badgeTone === "error"
                    ? "error"
                    : "primary"
              }
              className="absolute top-3 left-3 z-10"
            >
              {product.badgeText}
            </Badge>
          )}

          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
            className={cn(
              "absolute top-3 right-3 z-10 w-8 h-8 rounded bg-surface/90 border border-outline-variant flex items-center justify-center active:scale-[0.92] transition-[transform,color,border-color] duration-150",
              saved
                ? "text-error border-error/40"
                : "text-on-surface-variant hover:text-primary"
            )}
          >
            <Heart
              className={cn("w-4 h-4", saved && "fill-current")}
              aria-hidden="true"
            />
          </button>

          {/* Gliding Mechanical Spec Strip on Hover */}
          <Link
            href={`/products/${product.slug}`}
            className="hidden sm:flex items-center justify-between gap-gutter-sm absolute inset-x-0 bottom-0 z-10 px-gutter-md py-2 bg-charcoal/90 text-on-charcoal backdrop-blur-xs translate-y-full group-hover:translate-y-0 transition-transform duration-surface-enter ease-surface-enter"
          >
            <span className="font-mono text-mono-sm text-accent truncate">
              {primarySpecEntry
                ? `${primarySpecEntry[0]}: ${primarySpecEntry[1]}`
                : `MPN: ${product.mpn}`}
            </span>
            <span className="inline-flex items-center gap-1 font-label text-label-sm text-surface shrink-0">
              <span>Inspect</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </Link>
        </div>

        <div className="p-gutter-md flex flex-col gap-gutter-xs">
          <header>
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-primary uppercase">
                {product.brandName}
              </span>
              <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                MPN: {product.mpn}
              </span>
            </div>
            <h3 className="font-title text-title-md text-on-surface mt-gutter-xs">
              <Link
                href={`/products/${product.slug}`}
                className="hover:text-primary transition-colors"
              >
                {product.name}
              </Link>
            </h3>
          </header>

          {showShortDescription && (
            <p className="font-body text-body-sm text-on-surface-variant line-clamp-2">
              {product.shortDescription}
            </p>
          )}

          {product.reviewCount > 0 && (
            <div className="flex items-center gap-gutter-xs mt-gutter-xs">
              <Star
                className="w-3.5 h-3.5 text-amber-500 fill-amber-400"
                aria-hidden="true"
              />
              <span className="font-label text-label-md text-on-surface tabular-nums">
                {product.rating.toFixed(1)}
              </span>
              <span className="font-body text-body-sm text-on-surface-variant tabular-nums">
                ({product.reviewCount}{" "}
                {product.reviewCount === 1 ? "review" : "reviews"})
              </span>
            </div>
          )}
        </div>
      </div>

      <footer className="px-gutter-md pb-gutter-md pt-gutter-sm flex items-center justify-between gap-gutter-sm border-t border-outline-variant">
        <div className="flex flex-col">
          <div className="flex items-baseline gap-gutter-xs">
            <span className="font-title text-title-lg text-on-surface tabular-nums">
              {formatMoney(effectivePrice)}
            </span>
            {hasSale && (
              <span className="font-body text-body-sm text-on-surface-variant line-through tabular-nums">
                {formatMoney(product.priceCents)}
              </span>
            )}
          </div>
          <span className="font-body text-body-sm text-success">
            {product.shippingNote}
          </span>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className={cn(
            "inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 rounded font-label text-label-md active:scale-[0.97] transition-[transform,background-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] shrink-0",
            justAdded
              ? "bg-primary-container text-on-primary-container"
              : "bg-primary text-on-primary hover:bg-secondary"
          )}
        >
          {justAdded ? (
            <>
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>Added</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              <span>{ctaLabel}</span>
            </>
          )}
        </button>
      </footer>
    </article>
  );
}
