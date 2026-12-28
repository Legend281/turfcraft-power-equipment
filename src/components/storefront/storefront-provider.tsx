"use client";

import * as React from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import {
  DEV_PRODUCTS,
  STORE_SETTINGS,
  getEffectivePriceCents,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";
import { trackAddToCart } from "@/lib/analytics/ga4";

export interface ClientStoreSettings {
  storeName: string;
  legalName: string;
  logoUrl: string;
  address: string;
  phone: string;
  email: string;
  hours: string;
  freeGroundThresholdCents: number;
  taxRateBps: number;
}

export interface CartEntry {
  productId: string;
  quantity: number;
}

export interface CartToastNotice {
  productName: string;
  mpn: string;
  quantityAdded: number;
}

export interface StorefrontAuthUser {
  id: string;
  email: string;
  fullName: string | null;
  companyName: string | null;
  phone: string | null;
  isAdmin?: boolean;
}

interface StorefrontContextValue {
  storeSettings: ClientStoreSettings;
  cart: CartEntry[];
  cartCount: number;
  cartSubtotalCents: number;
  wishlistIds: string[];
  couponCode: string | null;
  discountCents: number;
  miniCartOpen: boolean;
  setMiniCartOpen: (open: boolean) => void;
  lastAddedNotice: CartToastNotice | null;
  dismissAddedNotice: () => void;
  currentUser: StorefrontAuthUser | null;
  supabaseConfigured: boolean;
  signOut: () => Promise<void>;
  registerCatalogProducts: (products: StorefrontProduct[]) => void;
  addToCart: (productId: string, quantity?: number) => void;
  updateCartQty: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  applyCouponAsync: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  getCartItemsDetailed: () => Array<{
    product: StorefrontProduct;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
  }>;
}

const CART_STORAGE_KEY = "tc_cart_v1";
const WISHLIST_STORAGE_KEY = "tc_wishlist_v1";

const StorefrontContext = React.createContext<StorefrontContextValue | null>(
  null
);

export function StorefrontProvider({
  children,
  initialProducts = DEV_PRODUCTS,
  initialStoreSettings,
}: {
  children: React.ReactNode;
  initialProducts?: StorefrontProduct[];
  initialStoreSettings?: ClientStoreSettings;
}) {
  const storeSettings = React.useMemo<ClientStoreSettings>(
    () =>
      initialStoreSettings ?? {
        storeName: STORE_SETTINGS.storeName,
        legalName: STORE_SETTINGS.legalName,
        logoUrl: STORE_SETTINGS.logoUrl,
        address: STORE_SETTINGS.address,
        phone: STORE_SETTINGS.phone,
        email: STORE_SETTINGS.email,
        hours: STORE_SETTINGS.hours,
        freeGroundThresholdCents: STORE_SETTINGS.freeGroundThresholdCents,
        taxRateBps: STORE_SETTINGS.taxRateBps,
      },
    [initialStoreSettings]
  );

  const [productLookup, setProductLookup] = React.useState<
    Map<string, StorefrontProduct>
  >(() => new Map(initialProducts.map((p) => [p.id, p])));

  React.useEffect(() => {
    if (initialProducts.length === 0) return;
    setProductLookup(new Map(initialProducts.map((p) => [p.id, p])));
  }, [initialProducts]);

  const [cart, setCart] = React.useState<CartEntry[]>([]);
  const [wishlistIds, setWishlistIds] = React.useState<string[]>([]);
  const [hydrated, setHydrated] = React.useState(false);

  const [couponCode, setCouponCode] = React.useState<string | null>(null);
  const [serverDiscountCents, setServerDiscountCents] = React.useState<
    number | null
  >(null);
  const [miniCartOpen, setMiniCartOpen] = React.useState(false);
  const [lastAddedNotice, setLastAddedNotice] =
    React.useState<CartToastNotice | null>(null);
  const [currentUser, setCurrentUser] =
    React.useState<StorefrontAuthUser | null>(null);
  const [supabaseConfigured, setSupabaseConfigured] = React.useState(false);

  const toastTimerRef = React.useRef<number | null>(null);

  const registerCatalogProducts = React.useCallback(
    (products: StorefrontProduct[]) => {
      if (products.length === 0) return;
      setProductLookup((prev) => {
        const next = new Map(prev);
        for (const p of products) {
          next.set(p.id, p);
        }
        return next;
      });
    },
    []
  );

  // Hydrate cart, wishlist, and live auth state on mount
  React.useEffect(() => {
    let active = true;

    async function hydrateLiveSession() {
      try {
        const [authRes, cartRes, wishRes] = await Promise.all([
          fetch("/api/auth/me", { cache: "no-store" }).then((r) =>
            r.ok ? r.json() : null
          ),
          fetch("/api/cart", { cache: "no-store" }).then((r) =>
            r.ok ? r.json() : null
          ),
          fetch("/api/wishlist", { cache: "no-store" }).then((r) =>
            r.ok ? r.json() : null
          ),
        ]);

        if (!active) return;

        if (authRes) {
          setSupabaseConfigured(Boolean(authRes.configured));
          setCurrentUser(authRes.user ?? null);
        }

        if (
          cartRes?.configured &&
          Array.isArray(cartRes.items) &&
          cartRes.items.length > 0
        ) {
          setCart(cartRes.items);
        }

        if (
          wishRes?.configured &&
          wishRes.authenticated &&
          Array.isArray(wishRes.productIds)
        ) {
          setWishlistIds(wishRes.productIds);
        }
      } catch {
        // Offline or preview mode
      }
    }

    try {
      const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart) as CartEntry[];
        if (Array.isArray(parsed)) setCart(parsed);
      }
      const savedWish = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (savedWish) {
        const parsed = JSON.parse(savedWish) as string[];
        if (Array.isArray(parsed)) setWishlistIds(parsed);
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setHydrated(true);
    }

    void hydrateLiveSession();

    // Keep header auth state, wishlist, and cart synced immediately on sign-in/sign-out
    let unsubscribeAuth: (() => void) | null = null;
    if (getSupabasePublicEnv().isConfigured) {
      try {
        const supabase = createBrowserSupabaseClient();
        const { data } = supabase.auth.onAuthStateChange((event) => {
          if (
            event === "SIGNED_IN" ||
            event === "SIGNED_OUT" ||
            event === "USER_UPDATED"
          ) {
            void hydrateLiveSession();
          }
        });
        unsubscribeAuth = () => data.subscription.unsubscribe();
      } catch {
        // Ignore if browser client unavailable
      }
    }

    return () => {
      active = false;
      unsubscribeAuth?.();
    };
  }, []);

  // Persist localStorage mirror whenever cart/wishlist changes
  React.useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore quota errors
    }
  }, [cart, hydrated]);

  React.useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        WISHLIST_STORAGE_KEY,
        JSON.stringify(wishlistIds)
      );
    } catch {
      // Ignore quota errors
    }
  }, [wishlistIds, hydrated]);

  const dismissAddedNotice = React.useCallback(() => {
    setLastAddedNotice(null);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const syncCartApi = React.useCallback((payload: Record<string, unknown>) => {
    void fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => {});
  }, []);

  const addToCart = React.useCallback(
    (productId: string, quantity = 1) => {
      setCart((prev) => {
        const existing = prev.find((item) => item.productId === productId);
        if (existing) {
          return prev.map((item) =>
            item.productId === productId
              ? { ...item, quantity: item.quantity + quantity }
              : item
          );
        }
        return [...prev, { productId, quantity }];
      });

      syncCartApi({ action: "add", productId, quantity });

      const product =
        productLookup.get(productId) ??
        DEV_PRODUCTS.find((p) => p.id === productId);
      if (product) {
        trackAddToCart({
          item_id: product.sku || product.id,
          item_name: product.name,
          item_brand: product.brandName,
          item_category: product.categoryName,
          price: getEffectivePriceCents(product) / 100,
          quantity,
        });
        setLastAddedNotice({
          productName: product.name,
          mpn: product.mpn,
          quantityAdded: quantity,
        });
        if (toastTimerRef.current) {
          window.clearTimeout(toastTimerRef.current);
        }
        toastTimerRef.current = window.setTimeout(() => {
          setLastAddedNotice(null);
        }, 4200);
      }
    },
    [productLookup, syncCartApi]
  );

  const updateCartQty = React.useCallback(
    (productId: string, quantity: number) => {
      setCart((prev) => {
        if (quantity <= 0) {
          return prev.filter((item) => item.productId !== productId);
        }
        return prev.map((item) =>
          item.productId === productId ? { ...item, quantity } : item
        );
      });
      syncCartApi({ action: "update", productId, quantity });
    },
    [syncCartApi]
  );

  const removeFromCart = React.useCallback(
    (productId: string) => {
      setCart((prev) => prev.filter((item) => item.productId !== productId));
      syncCartApi({ action: "remove", productId });
    },
    [syncCartApi]
  );

  const clearCart = React.useCallback(() => {
    setCart([]);
    setCouponCode(null);
    setServerDiscountCents(null);
    syncCartApi({ action: "clear" });
  }, [syncCartApi]);

  const toggleWishlist = React.useCallback((productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
    void fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId }),
    }).catch(() => {});
  }, []);

  const isWishlisted = React.useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const getCartItemsDetailed = React.useCallback(() => {
    return cart
      .map((entry) => {
        const product =
          productLookup.get(entry.productId) ??
          DEV_PRODUCTS.find((p) => p.id === entry.productId);
        if (!product) return null;
        const unitPriceCents = getEffectivePriceCents(product);
        return {
          product,
          quantity: entry.quantity,
          unitPriceCents,
          lineTotalCents: unitPriceCents * entry.quantity,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [cart, productLookup]);

  const detailed = getCartItemsDetailed();
  const cartCount = detailed.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotalCents = detailed.reduce(
    (sum, item) => sum + item.lineTotalCents,
    0
  );

  const discountCents = React.useMemo(() => {
    if (!couponCode) return 0;
    if (serverDiscountCents != null) {
      return Math.min(cartSubtotalCents, serverDiscountCents);
    }
    if (couponCode === "SPRING10" && cartSubtotalCents >= 10000) {
      return Math.round(cartSubtotalCents * 0.1);
    }
    return 0;
  }, [couponCode, serverDiscountCents, cartSubtotalCents]);

  const applyCoupon = React.useCallback(
    (rawCode: string): { ok: boolean; message: string } => {
      const normalized = rawCode.trim().toUpperCase();
      if (!normalized) {
        return { ok: false, message: "Enter a promo code." };
      }
      if (normalized === "SPRING10") {
        if (cartSubtotalCents < 10000) {
          return {
            ok: false,
            message: "SPRING10 requires a minimum subtotal of $100.00.",
          };
        }
        setCouponCode("SPRING10");
        setServerDiscountCents(Math.round(cartSubtotalCents * 0.1));
        return { ok: true, message: "SPRING10 applied (10% off)." };
      }
      return {
        ok: false,
        message: "Code not recognized. Try SPRING10 in preview mode.",
      };
    },
    [cartSubtotalCents]
  );

  const applyCouponAsync = React.useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
      const normalized = rawCode.trim().toUpperCase();
      if (!normalized) {
        return { ok: false, message: "Enter a promo code." };
      }
      try {
        const res = await fetch("/api/cart/coupon", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: normalized,
            subtotalCents: cartSubtotalCents,
          }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          code?: string;
          discountCents?: number;
          message: string;
        };
        if (data.ok && data.code) {
          setCouponCode(data.code);
          setServerDiscountCents(data.discountCents ?? 0);
        }
        return { ok: data.ok, message: data.message };
      } catch {
        return applyCoupon(rawCode);
      }
    },
    [cartSubtotalCents, applyCoupon]
  );

  const removeCoupon = React.useCallback(() => {
    setCouponCode(null);
    setServerDiscountCents(null);
  }, []);

  const signOut = React.useCallback(async () => {
    await fetch("/api/auth/signout", { method: "POST" }).catch(() => {});
    setCurrentUser(null);
    window.location.href = "/";
  }, []);

  const value = React.useMemo(
    () => ({
      storeSettings,
      cart,
      cartCount,
      cartSubtotalCents,
      wishlistIds,
      couponCode,
      discountCents,
      miniCartOpen,
      setMiniCartOpen,
      lastAddedNotice,
      dismissAddedNotice,
      currentUser,
      supabaseConfigured,
      signOut,
      registerCatalogProducts,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      applyCoupon,
      applyCouponAsync,
      removeCoupon,
      toggleWishlist,
      isWishlisted,
      getCartItemsDetailed,
    }),
    [
      storeSettings,
      cart,
      cartCount,
      cartSubtotalCents,
      wishlistIds,
      couponCode,
      discountCents,
      miniCartOpen,
      lastAddedNotice,
      dismissAddedNotice,
      currentUser,
      supabaseConfigured,
      signOut,
      registerCatalogProducts,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      applyCoupon,
      applyCouponAsync,
      removeCoupon,
      toggleWishlist,
      isWishlisted,
      getCartItemsDetailed,
    ]
  );

  return (
    <StorefrontContext.Provider value={value}>
      {children}
    </StorefrontContext.Provider>
  );
}

export function useStorefront() {
  const ctx = React.useContext(StorefrontContext);
  if (!ctx) {
    throw new Error("useStorefront must be used inside StorefrontProvider");
  }
  return ctx;
}
