import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 font-label text-label-sm rounded-sm px-2 py-0.5 whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "bg-surface-container text-on-surface border border-outline-variant",
        primary: "bg-primary-container text-on-primary-container",
        solid: "bg-primary text-on-primary",
        accent: "bg-accent-container text-on-accent-container",
        "accent-solid": "bg-accent text-on-accent",
        success: "bg-secondary-container text-on-secondary-container",
        warning: "bg-amber-100 text-warning",
        error: "bg-error-container text-on-error-container",
        mono: "bg-surface-container-low text-on-surface-variant border border-outline-variant font-mono text-mono-sm",
        numeric:
          "min-w-5 h-5 px-1.5 justify-center rounded-full bg-accent text-on-accent tabular-nums",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

export function Badge({
  className,
  variant,
  dot = false,
  children,
  ...props
}: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot && (
        <span
          aria-hidden="true"
          className="w-2 h-2 rounded-full bg-current shrink-0"
        />
      )}
      {children}
    </span>
  );
}
