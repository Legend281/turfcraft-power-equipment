"use client";

import * as React from "react";
import Link from "next/link";
import {
  CreditCard,
  Heart,
  LayoutDashboard,
  MapPin,
  Phone,
  RotateCcw,
  Tractor,
  Truck,
  Wrench,
} from "lucide-react";
import {
  DEV_EQUIPMENT_MODELS,
  DEV_PRODUCTS,
  getEffectivePriceCents,
} from "@/lib/data/dev-storefront";
import { formatMoney } from "@/lib/utils";
import { Badge, ProductImage, SectionContainer } from "@/components/ui";
import { useStorefront } from "@/components/storefront/storefront-provider";

type AccountTab = "overview" | "orders" | "garage" | "wishlist" | "addresses";

const DEMO_ORDERS = [
  {
    orderNumber: "#TC-2026-88414",
    date: "April 12, 2026",
    summary: "54-Inch Deck Rebuild Kit + Kohler Tune-Up Kit",
    fulfillment: "UPS Ground · Shipped",
    payment: "Paid",
    totalCents: 23490,
    reorderProductId: "prod-dk-5401",
  },
  {
    orderNumber: "#TC-2026-88109",
    date: "March 28, 2026",
    summary: 'Exmark Lazer Z E-Series 60" Commercial Zero-Turn',
    fulfillment: "LTL Freight · Delivered",
    payment: "Paid",
    totalCents: 1249900,
    reorderProductId: "prod-exmark-60",
  },
  {
    orderNumber: "#TC-2026-87904",
    date: "March 11, 2026",
    summary: "54-Inch High-Lift Blade 3-Pack (×2)",
    fulfillment: "Greenwich Will-Call · Picked Up",
    payment: "Paid",
    totalCents: 11600,
    reorderProductId: "prod-blades",
  },
];

