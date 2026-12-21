"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface RevealProps extends React.HTMLAttributes<HTMLDivElement> {
  delayMs?: number;
}

/**
 * Calm, mechanical scroll-reveal wrapper using IntersectionObserver.
 * Triggers once per section and gracefully respects prefers-reduced-motion.
 */
export function Reveal({
  children,
  className,
  delayMs = 0,
  style,
  ...props
}: RevealProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -32px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        ...style,
        transitionDelay: delayMs ? `${delayMs}ms` : undefined,
      }}
      className={cn(
        "transition-[opacity,transform] duration-300 ease-surface-enter will-change-[opacity,transform]",
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3.5",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
