"use client";

import * as React from "react";
import { Cog, Tractor, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ProductImageProps {
  src?: string | null;
  alt: string;
  label?: string;
  mpn?: string | null;
  categoryHint?: "mower" | "engine" | "part";
  priority?: boolean;
  className?: string;
}

/**
 * Resilient product media component.
 * Displays real Supabase Storage / uploaded imagery when present, and renders
 * a crisp TurfCraft technical equipment card fallback when an image has not
 * yet been uploaded or fails to load (never broken browser icons).
 */
export function ProductImage({
  src,
  alt,
  label,
  mpn,
  categoryHint = "part",
  priority = false,
  className,
}: ProductImageProps) {
  const [hasError, setHasError] = React.useState(false);

  const isValidSrc =
    Boolean(src) &&
    !hasError &&
    !src?.includes("lh3.googleusercontent.com/aida/");

  if (isValidSrc && src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
        onError={() => setHasError(true)}
        className={cn("w-full h-full object-cover", className)}
      />
    );
  }

  const Icon =
    categoryHint === "mower"
      ? Tractor
      : categoryHint === "engine"
        ? Cog
        : Wrench;

  return (
    <div
      role="img"
      aria-label={alt}
      className={cn(
        "w-full h-full bg-surface-container-low flex flex-col items-center justify-center p-gutter-md text-center border-outline-variant select-none",
        className
      )}
    >
      <div className="w-12 h-12 rounded bg-surface-container border border-outline-variant flex items-center justify-center text-primary mb-gutter-sm">
        <Icon className="w-6 h-6" aria-hidden="true" />
      </div>
      <span className="font-label text-label-sm text-on-surface uppercase tracking-wide line-clamp-1">
        {label ?? "Product Photo Pending"}
      </span>
      {mpn && (
        <span className="font-mono text-mono-sm text-on-surface-variant mt-0.5">
          MPN: {mpn}
        </span>
      )}
    </div>
  );
}
