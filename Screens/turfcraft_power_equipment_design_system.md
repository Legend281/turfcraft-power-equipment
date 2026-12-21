---
name: "TurfCraft Power Equipment"
description: "An authoritative, modern outdoor power equipment e-commerce design system pairing deep forest green, crisp neutral surfaces, and technical typography."
---

# TurfCraft Power Equipment — Design System

## Overview

TurfCraft Power Equipment is an established American outdoor power equipment retailer specializing in commercial and residential lawn mowers, replacement parts, engines, attachments, and accessories. The visual system balances rugged industrial credibility with modern retail clarity: deep forest green anchors trust and heritage, warm off-white and crisp white surfaces keep product photography and technical part numbers legible, and muted meadow-lime accents highlight key actions and availability without visual noise.

The aesthetic is **editorial and precision-retail**: full-bleed outdoor equipment photography, structured product grids, scannable specification tables, and generous whitespace. It deliberately avoids generic boxed card repetition, heavy drop shadows, decorative gradients, and excessive corner rounding.

## Colors

The palette preserves the brand's exact core colors while adding contrast-verified surface tiers, outline tones, and semantic status colors from the generated tonal spread.

- **Primary (`#173F2B`):** Deep forest green used for primary calls to action, active navigation indicators, and brand-defining dark sections. Paired with `#FFFFFF` (`on-primary`).
- **Secondary (`#244F37`):** Rich pine green for secondary brand surfaces, hover states on primary fills, and promotional bands. Paired with `#FFFFFF` (`on-secondary`).
- **Accent (`#A5C76A`):** Muted meadow lime reserved for high-visibility badges, promotional highlights, and dark-surface CTAs. Always paired with `#171C19` (`on-accent`) for crisp contrast.
- **Dark (`#171C19`):** Near-black charcoal for high-contrast headlines, footer bands, and primary body text.
- **Background (`#F7F8F5`) & Surface (`#FFFFFF`):** Warm neutral ground and crisp white product surfaces that let equipment photography and technical data stand out.
- **Muted Text (`#737B75`) & On-Surface Variant (`#58605B`):** `#737B75` is used for large metadata and secondary icons; `#58605B` (`neutral-40`) is used for small-scale captions and helper text where 4.5:1 WCAG AA contrast is required.

```yaml
colors:
  primary: "#173F2B"
  on-primary: "#FFFFFF"
  primary-container: "#CFFBDE"
  on-primary-container: "#0E3724"
  secondary: "#244F37"
  on-secondary: "#FFFFFF"
  secondary-container: "#CCFCDB"
  on-secondary-container: "#0A3822"
  accent: "#A5C76A"
  on-accent: "#171C19"
  accent-container: "#D9FD9A"
  on-accent-container: "#233600"
  charcoal: "#171C19"
  on-charcoal: "#F7F8F5"
  background: "#F7F8F5"
  on-background: "#171C19"
  surface: "#FFFFFF"
  on-surface: "#171C19"
  surface-container-low: "#F7F8F5"
  surface-container: "#EBF3EB"
  surface-container-high: "#DDE5DD"
  on-surface-variant: "#58605B"
  muted-text: "#737B75"
  outline: "#8B938C"
  outline-variant: "#DDE4DD"
  success: "#244F37"
  on-success: "#FFFFFF"
  warning: "#854D0E"
  on-warning: "#FFFFFF"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFEDEA"
  on-error-container: "#690005"
```

## Typography

A three-role Google Font system separates editorial authority from technical legibility:

- **Manrope (`headline`, `display`):** Geometric sans-serif with strong weights for hero statements, section headers, and category titles.
- **Instrument Sans (`title`, `body`, `label`):** Clean neo-grotesque sans-serif with open counters for product descriptions, filters, navigation, and form controls.
- **Spline Sans Mono (`mono`):** Technical monospace for OEM part numbers, SKUs, model numbers, and tabular pricing.

All display and headline levels above `32px` include `-mobile` counterparts for responsive viewports.

```yaml
typography:
  display-lg:
    fontFamily: "Manrope"
    fontSize: 56px
    fontWeight: 700
    lineHeight: 62px
    letterSpacing: -1.2px
  display-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  display-md:
    fontFamily: "Manrope"
    fontSize: 42px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.8px
  display-md-mobile:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Manrope"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Manrope"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.3px
  headline-sm:
    fontFamily: "Manrope"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  title-sm:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.3px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.4px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The storefront uses a **Fixed-Max-Width Grid** (`1360px` max content width with `32px` desktop page gutters, collapsing to `16px` on mobile) paired with full-bleed photographic and editorial bands. A strict `4px`/`8px` spacing scale governs both component internals and page rhythm.

- **Desktop (1280px+):** 12-column grid for editorial splits and 4-column product grids.
- **Tablet (768px–1023px):** 8-column grid, 2–3 product columns, collapsible filter drawer.
- **Mobile (<768px):** Single-column editorial flow, 2-column compact product grid, bottom/drawer navigation for filters.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section-sm: 48px
  section-lg: 72px
  page-margin: 32px
```

## Elevation & Depth

Hierarchy relies on **tonal surface contrast** (`#F7F8F5` ground vs. `#FFFFFF` product/content panels vs. `#173F2B` / `#171C19` anchor bands) and **crisp 1px hairline borders** (`outline-variant: #DDE4DD`). Avoid heavy drop shadows on cards or panels; reserve subtle elevation only for floating dropdowns, sticky headers, and modal overlays.

## Shapes

Restrained, precision-engineered radii reinforce industrial reliability. Avoid pill-shaped cards or oversized rounded containers.

- **`none` / `sm` (`4px`):** Technical badges, SKU tags, checkboxes, and dense table cells.
- **`DEFAULT` (`8px`):** Primary buttons, form inputs, product image frames, and compact panels.
- **`md` (`12px`):** Larger editorial containers, parts-finder workbench, and modals.
- **`full` (`9999px`):** Status dots and small utility icon buttons only.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel crisp, mechanical, and immediate. Hover transitions on buttons and product rows complete in `120ms`, while drawers and dropdown menus enter smoothly over `220ms` with a decelerating curve. Only animate `transform`, `opacity`, and color properties; honor `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.4, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Knowledgeable, direct, and dependable — like a master small-engine technician who respects the customer's time. Avoid hype, buzzwords ("elevate", "reimagine", "seamlessly"), and vague marketing filler.
- **Capitalisation:** Title Case for primary navigation, category names, and product titles; Sentence case for descriptions, helper copy, and editorial articles.
- **Terminology:** Always distinguish **Equipment** (complete machines: zero-turn, riding, walk-behind) from **OEM & Replacement Parts** (blades, belts, spindles, filters, engines). Include real manufacturer part numbers (MPNs), deck sizes, and horsepower ratings.
- **Button labels:** Action-oriented verb phrases (`Shop Equipment`, `Find Your Part`, `Add to Cart`, `Check Compatibility`).
- **Numbers & currency:** Always use `tabular-nums` for prices (`$3,499.00`), savings, ratings (`4.8`), and stock counts (`14 in stock`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
