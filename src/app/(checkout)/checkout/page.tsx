"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Info,
  Lock,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import { STORE_SETTINGS } from "@/lib/data/dev-storefront";
import { formatMoney } from "@/lib/utils";
import { ProductImage, SectionContainer } from "@/components/ui";
import { useStorefront } from "@/components/storefront/storefront-provider";

type ShippingOptionId = "ground" | "express" | "pickup";
type PaymentRailId = "hosted_card" | "ach" | "moonpay";

const SHIPPING_OPTIONS: Record<
  ShippingOptionId,
  { label: string; desc: string; costCents: number }
> = {
  ground: {
    label: "Standard Ground & LTL Crate Shipping",
    desc: "Estimated 2–4 business days from Greenwich, OH",
    costCents: 0,
  },
  express: {
    label: "Express 2-Day Air (Parts & Small Parcels)",
    desc: "Guaranteed 2-business-day delivery",
    costCents: 2495,
  },
  pickup: {
    label: "Local Counter Pickup — Greenwich, OH",
    desc: "66 N Kniffin St · Ready in 2 hours during open hours",
    costCents: 0,
  },
};

export default function CheckoutPage() {
  const { getCartItemsDetailed, cartSubtotalCents, discountCents } =
    useStorefront();

  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [street, setStreet] = React.useState("");
  const [city, setCity] = React.useState("");
  const [stateCode, setStateCode] = React.useState("");
  const [zip, setZip] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  const [shippingId, setShippingId] =
    React.useState<ShippingOptionId>("ground");
  const [paymentRail, setPaymentRail] =
    React.useState<PaymentRailId>("moonpay");
  const [previewPendingOrder, setPreviewPendingOrder] = React.useState(false);

  const items = getCartItemsDetailed();
  const selectedShipping = SHIPPING_OPTIONS[shippingId];
  const taxableCents = Math.max(0, cartSubtotalCents - discountCents);
  const taxCents = Math.round((taxableCents * STORE_SETTINGS.taxRateBps) / 10000);
  const totalCents = taxableCents + selectedShipping.costCents + taxCents;

  function handleContinueToPayment() {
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
        "Please complete your email address and full shipping address before continuing to payment."
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setFormError(null);
    setPreviewPendingOrder(true);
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

  return (
    <SectionContainer size="checkout">
      {previewPendingOrder ? (
        /* Honest Development-Mode Pending Payment Handoff (Never falsely marks Paid without server webhook) */
        <div className="max-w-2xl mx-auto bg-surface border border-outline-variant rounded-md p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex items-center gap-gutter-md pb-gutter-md border-b border-outline-variant">
            <div className="w-12 h-12 bg-amber-100 text-warning rounded-full flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <span className="font-label text-label-sm text-warning uppercase">
                Phase 3 UI Preview · Awaiting Payment Verification
              </span>
              <h1 className="font-headline text-headline-md text-on-surface">
                Order Draft Created (Unpaid — Sandbox Preview)
              </h1>
            </div>
          </div>

          <p className="font-body text-body-md text-on-surface-variant">
            In Phase 6, submitting this form initiates a signed server-side
            payment session with your configured provider ({paymentRail}) and
            only marks the order <strong>Paid</strong> after cryptographic
            webhook confirmation—never on client button click.
          </p>

          <div className="bg-surface-container-low border border-outline-variant rounded p-gutter-md grid grid-cols-1 sm:grid-cols-2 gap-gutter-md font-body text-body-sm">
            <div>
              <span className="font-label text-label-sm text-on-surface-variant uppercase block">
                Shipping To
              </span>
              <span className="text-on-surface block mt-1">
                {firstName} {lastName} · {street}, {city}, {stateCode} {zip}
              </span>
            </div>
            <div>
              <span className="font-label text-label-sm text-on-surface-variant uppercase block">
                Pending Payment Total
              </span>
              <span className="font-mono text-mono-sm text-on-surface block mt-1 tabular-nums">
                {formatMoney(totalCents)} · Rail: {paymentRail.toUpperCase()}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-md">
            <Link
              href="/"
              className="px-gutter-lg py-3 bg-primary text-on-primary font-label text-label-lg rounded hover:bg-secondary"
            >
              Return to Storefront
            </Link>
            <button
              type="button"
              onClick={() => setPreviewPendingOrder(false)}
              className="px-gutter-lg py-3 bg-surface text-primary border border-primary font-label text-label-lg rounded hover:bg-surface-container"
            >
              Back to Checkout Form
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* Left Column: Checkout Steps */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            {formError && (
              <div
                role="alert"
                className="p-gutter-md bg-error-container text-on-error-container border border-error/30 rounded font-body text-body-sm"
              >
                {formError}
              </div>
            )}

            {/* Step 1: Customer Information */}
            <section className="bg-surface border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
                <h1 className="font-headline text-headline-sm text-on-surface">
                  1. Customer Information
                </h1>
                <Link
                  href="/account"
                  className="font-label text-label-sm text-primary hover:underline"
                >
                  Have an account? View Account
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    Email Address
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
                    placeholder="(419) 555-0199"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-gutter-md py-2.5 bg-surface-container-low text-on-surface font-mono text-mono-md border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>
              </div>
            </section>

            {/* Step 2: Shipping Address & Delivery Method */}
            <section className="bg-surface border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-on-surface border-b border-outline-variant pb-gutter-sm">
                2. Shipping Address &amp; Method
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    First Name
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
                    Last Name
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
                    Street Address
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
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface">
                    City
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
                      State
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={2}
                      placeholder="OH"
                      value={stateCode}
                      onChange={(e) => setStateCode(e.target.value.toUpperCase())}
                      className="w-full px-gutter-md py-2.5 bg-surface-container-low text-on-surface font-body text-body-md border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-on-surface">
                      ZIP Code
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="44837"
                      value={zip}
                      onChange={(e) => setZip(e.target.value)}
                      className="w-full px-gutter-md py-2.5 bg-surface-container-low text-on-surface font-mono text-mono-md border border-outline-variant rounded focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>
                </div>
              </div>

              <div className="pt-gutter-sm flex flex-col gap-gutter-sm">
                <span className="font-label text-label-md text-on-surface">
                  Select Shipping or Pickup Method
                </span>
                {(
                  Object.entries(SHIPPING_OPTIONS) as Array<
                    [ShippingOptionId, (typeof SHIPPING_OPTIONS)["ground"]]
                  >
                ).map(([id, opt]) => (
                  <label
                    key={id}
                    className={`flex items-center justify-between gap-gutter-md p-gutter-md border rounded cursor-pointer transition-colors ${
                      shippingId === id
                        ? "border-primary bg-surface-container-low"
                        : "border-outline-variant hover:border-outline"
                    }`}
                  >
                    <div className="flex items-center gap-gutter-sm">
                      <input
                        type="radio"
                        name="shipping-method"
                        checked={shippingId === id}
                        onChange={() => setShippingId(id)}
                        className="border-outline text-primary focus:ring-primary"
                      />
                      <div>
                        <span className="font-title text-title-sm text-on-surface block">
                          {opt.label}
                        </span>
                        <span className="font-body text-body-sm text-on-surface-variant">
                          {opt.desc}
                        </span>
                      </div>
                    </div>
                    <span
                      className={
                        opt.costCents === 0
                          ? "font-label text-label-md text-success tabular-nums"
                          : "font-mono text-mono-md text-on-surface tabular-nums"
                      }
                    >
                      {opt.costCents === 0
                        ? "Free"
                        : formatMoney(opt.costCents)}
                    </span>
                  </label>
                ))}
              </div>
            </section>

            {/* Step 3: PCI-Safe Modular Payment Selection */}
            <section className="bg-surface border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
                <h2 className="font-headline text-headline-sm text-on-surface">
                  3. Payment Selection
                </h2>
                <span className="font-body text-body-sm text-on-surface-variant">
                  PCI-safe provider handoff · Server webhook verified
                </span>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                {/* MoonPay Commerce */}
                <div className="border border-outline-variant rounded overflow-hidden">
                  <label className="flex items-center justify-between gap-gutter-md p-gutter-md bg-surface-container-low cursor-pointer">
                    <div className="flex items-center gap-gutter-sm">
                      <input
                        type="radio"
                        name="payment-method"
                        checked={paymentRail === "moonpay"}
                        onChange={() => setPaymentRail("moonpay")}
                        className="border-outline text-primary focus:ring-primary"
                      />
                      <div className="flex flex-wrap items-center gap-gutter-sm">
                        <span className="font-title text-title-sm text-on-surface">
                          Pay via MoonPay Commerce
                        </span>
                        <span className="px-2 py-0.5 bg-surface-container text-on-primary-container rounded-sm font-label text-label-sm">
                          Region &amp; Eligibility Dependent
                        </span>
                      </div>
                    </div>
                    <Wallet className="w-4 h-4 text-primary shrink-0" />
                  </label>
                  {paymentRail === "moonpay" && (
                    <div className="p-gutter-md border-t border-outline-variant bg-surface flex flex-col gap-gutter-sm">
                      <div className="flex items-start gap-gutter-sm">
                        <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <div className="font-body text-body-sm text-on-surface">
                          <p className="font-title text-title-sm">
                            Region &amp; Merchant Eligibility Notice
                          </p>
                          <p className="text-on-surface-variant mt-1">
                            Available payment methods through MoonPay Commerce
                            depend on merchant configuration, customer
                            verification, and billing state ({stateCode || "US"}).
                            You will be redirected to MoonPay&apos;s hosted
                            checkout to complete payment securely.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Hosted Card Payment (Modular Provider Slot) */}
                <div className="border border-outline-variant rounded overflow-hidden">
                  <label className="flex items-center justify-between gap-gutter-md p-gutter-md bg-surface cursor-pointer hover:bg-surface-container-low">
                    <div className="flex items-center gap-gutter-sm">
                      <input
                        type="radio"
                        name="payment-method"
                        checked={paymentRail === "hosted_card"}
                        onChange={() => setPaymentRail("hosted_card")}
                        className="border-outline text-primary focus:ring-primary"
                      />
                      <span className="font-title text-title-sm text-on-surface">
                        Credit or Debit Card (Hosted Checkout)
                      </span>
                    </div>
                    <span className="font-mono text-mono-sm text-on-surface-variant">
                      Visa · MC · Amex
                    </span>
                  </label>
                  {paymentRail === "hosted_card" && (
                    <div className="p-gutter-md border-t border-outline-variant bg-surface-container-low font-body text-body-sm text-on-surface-variant flex items-center gap-gutter-sm">
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                      <span>
                        Card details are collected strictly on the configured
                        payment provider&apos;s PCI-certified hosted session—never
                        stored on TurfCraft Power Equipment servers.
                      </span>
                    </div>
                  )}
                </div>

                {/* Commercial ACH */}
                <div className="border border-outline-variant rounded overflow-hidden">
                  <label className="flex items-center justify-between gap-gutter-md p-gutter-md bg-surface cursor-pointer hover:bg-surface-container-low">
                    <div className="flex items-center gap-gutter-sm">
                      <input
                        type="radio"
                        name="payment-method"
                        checked={paymentRail === "ach"}
                        onChange={() => setPaymentRail("ach")}
                        className="border-outline text-primary focus:ring-primary"
                      />
                      <span className="font-title text-title-sm text-on-surface">
                        ACH Bank Transfer (Commercial Fleet)
                      </span>
                    </div>
                    <span className="font-label text-label-sm text-on-surface-variant">
                      No Card Surcharge
                    </span>
                  </label>
                  {paymentRail === "ach" && (
                    <div className="p-gutter-md border-t border-outline-variant bg-surface-container-low font-body text-body-sm text-on-surface-variant">
                      Connect your business checking account via the payment
                      provider handoff. Equipment dispatches once ACH settlement
                      clears (1–2 business days).
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Sticky Order Review */}
          <aside className="lg:col-span-5 bg-surface border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md lg:sticky lg:top-8">
            <h2 className="font-headline text-headline-sm text-on-surface border-b border-outline-variant pb-gutter-sm">
              Order Review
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
                        Qty: {quantity} · MPN: {product.mpn}
                      </span>
                    </div>
                  </div>
                  <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">
                    {formatMoney(lineTotalCents)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="border-t border-outline-variant pt-gutter-md flex flex-col gap-gutter-xs font-body text-body-md">
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">Subtotal</span>
                <span className="text-on-surface tabular-nums">
                  {formatMoney(cartSubtotalCents)}
                </span>
              </div>
              {discountCents > 0 && (
                <div className="flex items-center justify-between text-success">
                  <span>Promo Discount</span>
                  <span className="tabular-nums">
                    −{formatMoney(discountCents)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">
                  {selectedShipping.label}
                </span>
                <span className="text-success font-label text-label-md tabular-nums">
                  {selectedShipping.costCents === 0
                    ? "$0.00"
                    : formatMoney(selectedShipping.costCents)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant">
                  Estimated Tax (7.25%)
                </span>
                <span className="text-on-surface tabular-nums">
                  {formatMoney(taxCents)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-gutter-sm mt-gutter-xs border-t border-outline-variant">
                <span className="font-title text-title-lg text-on-surface">
                  Order Total
                </span>
                <span className="font-headline text-headline-md text-on-surface tabular-nums">
                  {formatMoney(totalCents)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleContinueToPayment}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 bg-primary text-on-primary font-label text-label-lg rounded hover:bg-secondary active:scale-[0.97] transition-[transform,background-color]"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>
                {paymentRail === "moonpay"
                  ? `Continue with MoonPay · ${formatMoney(totalCents)}`
                  : `Continue to Payment · ${formatMoney(totalCents)}`}
              </span>
            </button>

            <p className="font-body text-body-sm text-on-surface-variant text-center">
              Development UI preview — live server payment sessions &amp; signed
              webhooks activate in Phase 6.
            </p>
          </aside>
        </div>
      )}
    </SectionContainer>
  );
}
