import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-gutter-sm rounded font-label transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap",
  {
    variants: {
      variant: {
        primary: "bg-primary text-on-primary hover:bg-secondary",
        secondary: "bg-secondary text-on-secondary hover:bg-primary",
        accent: "bg-accent text-on-accent hover:bg-accent-container",
        outline:
          "bg-surface text-on-surface border border-outline-variant hover:border-primary hover:text-primary",
        "outline-primary":
          "bg-surface text-primary border border-primary hover:bg-surface-container",
        "outline-dark":
          "bg-charcoal/80 text-surface border border-surface hover:bg-primary",
        ghost:
          "bg-transparent text-on-surface hover:bg-surface-container hover:text-primary",
        danger: "bg-error text-on-error hover:bg-error/90",
      },
      size: {
        sm: "px-gutter-sm py-1.5 text-label-sm rounded-sm",
        md: "px-gutter-md py-2 text-label-md",
        lg: "px-gutter-lg py-3 text-label-lg",
        xl: "px-gutter-lg py-3.5 text-label-lg",
        icon: "w-10 h-10 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
