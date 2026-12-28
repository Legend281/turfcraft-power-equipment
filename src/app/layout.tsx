import type { Metadata } from "next";
import Script from "next/script";
import {
  fetchStorefrontProducts,
  fetchStoreSettings,
} from "@/lib/data/catalog-repository";
import { StorefrontProvider } from "@/components/storefront/storefront-provider";
import { JsonLd } from "@/components/seo/json-ld";
import { getSiteUrl } from "@/lib/seo/metadata";
import { buildOrganizationSchema } from "@/lib/seo/structured-data";
import "./globals.css";

const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Manrope:wght@600;700;800&family=Spline+Sans+Mono:wght@500;600&display=swap";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default:
      "TurfCraft Power Equipment — Commercial Mowers, OEM Parts & Engines",
    template: "%s | TurfCraft Power Equipment",
  },
  description:
    "New & shop-certified used lawn mowers, genuine new & tested used OEM parts, 14 small-engine brands, and our mower salvage junkyard across 31 mower brands and 1,835+ models at TurfCraft Power Equipment.",
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "TurfCraft Power Equipment",
    title: "TurfCraft Power Equipment — Mow More. Spend Less!",
    description:
      "New & certified used lawn mowers, 14 engine brands, genuine OEM parts, tested used parts, and mower salvage pulls across 31 mower brands.",
  },
  twitter: {
    card: "summary_large_image",
    title: "TurfCraft Power Equipment — Mow More. Spend Less!",
    description:
      "New & certified used lawn mowers, 14 engine brands, genuine OEM parts, tested used parts, and mower salvage pulls across 31 mower brands.",
  },
  icons: {
    icon: "/images/turfcraft-favicon.png",
    shortcut: "/images/turfcraft-favicon.png",
    apple: "/images/turfcraft-favicon.png",
  },
  ...(process.env.NEXT_PUBLIC_GSC_VERIFICATION ||
  process.env.NEXT_PUBLIC_BING_VERIFICATION
    ? {
        verification: {
          ...(process.env.NEXT_PUBLIC_GSC_VERIFICATION
            ? { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION }
            : {}),
          ...(process.env.NEXT_PUBLIC_BING_VERIFICATION
            ? {
                other: {
                  "msvalidate.01": process.env.NEXT_PUBLIC_BING_VERIFICATION,
                },
              }
            : {}),
        },
      }
    : {}),
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId =
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ||
    (process.env.NODE_ENV === "production" ? "G-0DFVLX47BX" : undefined);
  const [initialProducts, storeSettings] = await Promise.all([
    fetchStorefrontProducts(),
    fetchStoreSettings(),
  ]);

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href={GOOGLE_FONTS_HREF} />
      </head>
      <body className="min-h-screen bg-background text-on-background font-body antialiased">
        <JsonLd data={buildOrganizationSchema(storeSettings)} />
        <StorefrontProvider
          initialProducts={initialProducts}
          initialStoreSettings={storeSettings}
        >
          {children}
        </StorefrontProvider>
        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaId}');`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
