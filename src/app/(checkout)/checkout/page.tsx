"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  Lock,
  Tag,
  Truck,
  Wallet,
} from "lucide-react";
import { formatMoney } from "@/lib/utils";
import { trackBeginCheckout } from "@/lib/analytics/ga4";
import { getEffectivePriceCents } from "@/lib/data/dev-storefront";
import { ProductImage, SectionContainer } from "@/components/ui";
import { useStorefront } from "@/components/storefront/storefront-provider";
import type { ComputedShippingMethod } from "@/lib/commerce/checkout-calc";
import type { CheckoutPaymentRailSummary } from "@/lib/payments/registry";

interface LiveQuoteResponse {
  quote: {
    hasFreightLtl: boolean;
    hasLocalPickupOnly: boolean;
    shippingMethods: ComputedShippingMethod[];
    selectedShippingMethod: ComputedShippingMethod;
    subtotalCents: number;
    couponCode: string | null;
    discountCents: number;
    shippingCents: number;
    taxRateBps: number;
    taxExemptApplied: boolean;
    taxCents: number;
    totalCents: number;
    currency: string;
  };
  paymentRails: CheckoutPaymentRailSummary[];
}

export default function CheckoutPage() {
  const router = useRouter();
  const {
    getCartItemsDetailed,
    cartSubtotalCents,
    couponCode,
    discountCents,
    applyCouponAsync,
    removeCoupon,
    currentUser,
  } = useStorefront();

  const items = getCartItemsDetailed();

  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [street, setStreet] = React.useState("");
  const [line2, setLine2] = React.useState("");
  const [city, setCity] = React.useState("");
  const [stateCode, setStateCode] = React.useState("");
  const [zip, setZip] = React.useState("");

  const [billingSameAsShipping, setBillingSameAsShipping] =
    React.useState(true);
  const [billFirstName, setBillFirstName] = React.useState("");
  const [billLastName, setBillLastName] = React.useState("");
  const [billStreet, setBillStreet] = React.useState("");
  const [billCity, setBillCity] = React.useState("");
  const [billState, setBillState] = React.useState("");
  const [billZip, setBillZip] = React.useState("");

  const [customerNotes, setCustomerNotes] = React.useState("");
  const [promoInput, setPromoInput] = React.useState(couponCode ?? "");
  const [promoMsg, setPromoMsg] = React.useState<string | null>(null);

  const [shippingMethodCode, setShippingMethodCode] =
    React.useState<string>("");
  const [paymentRail, setPaymentRail] =
    React.useState<string>("moonpay_commerce");

  const [liveQuote, setLiveQuote] = React.useState<LiveQuoteResponse | null>(
    null
  );
  const [quoteLoading, setQuoteLoading] = React.useState(false);
  const [quoteError, setQuoteError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  // Prefill signed-in user fields once
  const prefilledRef = React.useRef(false);
  const trackedCheckoutRef = React.useRef(false);

  React.useEffect(() => {
    if (trackedCheckoutRef.current || items.length === 0) return;
    trackedCheckoutRef.current = true;
    trackBeginCheckout({
      value: cartSubtotalCents / 100,
      coupon: couponCode,
      items: items.map((i) => ({
        item_id: i.product.sku || i.product.id,
        item_name: i.product.name,
        item_brand: i.product.brandName,
        item_category: i.product.categoryName,
        price: getEffectivePriceCents(i.product) / 100,
        quantity: i.quantity,
      })),
    });
  }, [items, cartSubtotalCents, couponCode]);
  React.useEffect(() => {
    if (!currentUser || prefilledRef.current) return;
    prefilledRef.current = true;
    setEmail((prev) => prev || currentUser.email || "");
    setPhone((prev) => prev || currentUser.phone || "");
    setCompany((prev) => prev || currentUser.companyName || "");
    if (currentUser.fullName) {
      const parts = currentUser.fullName.trim().split(/\s+/);
      setFirstName((prev) => prev || parts[0] || "");
      setLastName((prev) => prev || parts.slice(1).join(" ") || "");
    }
  }, [currentUser]);

  const itemSignature = React.useMemo(
    () =>
      items
        .map((i) => `${i.product.id}:${i.quantity}`)
        .sort()
        .join(","),
    [items]
  );

  // Fetch authoritative server quote whenever cart, shipping method, coupon, or state changes
  React.useEffect(() => {
    if (!itemSignature) {
      setLiveQuote(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setQuoteLoading(true);
      setQuoteError(null);
      try {
        const res = await fetch("/api/checkout/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: items.map((i) => ({
              productId: i.product.id,
              quantity: i.quantity,
            })),
            shippingMethodCode: shippingMethodCode || null,
            couponCode: couponCode || null,
            shippingState: stateCode || null,
          }),
        });
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setQuoteError(json.error ?? "Unable to compute shipping & tax.");
          return;
        }
        setLiveQuote(json as LiveQuoteResponse);
        if (
          !shippingMethodCode &&
          json.quote?.selectedShippingMethod?.code
        ) {
          setShippingMethodCode(json.quote.selectedShippingMethod.code);
        }
      } catch {
        if (!cancelled) setQuoteError("Could not reach checkout quote server.");
      } finally {
        if (!cancelled) setQuoteLoading(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemSignature, shippingMethodCode, couponCode, stateCode]);

  async function handleApplyPromo() {
    setPromoMsg(null);
    const res = await applyCouponAsync(promoInput);
    setPromoMsg(res.message);
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (
      !email.trim() ||
      !firstName.trim() ||
      !lastName.trim() ||
      !street.trim() ||
      !city.trim() ||
      !stateCode.trim() ||
      !zip.trim()
    ) {
      setFormError(
        "Please complete your email address and full shipping address."
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (
      !billingSameAsShipping &&
      (!billFirstName.trim() ||
        !billLastName.trim() ||
        !billStreet.trim() ||
        !billCity.trim() ||
        !billState.trim() ||
        !billZip.trim())
    ) {
      setFormError("Please complete all billing address fields.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const activeShippingCode =
      shippingMethodCode ||
      liveQuote?.quote.selectedShippingMethod.code ||
      "standard_ground";

    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerEmail: email.trim(),
          customerPhone: phone.trim() || null,
          shippingAddress: {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            company: company.trim() || null,
            line1: street.trim(),
            line2: line2.trim() || null,
            city: city.trim(),
            state: stateCode.trim().toUpperCase(),
            postalCode: zip.trim(),
            country: "US",
          },
          billingSameAsShipping,
          billingAddress: billingSameAsShipping
            ? null
            : {
                firstName: billFirstName.trim(),
                lastName: billLastName.trim(),
                line1: billStreet.trim(),
                city: billCity.trim(),
                state: billState.trim().toUpperCase(),
                postalCode: billZip.trim(),
                country: "US",
              },
          shippingMethodCode: activeShippingCode,
          paymentProvider: paymentRail,
          couponCode: couponCode || null,
          customerNotes: customerNotes.trim() || null,
          items: items.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
          })),
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setFormError(
          json.error ?? "Unable to create order. Please review your details."
        );
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      if (typeof json.checkoutUrl === "string" && json.checkoutUrl.length > 0) {
        if (json.checkoutUrl.startsWith("http")) {
          window.location.assign(json.checkoutUrl);
        } else {
          router.push(json.checkoutUrl);
        }
        return;
      }

      setFormError("Payment provider did not return a checkout redirect URL.");
    } catch {
      setFormError("Network error while initializing secure checkout.");
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <SectionContainer size="checkout">
        <div className="max-w-lg mx-auto bg-surface border border-outline-variant rounded-md p-gutter-xl text-center flex flex-col gap-gutter-md">
          <h1 className="font-headline text-headline-md text-on-surface">
            Your cart is empty
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Add equipment or OEM parts before checking out.
          </p>
          <Link
            href="/shop"
            className="px-gutter-lg py-3 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-secondary self-center"
          >
            Browse Catalog
          </Link>
        </div>
      </SectionContainer>
    );
  }

  const shippingMethods = liveQuote?.quote.shippingMethods ?? [];
  const paymentRails = liveQuote?.paymentRails ?? [];
  const selectedRail = paymentRails.find((r) => r.id === paymentRail);
  const displaySubtotal = liveQuote?.quote.subtotalCents ?? cartSubtotalCents;
  const displayDiscount = liveQuote?.quote.discountCents ?? discountCents;
  const displayShipping = liveQuote?.quote.shippingCents ?? 0;
  const displayTax = liveQuote?.quote.taxCents ?? 0;
  const displayTaxPct = liveQuote
    ? (liveQuote.quote.taxRateBps / 100).toFixed(2)
    : "7.25";
  const displayTotal =
    liveQuote?.quote.totalCents ??
    Math.max(0, displaySubtotal - displayDiscount) + displayShipping + displayTax;

  return (
    <SectionContainer size="checkout">
      <form
        onSubmit={handlePlaceOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start"
      >
        {/* Left Column: Checkout Steps */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
          {(formError || quoteError) && (
            <div
              role="alert"
              className="p-gutter-md bg-error-container text-on-error-container border border-error/30 rounded font-body text-body-sm flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError || quoteError}</span>
            </div>
          )}

          {/* Step 1: Customer Information */}
          <section className="bg-surface border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
              <h1 className="font-headline text-headline-sm text-on-surface">
                1. Customer Information
              </h1>
              {currentUser ? (
                <span className="font-label text-label-sm text-success">
                  Signed in as {currentUser.email}
                </span>
              ) : (
                <Link
                  href="/login?redirect=/checkout"
                  className="font-label text-label-sm text-primary hover:underline"
                >
                  Have an account? Sign In
                </Link>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  Email Address *
                </span>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-gutter-md py-2.5 bg-surface-container-low text-on-surface font-body text-body-md border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  Phone (for Freight / Pickup Updates)
                </span>
                <input
                  type="tel"
                  placeholder="+1 (573) 555-0199"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-gutter-md py-2.5 bg-surface-container-low text-on-surface font-mono text-mono-md border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>
            </div>
          </section>

          {/* Step 2: Shipping & Billing Address */}
          <section className="bg-surface border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-on-surface border-b border-outline-variant pb-gutter-sm">
              2. Shipping &amp; Delivery Method
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  First Name *
                </span>
                <input
                  type="text"
                  required
                  placeholder="First name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-gutter-md py-2.5 bg-surface-container-low text-on-surface font-body text-body-md border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  Last Name *
                </span>
                <input
                  type="text"
                  required
                  placeholder="Last name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-gutter-md py-2.5 bg-surface-container-low text-on-surface font-body text-body-md border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>
              <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  Company / Lawn Care Business (Optional)
                </span>
                <input
                  type="text"
                  placeholder="e.g. Buckeye Commercial Grounds LLC"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full px-gutter-md py-2.5 bg-surface-container-low text-on-surface font-body text-body-md border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>
              <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  Street Address *
                </span>
                <input
                  type="text"
                  required
                  placeholder="123 Main Street"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="w-full px-gutter-md py-2.5 bg-surface-container-low text-on-surface font-body text-body-md border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>
              <label className="sm:col-span-2 flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  Suite / Bay / Apt (Optional)
                </span>
                <input
                  type="text"
                  placeholder="Shop Bay 2"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  className="w-full px-gutter-md py-2.5 bg-surface-container-low text-on-surface font-body text-body-md border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface">
                  City *
                </span>
                <input
                  type="text"
                  required
                  placeholder="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-gutter-md py-2.5 bg-surface-container-low text-on-surface font-body text-body-md border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                />
              </label>
              <div className="grid grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    State *
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={2}
                    placeholder="MO"
                    value={stateCode}
                    onChange={(e) => setStateCode(e.target.value.toUpperCase())}
                    className="w-full px-gutter-md py-2.5 bg-surface-container-low text-on-surface font-body text-body-md border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    ZIP Code *
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="65202"
                    value={zip}
                    onChange={(e) => setZip(e.target.value)}
                    className="w-full px-gutter-md py-2.5 bg-surface-container-low text-on-surface font-mono text-mono-md border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>
              </div>
            </div>

            {/* Separate Billing Address Option */}
            <div className="pt-gutter-xs border-t border-outline-variant">
              <label className="flex items-center gap-2 cursor-pointer font-body text-body-sm text-on-surface">
                <input
                  type="checkbox"
                  checked={billingSameAsShipping}
                  onChange={(e) => setBillingSameAsShipping(e.target.checked)}
                  className="rounded border-outline text-primary focus:ring-primary"
                />
                Billing address is the same as shipping address
              </label>

              {!billingSameAsShipping && (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm bg-surface-container-low p-4 rounded border border-outline-variant">
                  <input
                    type="text"
                    required
                    placeholder="Billing First Name"
                    value={billFirstName}
                    onChange={(e) => setBillFirstName(e.target.value)}
                    className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Billing Last Name"
                    value={billLastName}
                    onChange={(e) => setBillLastName(e.target.value)}
                    className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Billing Street Address"
                    value={billStreet}
                    onChange={(e) => setBillStreet(e.target.value)}
                    className="sm:col-span-2 px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Billing City"
                    value={billCity}
                    onChange={(e) => setBillCity(e.target.value)}
                    className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      maxLength={2}
                      placeholder="State"
                      value={billState}
                      onChange={(e) => setBillState(e.target.value.toUpperCase())}
                      className="px-3 py-2 bg-surface border border-outline-variant rounded text-body-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="ZIP"
                      value={billZip}
                      onChange={(e) => setBillZip(e.target.value)}
                      className="px-3 py-2 bg-surface border border-outline-variant rounded font-mono text-mono-sm"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Live DB Shipping Methods */}
            <div className="pt-gutter-sm flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-primary" />
                  Shipping or Pickup Method
                </span>
                {quoteLoading && (
                  <span className="inline-flex items-center gap-1 text-body-sm text-on-surface-variant">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Updating rates...
                  </span>
                )}
              </div>

              {liveQuote?.quote.hasFreightLtl && (
                <div className="rounded border border-primary/25 bg-primary-container/40 px-3 py-2 font-body text-body-sm text-on-primary-container">
                  Your order includes heavy equipment or crate engines requiring
                  LTL Pallet Freight or Local Will-Call Pickup.
                </div>
              )}

              {shippingMethods.map((method) => {
                const active =
                  (shippingMethodCode ||
                    liveQuote?.quote.selectedShippingMethod.code) === method.code;
                return (
                  <label
                    key={method.id}
                    className={`flex items-center justify-between gap-gutter-md p-gutter-md border rounded cursor-pointer transition-colors ${
                      active
                        ? "border-primary bg-surface-container-low"
                        : "border-outline-variant hover:border-outline"
                    }`}
                  >
                    <div className="flex items-center gap-gutter-sm">
                      <input
                        type="radio"
                        name="shipping-method"
                        checked={active}
                        onChange={() => setShippingMethodCode(method.code)}
                        className="border-outline text-primary focus:ring-primary"
                      />
                      <div>
                        <span className="font-title text-title-sm text-on-surface block">
                          {method.name}
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant">
                          {method.description}
                        </span>
                      </div>
                    </div>
                    <span
                      className={
                        method.rateCents === 0
                          ? "font-label text-label-md text-success tabular-nums shrink-0"
                          : "font-mono text-mono-md text-on-surface tabular-nums shrink-0"
                      }
                    >
                      {method.rateCents === 0
                        ? "Free"
                        : formatMoney(method.rateCents)}
                    </span>
                  </label>
                );
              })}

              <label className="flex flex-col gap-gutter-xs pt-2">
                <span className="font-label text-label-sm text-on-surface-variant">
                  Delivery / Liftgate / Mower Model Notes (Optional)
                </span>
                <textarea
                  rows={2}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="e.g. Residential liftgate needed, call 30 mins prior, or verify fitment for ZT1-54..."
                  className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm"
                />
              </label>
            </div>
          </section>

          {/* Step 3: Modular Server-Verified Payment Selection */}
          <section className="bg-surface border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
              <h2 className="font-headline text-headline-sm text-on-surface">
                3. Payment Method
              </h2>
              <span className="font-body text-body-sm text-on-surface-variant">
                Server-initiated session · Webhook verified
              </span>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {paymentRails.map((rail) => {
                const checked = paymentRail === rail.id;
                return (
                  <div
                    key={rail.id}
                    className={`border rounded overflow-hidden ${
                      !rail.eligible
                        ? "border-outline-variant opacity-65"
                        : checked
                          ? "border-primary"
                          : "border-outline-variant"
                    }`}
                  >
                    <label
                      className={`flex items-center justify-between gap-gutter-md p-gutter-md ${
                        rail.eligible ? "cursor-pointer" : "cursor-not-allowed"
                      } ${checked ? "bg-surface-container-low" : "bg-surface"}`}
                    >
                      <div className="flex items-center gap-gutter-sm">
                        <input
                          type="radio"
                          name="payment-method"
                          disabled={!rail.eligible}
                          checked={checked}
                          onChange={() => setPaymentRail(rail.id)}
                          className="border-outline text-primary focus:ring-primary"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-title text-title-sm text-on-surface">
                            {rail.label}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-sm font-label text-[11px] ${
                              rail.isSandbox
                                ? "bg-amber-100 text-warning"
                                : "bg-primary-container text-on-primary-container"
                            }`}
                          >
                            {rail.badge}
                          </span>
                        </div>
                      </div>
                      <Wallet className="w-4 h-4 text-primary shrink-0" />
                    </label>

                    {!rail.eligible && rail.reason && (
                      <div className="px-gutter-md py-2.5 border-t border-outline-variant bg-error-container/50 font-body text-body-sm text-on-error-container">
                        {rail.reason}
                      </div>
                    )}

                    {checked && rail.eligible && (
                      <div className="p-gutter-md border-t border-outline-variant bg-surface flex items-start gap-2.5 font-body text-body-sm text-on-surface-variant">
                        <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <span>{rail.description}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Sticky Order Review */}
        <aside className="lg:col-span-5 bg-surface border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md lg:sticky lg:top-8">
          <h2 className="font-headline text-headline-sm text-on-surface border-b border-outline-variant pb-gutter-sm">
            Order Review ({items.reduce((s, i) => s + i.quantity, 0)} items)
          </h2>

          <ul className="divide-y divide-outline-variant">
            {items.map(({ product, quantity, lineTotalCents }) => (
              <li
                key={product.id}
                className="py-gutter-sm flex items-center justify-between gap-gutter-md"
              >
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <div className="w-12 h-12 rounded border border-outline-variant overflow-hidden shrink-0">
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      label={product.brandName}
                      categoryHint={product.categoryHint}
                    />
                  </div>
                  <div className="min-w-0">
                    <span className="font-title text-title-sm text-on-surface block truncate">
                      {product.name}
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface-variant">
                      Qty: {quantity} · SKU: {product.sku}
                    </span>
                  </div>
                </div>
                <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">
                  {formatMoney(lineTotalCents)}
                </span>
              </li>
            ))}
          </ul>

          {/* Coupon Code Box */}
          <div className="border-t border-outline-variant pt-gutter-sm flex flex-col gap-2">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="Promo code (e.g. SPRING10)"
                  className="w-full pl-8 pr-3 py-2 bg-surface-container-low border border-outline-variant rounded font-mono text-mono-sm"
                />
              </div>
              {couponCode ? (
                <button
                  type="button"
                  onClick={() => {
                    removeCoupon();
                    setPromoInput("");
                    setPromoMsg(null);
                  }}
                  className="px-3 py-2 border border-outline-variant rounded font-label text-label-sm hover:bg-surface-container"
                >
                  Remove
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="px-3.5 py-2 bg-charcoal text-on-charcoal rounded font-label text-label-sm hover:bg-primary"
                >
                  Apply
                </button>
              )}
            </div>
            {promoMsg && (
              <p className="font-body text-[12px] text-primary">{promoMsg}</p>
            )}
          </div>

          {/* Authoritative Totals */}
          <div className="border-t border-outline-variant pt-gutter-md flex flex-col gap-gutter-xs font-body text-body-md">
            <div className="flex items-center justify-between">
              <span className="text-on-surface-variant">Subtotal</span>
              <span className="text-on-surface tabular-nums">
                {formatMoney(displaySubtotal)}
              </span>
            </div>
            {displayDiscount > 0 && (
              <div className="flex items-center justify-between text-success">
                <span>Promo ({couponCode})</span>
                <span className="tabular-nums">
                  −{formatMoney(displayDiscount)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-on-surface-variant">
                {liveQuote?.quote.selectedShippingMethod.name ?? "Shipping"}
              </span>
              <span
                className={
                  displayShipping === 0
                    ? "text-success font-label text-label-md tabular-nums"
                    : "text-on-surface tabular-nums"
                }
              >
                {displayShipping === 0 ? "$0.00" : formatMoney(displayShipping)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-on-surface-variant">
                {liveQuote?.quote.taxExemptApplied
                  ? "Commercial Fleet Tax Exempt"
                  : `Estimated Tax (${displayTaxPct}%)`}
              </span>
              <span className="text-on-surface tabular-nums">
                {formatMoney(displayTax)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-gutter-sm mt-gutter-xs border-t border-outline-variant">
              <span className="font-title text-title-lg text-on-surface">
                Order Total
              </span>
              <span className="font-headline text-headline-md text-on-surface tabular-nums">
                {formatMoney(displayTotal)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={
              submitting ||
              quoteLoading ||
              Boolean(selectedRail && !selectedRail.eligible)
            }
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 bg-primary text-on-primary font-label text-label-lg rounded hover:bg-secondary active:scale-[0.97] transition-[transform,background-color] disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Lock className="w-4 h-4" aria-hidden="true" />
            )}
            <span>
              {submitting
                ? "Creating Secure Payment Session..."
                : `Continue to Secure Payment · ${formatMoney(displayTotal)}`}
            </span>
          </button>

          <div className="flex items-start gap-2 font-body text-[12px] text-on-surface-variant">
            <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span>
              Orders are only marked Paid and inventory deducted after verified
              server-side payment webhook confirmation.
            </span>
          </div>
        </aside>
      </form>
    </SectionContainer>
  );
}
