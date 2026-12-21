"use client";

import * as React from "react";
import { Check, ShoppingCart } from "lucide-react";
import { useStorefront } from "./storefront-provider";

export function AddKitButton({ productId }: { productId: string }) {
  const { addToCart } = useStorefront();
  const [added, setAdded] = React.useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        addToCart(productId, 1);
        setAdded(true);
        setTimeout(() => setAdded(false), 1200);
      }}
      className="inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 bg-primary text-on-primary font-label text-label-md rounded hover:bg-secondary transition-colors duration-state-change ease-state-change"
    >
      {added ? (
        <>
          <Check className="w-4 h-4" aria-hidden="true" />
          <span>Added to Cart</span>
        </>
      ) : (
        <>
          <ShoppingCart className="w-4 h-4" aria-hidden="true" />
          <span>Add Kit to Cart</span>
        </>
      )}
    </button>
  );
}
