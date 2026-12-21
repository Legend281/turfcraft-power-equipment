"use client";

import * as React from "react";
import {
  DEV_PRODUCTS,
  getEffectivePriceCents,
  type StorefrontProduct,
} from "@/lib/data/dev-storefront";

export interface CartEntry {
  productId: string;
  quantity: number;
}

export interface CartToastNotice {
  productName: string;
  mpn: string;
  quantityAdded: number;
}

interface StorefrontContextValue {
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
  addToCart: (productId: string, quantity?: number) => void;
  updateCartQty: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => { ok: boolean; message: string };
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

const DEFAULT_INITIAL_CART: CartEntry[] = [
  { productId: "prod-dk-5401", quantity: 1 },
  { productId: "prod-kt735", quantity: 1 },
  { productId: "prod-blades", quantity: 1 },
];

const DEFAULT_INITIAL_WISHLIST: string[] = ["prod-dk-5401", "prod-tuneup"];

const StorefrontContext = React.createContext<StorefrontContextValue | null>(
  null
);

export function StorefrontProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [cart, setCart] = React.useState<CartEntry[]>(DEFAULT_INITIAL_CART);
  const [wishlistIds, setWishlistIds] = React.useState<string[]>(
    DEFAULT_INITIAL_WISHLIST
  );
  const [couponCode, setCouponCode] = React.useState<string | null>(null);
  const [miniCartOpen, setMiniCartOpen] = React.useState(false);
  const [lastAddedNotice, setLastAddedNotice] =
    React.useState<CartToastNotice | null>(null);
  const toastTimerRef = React.useRef<number | null>(null);

  const dismissAddedNotice = React.useCallback(() => {
    setLastAddedNotice(null);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const addToCart = React.useCallback((productId: string, quantity = 1) => {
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

    const product = DEV_PRODUCTS.find((p) => p.id === productId);
    if (product) {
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
  }, []);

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
    },
    []
  );

  const removeFromCart = React.useCallback((productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const clearCart = React.useCallback(() => {
    setCart([]);
    setCouponCode(null);
  }, []);

  const toggleWishlist = React.useCallback((productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  }, []);

  const isWishlisted = React.useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const getCartItemsDetailed = React.useCallback(() => {
    return cart
      .map((entry) => {
        const product = DEV_PRODUCTS.find((p) => p.id === entry.productId);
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
  }, [cart]);

  const detailed = getCartItemsDetailed();
  const cartCount = detailed.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotalCents = detailed.reduce(
    (sum, item) => sum + item.lineTotalCents,
    0
  );

  const discountCents = React.useMemo(() => {
    if (couponCode === "SPRING10" && cartSubtotalCents >= 10000) {
      return Math.round(cartSubtotalCents * 0.1);
    }
    return 0;
  }, [couponCode, cartSubtotalCents]);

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
        return { ok: true, message: "SPRING10 applied (10% off)." };
      }
      return {
        ok: false,
        message: "Code not recognized. Try SPRING10 in development mode.",
      };
    },
    [cartSubtotalCents]
  );

  const removeCoupon = React.useCallback(() => setCouponCode(null), []);

  const value = React.useMemo(
    () => ({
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
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      applyCoupon,
      removeCoupon,
      toggleWishlist,
      isWishlisted,
      getCartItemsDetailed,
    }),
    [
      cart,
      cartCount,
      cartSubtotalCents,
      wishlistIds,
      couponCode,
      discountCents,
      miniCartOpen,
      lastAddedNotice,
      dismissAddedNotice,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      applyCoupon,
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
