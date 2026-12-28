/**
 * Lightweight, zero-dependency Google Analytics 4 (GA4) E-Commerce event helpers.
 * Safely no-ops whenever GA4 (NEXT_PUBLIC_GA_MEASUREMENT_ID) is not configured.
 */

export interface Ga4EcommerceItem {
  item_id: string;
  item_name: string;
  item_brand?: string;
  item_category?: string;
  price: number;
  quantity?: number;
}

declare global {
  interface Window {
    gtag?: (
      command: "event" | "config" | "js",
      action: string,
      params?: Record<string, unknown>
    ) => void;
  }
}

function emitGa4Event(name: string, params: Record<string, unknown>) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") {
    return;
  }
  try {
    window.gtag("event", name, params);
  } catch {
    // Analytics must never interrupt storefront interactions
  }
}

export function trackViewItem(item: Ga4EcommerceItem) {
  emitGa4Event("view_item", {
    currency: "USD",
    value: item.price,
    items: [{ ...item, quantity: 1 }],
  });
}

export function trackAddToCart(item: Ga4EcommerceItem) {
  const qty = item.quantity ?? 1;
  emitGa4Event("add_to_cart", {
    currency: "USD",
    value: Number((item.price * qty).toFixed(2)),
    items: [{ ...item, quantity: qty }],
  });
}

export function trackBeginCheckout(params: {
  value: number;
  coupon?: string | null;
  items: Ga4EcommerceItem[];
}) {
  emitGa4Event("begin_checkout", {
    currency: "USD",
    value: Number(params.value.toFixed(2)),
    ...(params.coupon ? { coupon: params.coupon } : {}),
    items: params.items,
  });
}

export function trackPurchase(params: {
  transactionId: string;
  value: number;
  tax?: number;
  shipping?: number;
  items: Ga4EcommerceItem[];
}) {
  if (typeof window !== "undefined") {
    const dedupeKey = `tc_ga4_purchase_${params.transactionId}`;
    try {
      if (window.sessionStorage.getItem(dedupeKey)) return;
      window.sessionStorage.setItem(dedupeKey, "1");
    } catch {
      // Ignore storage restrictions
    }
  }

  emitGa4Event("purchase", {
    transaction_id: params.transactionId,
    currency: "USD",
    value: Number(params.value.toFixed(2)),
    ...(typeof params.tax === "number"
      ? { tax: Number(params.tax.toFixed(2)) }
      : {}),
    ...(typeof params.shipping === "number"
      ? { shipping: Number(params.shipping.toFixed(2)) }
      : {}),
    items: params.items,
  });
}
