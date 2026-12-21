import * as React from "react";
import { cn } from "@/lib/utils";

export interface SectionContainerProps
  extends React.HTMLAttributes<HTMLDivElement> {
  size?: "storefront" | "checkout";
}

export function SectionContainer({
  size = "storefront",
  className,
  ...props
}: SectionContainerProps) {
  return (
    <div
      className={cn(
        "w-full mx-auto px-gutter-md lg:px-page-margin",
        size === "checkout" ? "max-w-[1200px]" : "max-w-[1360px]",
        className
      )}
      {...props}
    />
  );
}
