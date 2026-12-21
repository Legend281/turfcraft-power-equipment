import Link from "next/link";
import { ArrowLeft, Wrench } from "lucide-react";
import { SectionContainer } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background text-on-background flex items-center justify-center py-section-lg">
      <SectionContainer className="max-w-lg text-center flex flex-col items-center gap-gutter-md">
        <span className="font-mono text-mono-md text-primary uppercase">
          Error 404 · Page Not Found
        </span>
        <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
          We couldn&apos;t locate that equipment or part.
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          The page or part number may have moved. Browse our full equipment and
          parts catalog to find what you need.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-sm">
          <Link
            href="/"
            className="inline-flex items-center gap-gutter-xs px-gutter-lg py-3 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-secondary"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Storefront</span>
          </Link>
          <Link
            href="/shop"
            className="inline-flex items-center gap-gutter-xs px-gutter-lg py-3 bg-surface text-primary border border-primary rounded font-label text-label-lg hover:bg-surface-container"
          >
            <Wrench className="w-4 h-4" aria-hidden="true" />
            <span>Browse Full Catalog</span>
          </Link>
        </div>
      </SectionContainer>
    </div>
  );
}
