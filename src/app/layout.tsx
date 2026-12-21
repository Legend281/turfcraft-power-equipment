import type { Metadata } from "next";
import Script from "next/script";
import { Instrument_Sans, Manrope, Spline_Sans_Mono } from "next/font/google";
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
    "Commercial zero-turn mowers, inspected used tractors, replacement V-twin engines, and genuine OEM lawn mower parts from TurfCraft Power Equipment.",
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

  return (
    <html
      lang="en"
      className={`${manrope.variable} ${instrumentSans.variable} ${splineSansMono.variable}`}
    >
      <body className="min-h-screen bg-background text-on-background font-body antialiased">
        <JsonLd data={buildOrganizationSchema()} />
        <StorefrontProvider>{children}</StorefrontProvider>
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
