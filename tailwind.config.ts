import type { Config } from "tailwindcss";
import forms from "@tailwindcss/forms";

/**
 * TurfCraft Power Equipment — Canonical Tailwind Design System
 * Preserves 100% of exported Google Stitch tokens from:
 * Screens/turfcraft_power_equipment_design_system.md
 */
const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#123B24",
        "on-primary": "#FFFFFF",
        "primary-container": "#D4F7DF",
        "on-primary-container": "#0B2E1B",
        secondary: "#1D4E32",
        "on-secondary": "#FFFFFF",
        "secondary-container": "#CEFAD9",
        "on-secondary-container": "#09301B",
        accent: "#B0D848",
        "on-accent": "#0F1C14",
        "accent-container": "#C8EC68",
        "on-accent-container": "#172900",
        charcoal: "#131815",
        "on-charcoal": "#F7F8F5",
        background: "#F7F8F5",
        "on-background": "#171C19",
        surface: "#FFFFFF",
        "on-surface": "#171C19",
        "surface-container-low": "#F7F8F5",
        "surface-container": "#EBF3EB",
        "surface-container-high": "#DDE5DD",
        "on-surface-variant": "#58605B",
        "muted-text": "#737B75",
        outline: "#8B938C",
        "outline-variant": "#DDE4DD",
        success: "#244F37",
        "on-success": "#FFFFFF",
        warning: "#854D0E",
        "on-warning": "#FFFFFF",
        error: "#BA1A1A",
        "on-error": "#FFFFFF",
        "error-container": "#FFEDEA",
        "on-error-container": "#690005",
      },
      borderRadius: {
        sm: "4px",
        DEFAULT: "8px",
        md: "12px",
        full: "9999px",
      },
      spacing: {
        "gutter-xs": "4px",
        "gutter-sm": "8px",
        "gutter-md": "16px",
        "gutter-lg": "24px",
        "gutter-xl": "32px",
        "section-sm": "48px",
        "section-lg": "72px",
        "page-margin": "32px",
      },
      fontFamily: {
        display: ["var(--font-manrope)", "sans-serif"],
        headline: ["var(--font-manrope)", "sans-serif"],
        title: ["var(--font-instrument-sans)", "sans-serif"],
        body: ["var(--font-instrument-sans)", "sans-serif"],
        label: ["var(--font-instrument-sans)", "sans-serif"],
        mono: ["var(--font-spline-sans-mono)", "monospace"],
      },
      fontSize: {
        "display-lg": [
          "56px",
          { lineHeight: "62px", letterSpacing: "-1.2px", fontWeight: "700" },
        ],
        "display-lg-mobile": [
          "32px",
          { lineHeight: "38px", letterSpacing: "-0.5px", fontWeight: "700" },
        ],
        "display-md": [
          "42px",
          { lineHeight: "48px", letterSpacing: "-0.8px", fontWeight: "700" },
        ],
        "display-md-mobile": [
          "28px",
          { lineHeight: "34px", letterSpacing: "-0.4px", fontWeight: "700" },
        ],
        "headline-lg": [
          "32px",
          { lineHeight: "38px", letterSpacing: "-0.5px", fontWeight: "700" },
        ],
        "headline-md": [
          "24px",
          { lineHeight: "30px", letterSpacing: "-0.3px", fontWeight: "600" },
        ],
        "headline-sm": [
          "20px",
          { lineHeight: "26px", letterSpacing: "-0.2px", fontWeight: "600" },
        ],
        "title-lg": [
          "18px",
          { lineHeight: "24px", letterSpacing: "0px", fontWeight: "600" },
        ],
        "title-md": [
          "16px",
          { lineHeight: "22px", letterSpacing: "0px", fontWeight: "600" },
        ],
        "title-sm": [
          "14px",
          { lineHeight: "20px", letterSpacing: "0px", fontWeight: "600" },
        ],
        "body-lg": [
          "16px",
          { lineHeight: "24px", letterSpacing: "0px", fontWeight: "400" },
        ],
        "body-md": [
          "14px",
          { lineHeight: "21px", letterSpacing: "0px", fontWeight: "400" },
        ],
        "body-sm": [
          "12px",
          { lineHeight: "18px", letterSpacing: "0.1px", fontWeight: "400" },
        ],
        "label-lg": [
          "14px",
          { lineHeight: "18px", letterSpacing: "0.1px", fontWeight: "600" },
        ],
        "label-md": [
          "12px",
          { lineHeight: "16px", letterSpacing: "0.3px", fontWeight: "600" },
        ],
        "label-sm": [
          "12px",
          { lineHeight: "16px", letterSpacing: "0.4px", fontWeight: "600" },
        ],
        "mono-md": [
          "13px",
          { lineHeight: "18px", letterSpacing: "0px", fontWeight: "500" },
        ],
        "mono-sm": [
          "12px",
          { lineHeight: "16px", letterSpacing: "0px", fontWeight: "500" },
        ],
      },
      transitionDuration: {
        "state-change": "120ms",
        "surface-enter": "220ms",
        "surface-exit": "150ms",
      },
      transitionDelay: {
        "state-change": "0ms",
        "surface-enter": "0ms",
        "surface-exit": "0ms",
      },
      transitionTimingFunction: {
        "state-change": "cubic-bezier(0.2, 0, 0, 1)",
        "surface-enter": "cubic-bezier(0.16, 1, 0.3, 1)",
        "surface-exit": "cubic-bezier(0.4, 0, 1, 1)",
      },
      maxWidth: {
        storefront: "1360px",
        checkout: "1200px",
      },
    },
  },
  plugins: [forms],
};

export default config;
