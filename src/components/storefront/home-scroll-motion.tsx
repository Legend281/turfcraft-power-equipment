"use client";

import * as React from "react";

/**
 * GSAP + ScrollTrigger Homepage Motion Choreographer.
 * Loads GSAP strictly client-side inside useEffect so SSR never depends on
 * server vendor-chunks, prevents dev/build cache collisions, and honors
 * prefers-reduced-motion: reduce via gsap.matchMedia().
 */
export function HomeScrollMotion({ children }: { children: React.ReactNode }) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const progressRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    let revertFn: (() => void) | null = null;

    async function initMotion() {
      const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);

      if (cancelled || !containerRef.current) return;

      gsap.registerPlugin(ScrollTrigger);

      const ctx = gsap.context(() => {
        const mm = gsap.matchMedia();

        mm.add("(prefers-reduced-motion: no-preference)", () => {
          // 1. Scrubbed Top Viewport Reading Progress Hairline
          if (progressRef.current) {
            gsap.fromTo(
              progressRef.current,
              { scaleX: 0 },
              {
                scaleX: 1,
                ease: "none",
                scrollTrigger: {
                  trigger: containerRef.current,
                  start: "top top",
                  end: "bottom bottom",
                  scrub: 0.15,
                },
              }
            );
          }

          // 2. Hero Proof Metrics Staggered Rise
          const proofItems = gsap.utils.toArray<HTMLElement>(
            '[data-gsap="proof-item"]'
          );
          if (proofItems.length > 0) {
            gsap.from(proofItems, {
              y: 22,
              opacity: 0,
              duration: 0.65,
              stagger: 0.08,
              ease: "power3.out",
              delay: 0.15,
              clearProps: "transform,opacity",
            });
          }

          // 3. Section Headings Kinetic Entrance
          gsap.utils
            .toArray<HTMLElement>('[data-gsap="heading"]')
            .forEach((heading) => {
              gsap.from(heading, {
                y: 36,
                opacity: 0,
                duration: 0.8,
                ease: "power3.out",
                clearProps: "transform,opacity",
                scrollTrigger: {
                  trigger: heading,
                  start: "top 86%",
                  once: true,
                },
              });
            });

          // 4. Asymmetric Category Bento Wave (Scale + Rise)
          const bentoGrid = containerRef.current?.querySelector(
            '[data-gsap="bento-grid"]'
          );
          const bentoTiles = gsap.utils.toArray<HTMLElement>(
            '[data-gsap="bento-tile"]'
          );
          if (bentoGrid && bentoTiles.length > 0) {
            gsap.from(bentoTiles, {
              y: 48,
              scale: 0.94,
              opacity: 0,
              duration: 0.85,
              stagger: 0.12,
              ease: "power3.out",
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: bentoGrid,
                start: "top 82%",
                once: true,
              },
            });
          }

          // 5. Popular Mowers & Engines Showroom Card Cascade
          const productGrid = containerRef.current?.querySelector(
            '[data-gsap="product-grid"]'
          );
          const productCards = gsap.utils.toArray<HTMLElement>(
            '[data-gsap="product-card"]'
          );
          if (productGrid && productCards.length > 0) {
            gsap.from(productCards, {
              y: 52,
              opacity: 0,
              duration: 0.78,
              stagger: 0.1,
              ease: "power3.out",
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: productGrid,
                start: "top 82%",
                once: true,
              },
            });
          }

          // 6. Scrubbed Parallax Warehouse Background (Parts Finder)
          gsap.utils
            .toArray<HTMLElement>('[data-gsap="parallax-bg"]')
            .forEach((bg) => {
              const parent = bg.parentElement;
              if (!parent) return;
              gsap.fromTo(
                bg,
                { yPercent: -8, scale: 1.12 },
                {
                  yPercent: 8,
                  scale: 1.12,
                  ease: "none",
                  scrollTrigger: {
                    trigger: parent,
                    start: "top bottom",
                    end: "bottom top",
                    scrub: true,
                  },
                }
              );
            });

          // 7. Parts Finder Split Convergence
          gsap.utils
            .toArray<HTMLElement>('[data-gsap="slide-left"]')
            .forEach((el) => {
              gsap.from(el, {
                x: -36,
                opacity: 0,
                duration: 0.85,
                ease: "power3.out",
                clearProps: "transform,opacity",
                scrollTrigger: {
                  trigger: el,
                  start: "top 82%",
                  once: true,
                },
              });
            });

          gsap.utils
            .toArray<HTMLElement>('[data-gsap="workbench-card"]')
            .forEach((el) => {
              gsap.from(el, {
                y: 44,
                scale: 0.97,
                opacity: 0,
                duration: 0.9,
                ease: "power3.out",
                clearProps: "transform,opacity",
                scrollTrigger: {
                  trigger: el,
                  start: "top 82%",
                  once: true,
                },
              });
            });

          // 8. Architectural Brand Grid Matrix Wave
          const brandGrid = containerRef.current?.querySelector(
            '[data-gsap="brand-grid"]'
          );
          const brandTiles = gsap.utils.toArray<HTMLElement>(
            '[data-gsap="brand-tile"]'
          );
          if (brandGrid && brandTiles.length > 0) {
            gsap.from(brandTiles, {
              y: 26,
              opacity: 0,
              duration: 0.6,
              stagger: { amount: 0.48, from: "start" },
              ease: "power2.out",
              clearProps: "transform,opacity",
              scrollTrigger: {
                trigger: brandGrid,
                start: "top 84%",
                once: true,
              },
            });
          }

          // 9. Scrubbed Editorial Media Scale-Settle (1.14 -> 1.0)
          gsap.utils
            .toArray<HTMLElement>('[data-gsap="media-scale"]')
            .forEach((el) => {
              gsap.fromTo(
                el,
                { scale: 1.14 },
                {
                  scale: 1,
                  ease: "none",
                  scrollTrigger: {
                    trigger: el,
                    start: "top bottom",
                    end: "center center",
                    scrub: 0.5,
                  },
                }
              );
            });

          // 10. Staggered Groups (Editorial Split, Seasonal, Reviews, Guides)
          gsap.utils
            .toArray<HTMLElement>('[data-gsap="stagger-group"]')
            .forEach((group) => {
              const items = group.querySelectorAll<HTMLElement>(
                '[data-gsap="stagger-item"]'
              );
              if (items.length === 0) return;
              gsap.from(items, {
                y: 42,
                opacity: 0,
                duration: 0.8,
                stagger: 0.12,
                ease: "power3.out",
                clearProps: "transform,opacity",
                scrollTrigger: {
                  trigger: group,
                  start: "top 84%",
                  once: true,
                },
              });
            });
        });

        return () => mm.revert();
      }, containerRef);

      ScrollTrigger.refresh();
      revertFn = () => ctx.revert();
    }

    void initMotion();

    return () => {
      cancelled = true;
      revertFn?.();
    };
  }, []);

  return (
    <div ref={containerRef} className="overflow-x-hidden w-full max-w-full">
      {/* Top Viewport Scrubbed Scroll Progress Hairline */}
      <div
        ref={progressRef}
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[3px] bg-accent origin-left z-50 pointer-events-none scale-x-0"
      />
      {children}
    </div>
  );
}
