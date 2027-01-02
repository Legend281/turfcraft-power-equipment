"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Heart, ShoppingCart, Star, Truck } from "lucide-react";
import {
  getEffectivePriceCents,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import { cn, formatMoney } from "@/lib/utils";
import { Badge, ProductImage } from "@/components/ui";
import { useStorefront } from "./storefront-provider";

/**
 * Compact technical horizontal row for mechanics & commercial fleet buyers
 * scanning OEM part numbers, cross-references, specs, stock, and pricing.
 */
export function ProductListRow({ product }: { product: StorefrontProduct }) {
  const { addToCart, toggleWishlist, isWishlisted } = useStorefront();
  const [justAdded, setJustAdded] = React.useState(false);

  const effectivePrice = getEffectivePriceCents(product);
  const hasSale =
    product.salePriceCents != null &&
    product.salePriceCents < product.priceCents;
  const saved = isWishlisted(product.id);
  const topSpecs = Object.entries(product.specifications).slice(0, 3);

  function handleAdd() {
    addToCart(product.id, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  }

  return (
    <article className="group bg-surface border border-outline-variant rounded overflow-hidden hover:border-primary/60 hover:shadow-[0_6px_20px_rgba(18,59,36,0.06)] transition-all duration-state-change flex flex-col sm:flex-row">
      {/* Left Thumbnail */}
      <Link
        href={`/products/${product.slug}`}
        className="relative sm:w-44 md:w-52 aspect-[4/3] sm:aspect-auto bg-surface-container-low border-b sm:border-b-0 sm:border-r border-outline-variant overflow-hidden shrink-0"
      >
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          label={product.brandName}
          mpn={product.mpn}
          categoryHint={product.categoryHint}
          className="group-hover:scale-105 transition-transform duration-500 ease-out"
        />
        {product.badgeText && (
          <Badge
            variant={
              product.badgeTone === "accent"
                ? "accent-solid"
                : product.badgeTone === "error"
                  ? "error"
                  : "primary"
            }
            className="absolute top-2.5 left-2.5"
          >
            {product.badgeText}
          </Badge>
        )}
      </Link>

      {/* Middle Technical Details */}
      <div className="flex-1 p-gutter-md flex flex-col justify-between gap-gutter-sm min-w-0">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-gutter-md gap-y-1">
            <span className="font-label text-label-sm text-primary uppercase">
              {product.brandName}
            </span>
            <span className="font-mono text-mono-sm text-on-surface bg-surface-container-low border border-outline-variant px-1.5 py-0.5 rounded-sm">
              MPN: {product.mpn}
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              SKU: {product.sku}
            </span>
            {product.crossReferenceMpns.length > 0 && (
              <span className="font-mono text-[11px] text-on-surface-variant truncate">
                Replaces: {product.crossReferenceMpns.slice(0, 2).join(", ")}
              </span>
            )}
          </div>

          <h3 className="font-title text-title-md text-on-surface">
            <Link
              href={`/products/${product.slug}`}
              className="hover:text-primary transition-colors"
            >
              {product.name}
            </Link>
          </h3>

          <p className="font-body text-body-sm text-on-surface-variant line-clamp-2">
            {product.shortDescription}
          </p>
        </div>

        {/* Spec Pills + Rating */}
        <div className="flex flex-wrap items-center gap-gutter-xs pt-1">
          {topSpecs.map(([k, v]) => (
            <span
              key={k}
              className="px-2 py-0.5 bg-surface-container-low border border-outline-variant rounded-sm font-mono text-[11px] text-on-surface-variant"
            >
              <strong className="text-on-surface font-medium">{k}:</strong> {v}
            </span>
          ))}
          {product.reviewCount > 0 && (
            <span className="inline-flex items-center gap-1 ml-auto font-body text-body-sm text-on-surface-variant tabular-nums">
              <Star
                className="w-3.5 h-3.5 text-amber-500 fill-amber-400"
                aria-hidden="true"
              />
              <strong className="text-on-surface">
                {product.rating.toFixed(1)}
              </strong>
              <span>({product.reviewCount})</span>
            </span>
          )}
        </div>
      </div>

      {/* Right Pricing & Action Column */}
      <div className="sm:w-52 p-gutter-md bg-surface-container-low/60 border-t sm:border-t-0 sm:border-l border-outline-variant flex sm:flex-col items-center sm:items-end justify-between gap-gutter-sm shrink-0">
        <div className="sm:text-right">
          <div className="flex items-baseline sm:justify-end gap-gutter-xs">
            <span className="font-headline text-headline-sm text-on-surface tabular-nums">
              {formatMoney(effectivePrice)}
            </span>
            {hasSale && (
              <span className="font-body text-body-sm text-on-surface-variant line-through tabular-nums">
                {formatMoney(product.priceCents)}
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 font-body text-body-sm text-success mt-0.5">
            <Truck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{product.shippingNote}</span>
          </span>
        </div>

        <div className="flex items-center gap-gutter-xs sm:w-full">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
            className={cn(
              "w-9 h-9 rounded border flex items-center justify-center transition-colors shrink-0",
              saved
                ? "bg-error-container border-error/40 text-error"
                : "bg-surface border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary"
            )}
          >
            <Heart className={cn("w-4 h-4", saved && "fill-current")} />
          </button>

          <button
            type="button"
            onClick={handleAdd}
            className={cn(
              "flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-gutter-md rounded font-label text-label-md active:scale-[0.98] transition-all duration-state-change",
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
                <span>Add to Cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
