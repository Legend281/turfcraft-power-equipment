"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Minus,
  Plus,
  ShoppingCart,
  Tag,
  Trash2,
  Truck,
} from "lucide-react";
import { formatMoney } from "@/lib/utils";
import { ProductImage, SectionContainer } from "@/components/ui";
import { useStorefront } from "@/components/storefront/storefront-provider";

export default function ShoppingCartPage() {
  const {
    storeSettings,
    getCartItemsDetailed,
    cartSubtotalCents,
    couponCode,
    discountCents,
    updateCartQty,
    removeFromCart,
    applyCouponAsync,
    removeCoupon,
  } = useStorefront();

  const [promoInput, setPromoInput] = React.useState("");
  const [promoFeedback, setPromoFeedback] = React.useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const items = getCartItemsDetailed();
  const hasFreightItem = items.some(
    (i) => i.product.shippingClass === "freight_ltl"
  );
  const qualifiesFreeGround =
    cartSubtotalCents >= storeSettings.freeGroundThresholdCents;
  const remainingForFreeGround = Math.max(
    0,
    storeSettings.freeGroundThresholdCents - cartSubtotalCents
  );

  const estimatedShippingCents =
    items.length === 0 ? 0 : qualifiesFreeGround ? 0 : 1295;
  const taxableCents = Math.max(0, cartSubtotalCents - discountCents);
  const estimatedTaxCents = Math.round(
    (taxableCents * storeSettings.taxRateBps) / 10000
  );
  const taxRateDisplay = (storeSettings.taxRateBps / 100).toFixed(2);
  const totalCents = taxableCents + estimatedShippingCents + estimatedTaxCents;

  async function handleApplyPromo(e: React.FormEvent) {
    e.preventDefault();
    const res = await applyCouponAsync(promoInput);
    setPromoFeedback(res);
    if (res.ok) setPromoInput("");
  }

  return (
    <>
      {/* Page Header */}
      <section className="bg-surface border-b border-outline-variant py-gutter-xl">
        <SectionContainer className="flex flex-col gap-gutter-xs">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-gutter-xs font-body text-body-sm text-on-surface-variant"
          >
            <Link href="/" className="hover:text-primary">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-on-surface font-medium">Shopping Cart</span>
          </nav>
          <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
            Your Shopping Cart
          </h1>
        </SectionContainer>
      </section>

      {/* Cart Workspace */}
      <section className="py-gutter-xl lg:py-section-sm">
        <SectionContainer>
          {items.length === 0 ? (
            /* Empty Cart State (from Stitch shopping_cart/code.html) */
            <div className="max-w-xl mx-auto bg-surface border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
              <div className="w-14 h-14 bg-surface-container text-primary rounded-full flex items-center justify-center">
                <ShoppingCart className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="font-headline text-headline-md text-on-surface">
                Your Shopping Cart is Empty
              </h2>
              <p className="font-body text-body-md text-on-surface-variant max-w-md">
                Browse commercial zero-turn mowers, inspected used fleet, crate
                engines, and genuine OEM replacement blades, belts, and
                spindles.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-xs">
                <Link
                  href="/shop"
                  className="px-gutter-lg py-3 bg-primary text-on-primary font-label text-label-lg rounded hover:bg-secondary"
                >
                  Shop All Equipment
                </Link>
                <Link
                  href="/categories/mower-engine-parts"
                  className="px-gutter-lg py-3 bg-surface text-primary border border-primary font-label text-label-lg rounded hover:bg-surface-container"
                >
                  Browse Mower &amp; Engine Parts
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
              {/* Left Column: Items */}
              <div className="lg:col-span-8 flex flex-col gap-gutter-md">
                {/* Free Shipping Qualifier Banner */}
                <div className="bg-surface-container border border-outline-variant rounded p-gutter-md flex items-center justify-between gap-gutter-md">
                  <div className="flex items-center gap-gutter-sm font-body text-body-md text-on-primary-container">
                    {qualifiesFreeGround ? (
                      <>
                        <CheckCircle2
                          className="w-5 h-5 text-primary shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          Your order qualifies for{" "}
                          <strong>Free Standard Ground Shipping</strong> on
                          eligible OEM parts.
                        </span>
                      </>
                    ) : (
                      <>
                        <Truck
                          className="w-5 h-5 text-primary shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          Add{" "}
                          <strong className="font-mono tabular-nums">
                            {formatMoney(remainingForFreeGround)}
                          </strong>{" "}
                          more to qualify for Free Ground Parts Shipping.
                        </span>
                      </>
                    )}
                  </div>
                  {hasFreightItem && (
                    <span className="px-2 py-0.5 bg-surface border border-outline-variant rounded-sm font-label text-label-sm text-on-surface shrink-0">
                      Includes LTL Freight Item
                    </span>
                  )}
                </div>

                {/* Cart Items List */}
                <div className="bg-surface border border-outline-variant rounded divide-y divide-outline-variant">
                  {items.map(({ product, quantity, unitPriceCents, lineTotalCents }) => (
                    <div
                      key={product.id}
                      className="p-gutter-lg flex flex-col sm:flex-row gap-gutter-md justify-between"
                    >
                      <div className="flex gap-gutter-md">
                        <Link
                          href={`/products/${product.slug}`}
                          className="w-24 h-24 rounded border border-outline-variant overflow-hidden shrink-0 bg-surface-container-low"
                        >
                          <ProductImage
                            src={product.imageUrl}
                            alt={product.name}
                            label={product.brandName}
                            categoryHint={product.categoryHint}
                          />
                        </Link>
                        <div className="flex flex-col gap-gutter-xs">
                          <div className="flex flex-wrap items-center gap-gutter-sm">
                            <span className="font-label text-label-sm text-primary uppercase">
                              {product.brandName}
                            </span>
                            <span className="font-mono text-mono-sm text-on-surface-variant">
                              MPN: {product.mpn}
                            </span>
                          </div>
                          <h2 className="font-title text-title-md text-on-surface">
                            <Link
                              href={`/products/${product.slug}`}
                              className="hover:text-primary"
                            >
                              {product.name}
                            </Link>
                          </h2>
                          <span className="font-body text-body-sm text-success">
                            {product.shippingNote}
                          </span>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-gutter-sm shrink-0">
                        <div className="text-right">
                          <span className="font-title text-title-lg text-on-surface tabular-nums block">
                            {formatMoney(lineTotalCents)}
                          </span>
                          {quantity > 1 && (
                            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                              {formatMoney(unitPriceCents)} each
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-gutter-sm">
                          <div className="inline-flex items-center border border-outline-variant rounded bg-surface-container-low">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() =>
                                updateCartQty(product.id, quantity - 1)
                              }
                              className="w-8 h-8 flex items-center justify-center text-on-surface hover:bg-surface-container"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center font-mono text-mono-sm text-on-surface tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() =>
                                updateCartQty(product.id, quantity + 1)
                              }
                              className="w-8 h-8 flex items-center justify-center text-on-surface hover:bg-surface-container"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeFromCart(product.id)}
                            aria-label={`Remove ${product.name}`}
                            className="w-8 h-8 rounded border border-outline-variant flex items-center justify-center text-on-surface-variant hover:border-error hover:text-error"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Order Summary */}
              <aside className="lg:col-span-4 bg-surface border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md lg:sticky lg:top-28">
                <h2 className="font-headline text-headline-sm text-on-surface border-b border-outline-variant pb-gutter-sm">
                  Order Summary
                </h2>

                {/* Promo Code */}
                <form
                  onSubmit={handleApplyPromo}
                  className="flex flex-col gap-gutter-xs"
                >
                  <label className="font-label text-label-sm text-on-surface">
                    Promo / Fleet Discount Code
                  </label>
                  <div className="flex gap-gutter-xs">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Enter promo code"
                      className="flex-1 px-gutter-sm py-2 bg-surface-container-low border border-outline-variant rounded font-mono text-mono-sm text-on-surface uppercase"
                    />
                    <button
                      type="submit"
                      className="px-gutter-md py-2 bg-surface border border-outline-variant rounded font-label text-label-md text-on-surface hover:border-primary hover:text-primary"
                    >
                      Apply
                    </button>
                  </div>
                  {promoFeedback && (
                    <p
                      className={`font-body text-body-sm ${
                        promoFeedback.ok ? "text-success" : "text-error"
                      }`}
                    >
                      {promoFeedback.message}
                    </p>
                  )}
                  {couponCode && (
                    <div className="flex items-center justify-between px-gutter-sm py-1.5 bg-primary-container text-on-primary-container rounded-sm font-label text-label-sm">
                      <span className="inline-flex items-center gap-1">
                        <Tag className="w-3.5 h-3.5" />
                        {couponCode} applied
                      </span>
                      <button
                        type="button"
                        onClick={removeCoupon}
                        className="underline"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </form>

                {/* Totals */}
                <div className="border-t border-outline-variant pt-gutter-md flex flex-col gap-gutter-xs font-body text-body-md">
                  <div className="flex items-center justify-between">
                    <span className="text-on-surface-variant">Subtotal</span>
                    <span className="text-on-surface tabular-nums">
                      {formatMoney(cartSubtotalCents)}
                    </span>
                  </div>
                  {discountCents > 0 && (
                    <div className="flex items-center justify-between text-success">
                      <span>Discount ({couponCode})</span>
                      <span className="tabular-nums">
                        −{formatMoney(discountCents)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-on-surface-variant">
                      Estimated Shipping
                    </span>
                    <span className="font-label text-label-md text-success tabular-nums">
                      {estimatedShippingCents === 0
                        ? "Free"
                        : formatMoney(estimatedShippingCents)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-on-surface-variant">
                      Estimated Tax ({taxRateDisplay}%)
                    </span>
                    <span className="text-on-surface tabular-nums">
                      {formatMoney(estimatedTaxCents)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-gutter-sm mt-gutter-xs border-t border-outline-variant">
                    <span className="font-title text-title-lg text-on-surface">
                      Estimated Total
                    </span>
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {formatMoney(totalCents)}
                    </span>
                  </div>
                </div>

                <Link
                  href="/checkout"
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 bg-primary text-on-primary font-label text-label-lg rounded hover:bg-secondary transition-colors"
                >
                  <span>Proceed to Secure Checkout</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                <Link
                  href="/shop"
                  className="text-center font-label text-label-md text-primary hover:underline"
                >
                  Continue Shopping
                </Link>
              </aside>
            </div>
          )}
        </SectionContainer>
      </section>
    </>
  );
}
