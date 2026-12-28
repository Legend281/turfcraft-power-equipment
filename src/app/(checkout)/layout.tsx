import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { fetchStoreSettings } from "@/lib/data/catalog-repository";
import { SectionContainer } from "@/components/ui";

export const metadata: Metadata = {
  title: "Secure Checkout",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await fetchStoreSettings();

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      {/* Minimal Distraction-Free Checkout Header */}
      <header className="bg-surface border-b border-outline-variant">
        <SectionContainer
          size="checkout"
          className="py-gutter-md flex items-center justify-between gap-gutter-md"
        >
          <Link
            href="/"
            aria-label={settings.legalName}
            className="flex items-center shrink-0"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={settings.logoUrl}
              alt={settings.legalName}
              className="h-16 sm:h-20 w-auto object-contain"
            />
          </Link>

          <div className="flex items-center gap-gutter-md">
            <span className="hidden sm:inline-flex items-center gap-1.5 font-label text-label-sm text-primary">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              Server-Verified Payment Handoff
            </span>
            <Link
              href="/cart"
              className="inline-flex items-center gap-1 font-label text-label-md text-on-surface-variant hover:text-primary"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Return to Cart</span>
            </Link>
          </div>
        </SectionContainer>
      </header>

      <main className="flex-1 py-gutter-xl lg:py-section-sm">{children}</main>

      <footer className="bg-surface border-t border-outline-variant py-gutter-lg">
        <SectionContainer
          size="checkout"
          className="flex flex-col sm:flex-row items-center justify-between gap-gutter-sm font-body text-body-sm text-on-surface-variant"
        >
          <span>
            © 2026 {settings.legalName} · {settings.address}
          </span>
          <span className="tabular-nums">
            Need fitment help? Call {settings.phone}
          </span>
        </SectionContainer>
      </footer>
    </div>
  );
}
