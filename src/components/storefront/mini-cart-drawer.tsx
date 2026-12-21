"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { STORE_SETTINGS } from "@/lib/data/dev-storefront";
import { formatMoney } from "@/lib/utils";
import { ProductImage } from "@/components/ui";
import { useStorefront } from "./storefront-provider";

export function MiniCartDrawer() {
  const {
    miniCartOpen,
    setMiniCartOpen,
    getCartItemsDetailed,
    cartCount,
    cartSubtotalCents,
    updateCartQty,
    removeFromCart,
    lastAddedNotice,
    dismissAddedNotice,
  } = useStorefront();

  const items = getCartItemsDetailed();
  const qualifiesFree =
    cartSubtotalCents >= STORE_SETTINGS.freeGroundThresholdCents;
  const remaining = Math.max(
    0,
    STORE_SETTINGS.freeGroundThresholdCents - cartSubtotalCents
  );
  const progressPct = Math.min(
    100,
    Math.round(
      (cartSubtotalCents / STORE_SETTINGS.freeGroundThresholdCents) * 100
    )
  );

  React.useEffect(() => {
    if (!miniCartOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMiniCartOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [miniCartOpen, setMiniCartOpen]);

  return (
    <>
      {/* Non-Intrusive Add-to-Cart Toast */}
      {lastAddedNotice && !miniCartOpen && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 w-[calc(100%-2.5rem)] max-w-sm bg-charcoal text-on-charcoal border border-secondary rounded-md p-gutter-md shadow-[0_12px_32px_rgba(23,28,25,0.28)] flex flex-col gap-gutter-sm"
        >
          <div className="flex items-start justify-between gap-gutter-sm">
            <div className="flex items-start gap-gutter-sm min-w-0">
              <CheckCircle2
                className="w-5 h-5 text-accent shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="font-label text-label-sm text-accent uppercase">
                  Added to Cart (×{lastAddedNotice.quantityAdded})
                </p>
                <p className="font-title text-title-sm text-surface truncate mt-0.5">
                  {lastAddedNotice.productName}
                </p>
                <span className="font-mono text-mono-sm text-on-charcoal/75">
                  MPN: {lastAddedNotice.mpn}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissAddedNotice}
              aria-label="Dismiss notification"
              className="text-on-charcoal/70 hover:text-surface"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-gutter-sm pt-1">
            <button
              type="button"
              onClick={() => {
                dismissAddedNotice();
                setMiniCartOpen(true);
              }}
              className="flex-1 py-2 bg-primary text-on-primary rounded font-label text-label-sm hover:bg-secondary transition-colors"
            >
              Quick View Cart ({cartCount})
            </button>
            <Link
              href="/checkout"
              onClick={dismissAddedNotice}
              className="px-gutter-md py-2 bg-accent text-on-accent rounded font-label text-label-sm hover:bg-accent-container transition-colors"
            >
              Checkout
            </Link>
          </div>
        </div>
      )}

      {/* Slide-Over Mini-Cart Drawer */}
      {miniCartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Cart Drawer"
        >
          <div
            onClick={() => setMiniCartOpen(false)}
            className="fixed inset-0 bg-charcoal/60 backdrop-blur-[1px]"
          />

          <div className="relative z-10 w-full max-w-md bg-surface h-full flex flex-col border-l border-outline-variant shadow-2xl">
            {/* Drawer Header */}
            <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
              <div className="flex items-center gap-gutter-sm">
                <ShoppingCart className="w-5 h-5 text-primary" />
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Cart ({cartCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMiniCartOpen(false)}
                aria-label="Close cart drawer"
                className="w-9 h-9 rounded border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Free Ground Shipping Progress */}
            {items.length > 0 && (
              <div className="px-gutter-lg py-gutter-sm bg-surface-container-low border-b border-outline-variant flex flex-col gap-1.5">
                <div className="flex items-center gap-gutter-xs font-body text-body-sm text-on-surface">
                  <Truck className="w-4 h-4 text-primary shrink-0" />
                  {qualifiesFree ? (
                    <span>
                      Unlocked{" "}
                      <strong className="text-primary">
                        Free Ground Parts Shipping
                      </strong>
                    </span>
                  ) : (
                    <span>
                      Add{" "}
                      <strong className="font-mono tabular-nums">
                        {formatMoney(remaining)}
                      </strong>{" "}
                      for Free Ground Shipping
                    </span>
                  )}
                </div>
                <div className="w-full h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto divide-y divide-outline-variant">
              {items.length === 0 ? (
                <div className="p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
                  <ShoppingCart className="w-8 h-8 text-on-surface-variant" />
                  <p className="font-title text-title-md text-on-surface">
                    Your cart is empty
                  </p>
                  <Link
                    href="/shop"
                    onClick={() => setMiniCartOpen(false)}
                    className="px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                  >
                    Browse Catalog
                  </Link>
                </div>
              ) : (
                items.map(({ product, quantity, lineTotalCents }) => (
                  <div
                    key={product.id}
                    className="p-gutter-md flex gap-gutter-md"
                  >
                    <Link
                      href={`/products/${product.slug}`}
                      onClick={() => setMiniCartOpen(false)}
                      className="w-16 h-16 rounded border border-outline-variant overflow-hidden shrink-0 bg-surface-container-low"
                    >
                      <ProductImage
                        src={product.imageUrl}
                        alt={product.name}
                        label={product.brandName}
                        categoryHint={product.categoryHint}
                      />
                    </Link>
                    <div className="flex-1 min-w-0 flex flex-col gap-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${product.slug}`}
                          onClick={() => setMiniCartOpen(false)}
                          className="font-title text-title-sm text-on-surface hover:text-primary line-clamp-2"
                        >
                          {product.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromCart(product.id)}
                          aria-label={`Remove ${product.name}`}
                          className="text-on-surface-variant hover:text-error shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <span className="font-mono text-mono-sm text-on-surface-variant">
                        MPN: {product.mpn}
                      </span>
                      <div className="flex items-center justify-between pt-1">
                        <div className="inline-flex items-center border border-outline-variant rounded bg-surface-container-low">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() =>
                              updateCartQty(product.id, quantity - 1)
                            }
                            className="w-7 h-7 flex items-center justify-center hover:bg-surface-container"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center font-mono text-mono-sm tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() =>
                              updateCartQty(product.id, quantity + 1)
                            }
                            className="w-7 h-7 flex items-center justify-center hover:bg-surface-container"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                          {formatMoney(lineTotalCents)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Drawer Footer */}
            {items.length > 0 && (
              <div className="p-gutter-lg border-t border-outline-variant bg-surface-container-low flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-md text-on-surface-variant">
                    Subtotal
                  </span>
                  <span className="font-headline text-headline-sm text-on-surface tabular-nums">
                    {formatMoney(cartSubtotalCents)}
                  </span>
                </div>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Shipping, LTL freight, and tax calculated at checkout.
                </p>
                <div className="grid grid-cols-2 gap-gutter-sm pt-1">
                  <Link
                    href="/cart"
                    onClick={() => setMiniCartOpen(false)}
                    className="py-2.5 text-center bg-surface border border-outline-variant rounded font-label text-label-md text-on-surface hover:border-primary hover:text-primary"
                  >
                    View Full Cart
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setMiniCartOpen(false)}
                    className="inline-flex items-center justify-center gap-1 py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                  >
                    <span>Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