export default function CustomerAccountPage() {
  const { wishlistIds, toggleWishlist, addToCart } = useStorefront();
  const [activeTab, setActiveTab] = React.useState<AccountTab>("overview");
  const [reorderedId, setReorderedId] = React.useState<string | null>(null);

  const garageModels = DEV_EQUIPMENT_MODELS.filter((m) =>
    ["cub-cadet-zt1-54", "exmark-lazer-z-e-60"].includes(m.slug)
  );
  const savedProducts = DEV_PRODUCTS.filter((p) => wishlistIds.includes(p.id));

  function handleReorder(productId: string, orderNumber: string) {
    addToCart(productId, 1);
    setReorderedId(orderNumber);
    setTimeout(() => setReorderedId(null), 1500);
  }

  return (
    <>
      {/* Account Profile Header */}
      <section className="bg-charcoal text-on-charcoal border-b border-secondary py-gutter-xl">
        <SectionContainer className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <div className="w-12 h-12 rounded bg-primary text-accent flex items-center justify-center font-headline text-title-lg shrink-0">
              GL
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="font-label text-label-sm text-accent uppercase">
                  Commercial Fleet Account · Tax-Exempt Verified
                </span>
              </div>
              <h1 className="font-headline text-headline-lg text-surface mt-0.5">
                Greenfield Landscape &amp; Turf LLC
              </h1>
              <p className="font-body text-body-sm text-on-charcoal">
                Account #TC-FLT-4092 · Primary Contact: Curt Dorsey
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Link
              href="/categories/mower-engine-parts"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-2 bg-accent text-on-accent rounded font-label text-label-md hover:bg-accent-container"
            >
              <Wrench className="w-4 h-4" aria-hidden="true" />
              <span>Shop Fleet Parts</span>
            </Link>
          </div>
        </SectionContainer>
      </section>

      {/* Account Content Layout */}
      <section className="py-gutter-xl lg:py-section-sm">
        <SectionContainer>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
            {/* Left Navigation + Dedicated Fleet Rep */}
            <aside className="lg:col-span-3 flex flex-col gap-gutter-lg">
              <nav
                aria-label="Account Navigation"
                className="bg-surface border border-outline-variant rounded p-gutter-sm flex flex-col gap-1"
              >
                {[
                  {
                    id: "overview" as const,
                    label: "Account Overview",
                    icon: LayoutDashboard,
                  },
                  {
                    id: "orders" as const,
                    label: `Orders & Tracking (${DEMO_ORDERS.length})`,
                    icon: Truck,
                  },
                  {
                    id: "garage" as const,
                    label: `My Garage (${garageModels.length} Machines)`,
                    icon: Tractor,
                  },
                  {
                    id: "wishlist" as const,
                    label: `Saved Parts (${savedProducts.length})`,
                    icon: Heart,
                  },
                  {
                    id: "addresses" as const,
                    label: "Addresses & Payment",
                    icon: MapPin,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded font-label text-label-md text-left transition-colors ${
                        active
                          ? "bg-primary text-on-primary"
                          : "text-on-surface hover:bg-surface-container-low"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Dedicated Fleet Rep Card */}
              <div className="bg-surface-container border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-sm">
                <span className="font-label text-label-sm text-primary uppercase">
                  Dedicated Fleet Rep
                </span>
                <p className="font-title text-title-md text-on-surface">
                  Dan Miller · Commercial Desk
                </p>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Direct OEM cross-referencing, bulk spindle quotes, and LTL
                  freight coordination.
                </p>
                <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-primary pt-1">
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  (419) 555-0184 ext. 204
                </span>
              </div>
            </aside>

            {/* Right Panels */}
            <div className="lg:col-span-9 flex flex-col gap-gutter-xl">
              {/* KPI Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                <div className="bg-surface border border-outline-variant rounded p-gutter-md">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    Active Orders
                  </span>
                  <span className="font-headline text-headline-md text-on-surface tabular-nums block mt-0.5">
                    {DEMO_ORDERS.length}
                  </span>
                </div>
                <div className="bg-surface border border-outline-variant rounded p-gutter-md">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    Machines in My Garage
                  </span>
                  <span className="font-headline text-headline-md text-primary tabular-nums block mt-0.5">
                    {garageModels.length}
                  </span>
                </div>
                <div className="bg-surface border border-outline-variant rounded p-gutter-md">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    Saved OEM Parts
                  </span>
                  <span className="font-headline text-headline-md text-on-surface tabular-nums block mt-0.5">
                    {savedProducts.length}
                  </span>
                </div>
              </div>

              {/* Panel: Recent Orders & Shipments */}
              {(activeTab === "overview" || activeTab === "orders") && (
                <section
                  id="orders"
                  className="bg-surface border border-outline-variant rounded overflow-hidden"
                >
                  <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Recent Orders &amp; Shipments
                    </h2>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      Sample fleet history (live DB wiring in Phase 4)
                    </span>
                  </div>
                  <div className="divide-y divide-outline-variant">
                    {DEMO_ORDERS.map((ord) => (
                      <div
                        key={ord.orderNumber}
                        className="p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
                      >
                        <div className="flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-gutter-sm">
                            <span className="font-mono text-mono-md font-semibold text-on-surface">
                              {ord.orderNumber}
                            </span>
                            <Badge variant="primary">{ord.fulfillment}</Badge>
                            <Badge variant="success">{ord.payment}</Badge>
                          </div>
                          <p className="font-title text-title-sm text-on-surface">
                            {ord.summary}
                          </p>
                          <span className="font-body text-body-sm text-on-surface-variant">
                            Ordered {ord.date}
                          </span>
                        </div>
                        <div className="flex items-center gap-gutter-md shrink-0">
                          <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                            {formatMoney(ord.totalCents)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleReorder(
                                ord.reorderProductId,
                                ord.orderNumber
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-gutter-md py-2 border border-primary text-primary rounded hover:bg-primary hover:text-on-primary font-label text-label-sm transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>
                              {reorderedId === ord.orderNumber
                                ? "Added to Cart"
                                : "Reorder"}
                            </span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Panel: My Garage — Saved Equipment */}
              {(activeTab === "overview" || activeTab === "garage") && (
                <section
                  id="garage"
                  className="bg-surface border border-outline-variant rounded overflow-hidden"
                >
                  <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      My Garage — Saved Equipment
                    </h2>
                    <Link
                      href="/shop"
                      className="font-label text-label-sm text-primary hover:underline"
                    >
                      + Browse Equipment &amp; Parts
                    </Link>
                  </div>
                  <div className="p-gutter-lg grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                    {garageModels.map((m) => (
                      <div
                        key={m.slug}
                        className="p-gutter-md bg-surface-container-low border border-outline-variant rounded flex flex-col justify-between gap-gutter-md"
                      >
                        <div>
                          <span className="font-label text-label-sm text-primary uppercase">
                            {m.brandName} · {m.equipmentType}
                          </span>
                          <h3 className="font-title text-title-md text-on-surface mt-0.5">
                            {m.modelName}
                          </h3>
                          <p className="font-body text-body-sm text-on-surface-variant mt-1">
                            Engine: {m.engineSpec} · Deck: {m.deckSpec}
                          </p>
                        </div>
                        <Link
                          href={`/shop?category=mower-engine-parts&brand=${m.brandSlug}`}
                          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2 bg-primary text-on-primary rounded hover:bg-secondary font-label text-label-md"
                        >
                          <Wrench className="w-4 h-4" aria-hidden="true" />
                          <span>Shop {m.brandName} Parts</span>
                        </Link>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Panel: Saved Parts & Wishlist */}
              {(activeTab === "overview" || activeTab === "wishlist") && (
                <section
                  id="wishlist"
                  className="bg-surface border border-outline-variant rounded overflow-hidden"
                >
                  <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Saved Parts &amp; Wishlist ({savedProducts.length})
                    </h2>
                    <Link
                      href="/shop"
                      className="font-label text-label-sm text-primary hover:underline"
                    >
                      Browse Catalog
                    </Link>
                  </div>
                  {savedProducts.length === 0 ? (
                    <div className="p-gutter-lg font-body text-body-md text-on-surface-variant">
                      No saved parts yet. Click the heart icon on any product to
                      save it here.
                    </div>
                  ) : (
                    <div className="divide-y divide-outline-variant">
                      {savedProducts.map((p) => (
                        <div
                          key={p.id}
                          className="p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
                        >
                          <div className="flex items-center gap-gutter-md">
                            <div className="w-16 h-16 rounded border border-outline-variant overflow-hidden shrink-0">
                              <ProductImage
                                src={p.imageUrl}
                                alt={p.name}
                                label={p.brandName}
                                categoryHint={p.categoryHint}
                              />
                            </div>
                            <div>
                              <span className="font-mono text-mono-sm text-on-surface-variant">
                                MPN: {p.mpn}
                              </span>
                              <h3 className="font-title text-title-sm text-on-surface">
                                <Link
                                  href={`/products/${p.slug}`}
                                  className="hover:text-primary"
                                >
                                  {p.name}
                                </Link>
                              </h3>
                              <span className="font-mono text-mono-sm text-primary tabular-nums">
                                {formatMoney(getEffectivePriceCents(p))}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-gutter-sm shrink-0">
                            <button
                              type="button"
                              onClick={() => addToCart(p.id, 1)}
                              className="px-gutter-md py-2 bg-primary text-on-primary rounded font-label text-label-sm hover:bg-secondary"
                            >
                              Add to Cart
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleWishlist(p.id)}
                              className="px-gutter-sm py-2 border border-outline-variant rounded font-label text-label-sm text-on-surface-variant hover:border-error hover:text-error"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Panel: Addresses & Payment Methods */}
              {(activeTab === "overview" || activeTab === "addresses") && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
                  <section className="bg-surface border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Default Shop Address
                      </h2>
                      <Badge variant="primary">LTL Dock</Badge>
                    </div>
                    <p className="font-title text-title-sm text-on-surface">
                      Greenfield Landscape &amp; Turf LLC
                    </p>
                    <p className="font-body text-body-md text-on-surface-variant">
                      4182 County Road 14
                      <br />
                      Norwalk, OH 44857
                      <br />
                      United States · (419) 555-0142
                    </p>
                  </section>

                  <section className="bg-surface border border-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Saved Payment Methods
                      </h2>
                      <CreditCard className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex flex-col gap-gutter-xs font-body text-body-sm text-on-surface-variant">
                      <p className="text-on-surface font-medium">
                        Commercial Fleet ACH / Net-30 Terms ($2,500 limit)
                      </p>
                      <p>
                        Payment instruments are tokenized and managed exclusively
                        by the configured payment provider.
                      </p>
                    </div>
                  </section>
                </div>
              )}
            </div>
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
