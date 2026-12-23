import type { Metadata } from "next";
import Script from "next/script";
import { Instrument_Sans, Manrope, Spline_Sans_Mono } from "next/font/google";
import {
  fetchStorefrontProducts,
  fetchStoreSettings,
} from "@/lib/data/catalog-repository";
import { StorefrontProvider } from "@/components/storefront/storefront-provider";
import { JsonLd } from "@/components/seo/json-ld";
import { getSiteUrl } from "@/lib/seo/metadata";
import { buildOrganizationSchema } from "@/lib/seo/structured-data";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const splineSansMono = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-spline-sans-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default:
      "TurfCraft Power Equipment — Commercial Mowers, OEM Parts & Engines",
    template: "%s | TurfCraft Power Equipment",
  },
  description:
    "New & shop-certified used lawn mowers, genuine new & tested used OEM parts, and our mower salvage junkyard across 24+ top brands at TurfCraft Power Equipment.",
  openGraph: {
    type: "website",
    siteName: "TurfCraft Power Equipment",
    title: "TurfCraft Power Equipment — Mow More. Spend Less!",
    description:
      "New & certified used lawn mowers, genuine OEM parts, tested used parts, and mower salvage pulls across 24+ brands.",
  },
  twitter: {
    card: "summary_large_image",
    title: "TurfCraft Power Equipment — Mow More. Spend Less!",
    description:
      "New & certified used lawn mowers, genuine OEM parts, tested used parts, and mower salvage pulls across 24+ brands.",
  },
  icons: {
    icon: "/images/turfcraft-favicon.png",
    shortcut: "/images/turfcraft-favicon.png",
    apple: "/images/turfcraft-favicon.png",
  },
  ...(process.env.NEXT_PUBLIC_GSC_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GSC_VERIFICATION,
        },
      }
    : {}),
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const [initialProducts, storeSettings] = await Promise.all([
    fetchStorefrontProducts(),
    fetchStoreSettings(),
  ]);

  return (
    <html
      lang="en"
      className={`${manrope.variable} ${instrumentSans.variable} ${splineSansMono.variable}`}
    >
      <body className="min-h-screen bg-background text-on-background font-body antialiased">
        <JsonLd data={buildOrganizationSchema()} />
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
