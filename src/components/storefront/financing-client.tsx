"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Calculator,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Loader2,
  Phone,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { SectionContainer } from "@/components/ui";
import { formatMoney } from "@/lib/utils";
import type { LiveStoreSettings } from "@/lib/data/catalog-repository";

export interface FinancingFaqItem {
  question: string;
  answer: string;
}

const TERM_OPTIONS = [12, 24, 36, 48, 60] as const;
const APR_OPTIONS = [
  { label: "0% Promo", value: 0 },
  { label: "6.99% APR", value: 6.99 },
  { label: "9.99% APR", value: 9.99 },
  { label: "14.99% APR", value: 14.99 },
] as const;

function computeMonthlyPayment(
  principalDollars: number,
  annualRatePercent: number,
  months: number
): number {
  if (principalDollars <= 0 || months <= 0) return 0;
  if (annualRatePercent <= 0) return principalDollars / months;
  const r = annualRatePercent / 100 / 12;
  const factor = Math.pow(1 + r, months);
  return (principalDollars * (r * factor)) / (factor - 1);
}

export function FinancingClient({
  settings,
  faqs,
}: {
  settings: LiveStoreSettings;
  faqs: FinancingFaqItem[];
}) {
  const searchParams = useSearchParams();
  const formSectionRef = React.useRef<HTMLDivElement | null>(null);

  const initialProduct = searchParams.get("product")?.trim() ?? "";
  const initialBrand = searchParams.get("brand")?.trim() ?? "";
  const initialPriceParam = Number(searchParams.get("price"));
  const initialPrice =
    Number.isFinite(initialPriceParam) && initialPriceParam >= 500
      ? Math.round(initialPriceParam)
      : 4500;

  // Monthly payment estimator state
  const [equipmentPrice, setEquipmentPrice] = React.useState(initialPrice);
  const [downPayment, setDownPayment] = React.useState(0);
  const [termMonths, setTermMonths] = React.useState<number>(48);
  const [aprPercent, setAprPercent] = React.useState<number>(6.99);

  // Financing request form state
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [buyerType, setBuyerType] = React.useState<
    "Personal / Homeowner" | "Commercial Crew / Business"
  >("Personal / Homeowner");
  const [equipmentCategory, setEquipmentCategory] = React.useState(
    "New Zero-Turn / Riding Mower"
  );
  const [equipmentBrand, setEquipmentBrand] = React.useState(initialBrand);
  const [modelInterest, setModelInterest] = React.useState(initialProduct);
  const [notes, setNotes] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [submittedMsg, setSubmittedMsg] = React.useState<string | null>(null);

  const financedAmount = Math.max(0, equipmentPrice - downPayment);
  const estimatedMonthly = computeMonthlyPayment(
    financedAmount,
    aprPercent,
    termMonths
  );
  const phoneHref = `tel:${settings.phone.replace(/[^+\d]/g, "")}`;

  function scrollToForm() {
    formSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmittedMsg(null);

    if (fullName.trim().length < 2 || !email.trim() || phone.trim().length < 7) {
      setError(
        "Please enter your full name, valid email address, and phone number."
      );
      return;
    }

    const summaryLines = [
      `Buyer Type: ${buyerType}`,
      `Equipment Type: ${equipmentCategory}`,
      `Estimated Purchase Price: $${equipmentPrice.toLocaleString()}`,
      `Estimated Down Payment: $${downPayment.toLocaleString()}`,
      `Preferred Term: ${termMonths} months`,
      notes.trim() ? `Notes: ${notes.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          topic: "Mower Financing Inquiry",
          equipmentBrand: equipmentBrand.trim(),
          modelOrMpn: modelInterest.trim(),
          message: summaryLines,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || json.ok === false) {
        setError(
          json.message ??
            json.error ??
            "Could not submit your financing request. Please try again."
        );
        return;
      }

      setSubmittedMsg(
        "Financing request received! Our equipment finance desk will reach out within 1 business day with your available monthly payment options."
      );
      setNotes("");
    } catch {
      setError("Network error while submitting request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {/* Full-Bleed Editorial Hero */}
      <section className="relative overflow-hidden bg-charcoal text-on-charcoal border-b border-secondary min-h-[380px] lg:min-h-[420px] flex items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/banners/mowers-hero-commercial-zt.jpg"
          alt="Commercial zero-turn lawn mowers eligible for monthly financing"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1710]/95 via-[#0F2418]/82 to-[#0F2418]/30"
        />

        <SectionContainer className="relative z-10 py-gutter-xl lg:py-section-sm">
          <div className="max-w-2xl flex flex-col gap-gutter-md">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-gutter-xs font-body text-body-sm text-accent"
            >
              <Link href="/" className="hover:underline">
                Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="text-surface">Mower Financing</span>
            </nav>

            <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-sm py-1 bg-primary/95 text-on-primary rounded-sm border border-secondary">
              <span className="w-2 h-2 bg-accent rounded-full" />
              <span className="font-label text-label-sm uppercase tracking-wider">
                Flexible Monthly Payments · Residential &amp; Commercial
              </span>
            </div>

            <h1 className="font-display text-display-md-mobile md:text-display-lg text-surface text-balance">
              Mower &amp; Equipment Financing.
            </h1>

            <p className="font-body text-body-lg text-on-charcoal/95 max-w-xl text-pretty">
              Upgrade your lawn tractor, commercial zero-turn mower, or crate
              replacement engine today and spread payments over predictable
              monthly terms.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
              <button
                type="button"
                onClick={scrollToForm}
                className="inline-flex items-center gap-gutter-sm px-gutter-lg py-3 bg-accent text-on-accent font-label text-label-lg rounded hover:bg-accent-container active:scale-[0.98] transition-all"
              >
                <CreditCard className="w-4 h-4" aria-hidden="true" />
                <span>Apply / Request Financing</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <a
                href={phoneHref}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-3 bg-charcoal/70 text-surface border border-surface/25 rounded font-label text-label-md hover:border-accent hover:text-accent transition-colors tabular-nums"
              >
                <Phone className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Call {settings.phone}</span>
              </a>
            </div>
          </div>
        </SectionContainer>
      </section>

      {/* 3-Step Process Strip */}
      <section className="bg-surface border-b border-outline-variant py-gutter-xl">
        <SectionContainer>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
            {[
              {
                step: "01",
                icon: BadgeCheck,
                title: "Choose Your Mower or Engine",
                desc: "Browse our brand-new mowers, 42-point certified used fleet, or crate replacement engines and pick the model you need.",
              },
              {
                step: "02",
                icon: ShieldCheck,
                title: "Request Financing Options",
                desc: "Submit the quick form below (no SSN collected here). Our desk matches you with available residential or commercial terms.",
              },
              {
                step: "03",
                icon: Truck,
                title: "Fast Approval & Delivery",
                desc: "Once approved through our financing partner, we complete our 42-point shop PDI and schedule LTL freight or local pickup.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-md border border-outline-variant bg-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded bg-primary/10 text-primary">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-mono-sm text-primary font-semibold">
                      STEP {item.step}
                    </span>
                  </div>
                  <h2 className="font-headline text-title-lg text-on-surface">
                    {item.title}
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-variant leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </SectionContainer>
      </section>

      {/* Main Split: Payment Estimator + Financing Application Request Form */}
      <section
        ref={formSectionRef}
        id="apply"
        className="py-section-sm bg-background border-b border-outline-variant"
      >
        <SectionContainer>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
            {/* Left: Interactive Monthly Payment Estimator */}
            <div className="lg:col-span-5 rounded-md border border-outline-variant bg-surface overflow-hidden shadow-sm">
              <div className="bg-charcoal text-on-charcoal px-gutter-lg py-3.5 border-b border-secondary flex items-center gap-gutter-sm">
                <Calculator className="w-4 h-4 text-accent" aria-hidden="true" />
                <h2 className="font-label text-label-md uppercase tracking-wide text-surface">
                  Monthly Payment Estimator
                </h2>
              </div>

              <div className="p-gutter-lg flex flex-col gap-gutter-md">
                {/* Estimated Result Display */}
                <div className="rounded bg-surface-container-low border border-outline-variant p-gutter-md text-center">
                  <span className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                    Estimated Monthly Payment
                  </span>
                  <div className="mt-1 font-display text-[40px] font-bold leading-none text-primary tabular-nums">
                    {formatMoney(Math.round(estimatedMonthly * 100))}
                    <span className="font-body text-body-md font-normal text-on-surface-variant">
                      {" "}
                      /mo
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    Financing {formatMoney(financedAmount * 100)} over{" "}
                    {termMonths} mos · {aprPercent}% sample APR
                  </p>
                </div>

                {/* Equipment Price */}
                <label className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm uppercase text-on-surface">
                      Equipment Price ($)
                    </span>
                    <span className="font-mono text-mono-sm text-primary tabular-nums">
                      ${equipmentPrice.toLocaleString()}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={500}
                    max={25000}
                    step={100}
                    value={Math.min(25000, Math.max(500, equipmentPrice))}
                    onChange={(e) => setEquipmentPrice(Number(e.target.value))}
                    className="w-full accent-primary cursor-pointer"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    value={equipmentPrice}
                    onChange={(e) =>
                      setEquipmentPrice(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-mono text-mono-sm text-on-surface focus:bg-surface focus:border-primary"
                  />
                </label>

                {/* Down Payment */}
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm uppercase text-on-surface">
                    Down Payment / Trade-In ($)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={equipmentPrice}
                    value={downPayment}
                    onChange={(e) =>
                      setDownPayment(
                        Math.max(
                          0,
                          Math.min(equipmentPrice, Number(e.target.value) || 0)
                        )
                      )
                    }
                    className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded font-mono text-mono-sm text-on-surface focus:bg-surface focus:border-primary"
                  />
                </label>

                {/* Term Selector */}
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm uppercase text-on-surface">
                    Term Length
                  </span>
                  <div className="grid grid-cols-5 gap-1.5">
                    {TERM_OPTIONS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setTermMonths(m)}
                        className={`py-2 rounded font-mono text-mono-sm border transition-colors ${
                          termMonths === m
                            ? "bg-primary text-on-primary border-primary font-semibold"
                            : "bg-surface-container-low text-on-surface border-outline-variant hover:border-primary"
                        }`}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sample Rate Selector */}
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm uppercase text-on-surface">
                    Sample Rate (Illustrative)
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {APR_OPTIONS.map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setAprPercent(opt.value)}
                        className={`py-2 px-2 rounded font-label text-label-sm border transition-colors ${
                          aprPercent === opt.value
                            ? "bg-primary text-on-primary border-primary"
                            : "bg-surface-container-low text-on-surface border-outline-variant hover:border-primary"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <p className="font-body text-[12px] text-on-surface-variant leading-relaxed pt-2 border-t border-outline-variant">
                  * Estimator is for budgeting illustration only and is not a
                  credit offer. Final APR, term length, and down-payment
                  requirements depend on lender approval and equipment
                  eligibility.
                </p>
              </div>
            </div>

            {/* Right: Dealer-Assisted Financing Request Form */}
            <div className="lg:col-span-7 rounded-md border border-outline-variant bg-surface p-gutter-lg lg:p-gutter-xl shadow-sm">
              <div className="mb-gutter-lg">
                <span className="font-label text-label-sm uppercase tracking-wider text-primary">
                  Start Your Application
                </span>
                <h2 className="mt-1 font-headline text-headline-sm text-on-surface">
                  Request Mower Financing Options
                </h2>
                <p className="mt-1 font-body text-body-md text-on-surface-variant">
                  Tell us which mower or engine you&apos;re looking at and
                  we&apos;ll send over your matching financing options and
                  secure lender application link.
                </p>
              </div>

              {submittedMsg ? (
                <div className="rounded-md border border-primary/40 bg-primary-container/50 p-gutter-lg flex flex-col gap-gutter-sm">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-primary shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-headline text-title-lg text-on-surface">
                        Financing Request Submitted
                      </h3>
                      <p className="mt-1 font-body text-body-md text-on-surface-variant">
                        {submittedMsg}
                      </p>
                    </div>
                  </div>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <Link
                      href="/new-mowers"
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                    >
                      <span>Browse New Mowers</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      href="/used-mowers"
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-surface border border-outline-variant rounded font-label text-label-md text-on-surface hover:border-primary"
                    >
                      <span>Browse Certified Used</span>
                    </Link>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="flex flex-col gap-gutter-md"
                >
                  {error && (
                    <div
                      role="alert"
                      className="rounded border border-error/40 bg-error-container px-4 py-3 font-body text-body-sm text-error"
                    >
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-sm text-on-surface uppercase">
                        Full Name *
                      </span>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="John Miller"
                        className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-sm text-on-surface uppercase">
                        Phone Number *
                      </span>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 (573) 555-0199"
                        className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-sm text-on-surface uppercase">
                        Email Address *
                      </span>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-sm text-on-surface uppercase">
                        Financing Type
                      </span>
                      <select
                        value={buyerType}
                        onChange={(e) =>
                          setBuyerType(
                            e.target.value as
                              | "Personal / Homeowner"
                              | "Commercial Crew / Business"
                          )
                        }
                        className="w-full pl-3 pr-9 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary"
                      >
                        <option value="Personal / Homeowner">
                          Personal / Homeowner
                        </option>
                        <option value="Commercial Crew / Business">
                          Commercial Crew / Business Fleet
                        </option>
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md pt-2 border-t border-outline-variant">
                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-sm text-on-surface uppercase">
                        Equipment Type
                      </span>
                      <select
                        value={equipmentCategory}
                        onChange={(e) => setEquipmentCategory(e.target.value)}
                        className="w-full pl-3 pr-9 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface focus:bg-surface focus:border-primary"
                      >
                        <option value="New Zero-Turn / Riding Mower">
                          New Mower
                        </option>
                        <option value="Certified Used Mower">
                          Certified Used Mower
                        </option>
                        <option value="Replacement Crate Engine">
                          Replacement Engine
                        </option>
                        <option value="Commercial Fleet Package">
                          Commercial Fleet Package
                        </option>
                      </select>
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-sm text-on-surface uppercase">
                        Brand (Optional)
                      </span>
                      <input
                        type="text"
                        value={equipmentBrand}
                        onChange={(e) => setEquipmentBrand(e.target.value)}
                        placeholder="e.g. John Deere, Exmark, Scag"
                        className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-sm text-on-surface focus:bg-surface focus:border-primary"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="font-label text-label-sm text-on-surface uppercase">
                        Model / Listing
                      </span>
                      <input
                        type="text"
                        value={modelInterest}
                        onChange={(e) => setModelInterest(e.target.value)}
                        placeholder="e.g. Z930M, Lazer Z 60"
                        className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-mono text-mono-sm text-on-surface focus:bg-surface focus:border-primary"
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="font-label text-label-sm text-on-surface uppercase">
                      Additional Notes (Trade-In, Delivery State, Timeline)
                    </span>
                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Let us know if you have a trade-in mower, prefer LTL freight or local pickup, or have questions about commercial fleet terms..."
                      className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary"
                    />
                  </label>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md pt-2">
                    <p className="inline-flex items-center gap-1.5 font-body text-[12px] text-on-surface-variant">
                      <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                      <span>
                        No SSN or bank details collected here. Requesting
                        options does not affect your credit score.
                      </span>
                    </p>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 px-gutter-lg py-3 bg-primary text-on-primary rounded font-label text-label-lg hover:bg-secondary disabled:opacity-60 shrink-0 transition-colors"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Submitting...</span>
                        </>
                      ) : (
                        <>
                          <span>Request Financing Options</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </SectionContainer>
      </section>

      {/* Financing FAQs */}
      <section className="py-section-sm bg-surface">
        <SectionContainer className="max-w-4xl">
          <div className="mb-gutter-lg">
            <span className="font-label text-label-sm uppercase tracking-wider text-primary">
              Common Questions
            </span>
            <h2 className="mt-1 font-headline text-headline-sm text-on-surface">
              Mower Financing FAQ
            </h2>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            {faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-md border border-outline-variant bg-surface-container-low p-gutter-md open:bg-surface open:border-primary/40 transition-colors"
              >
                <summary className="cursor-pointer list-none font-title text-title-sm text-on-surface flex items-center justify-between gap-gutter-md">
                  <span>{faq.question}</span>
                  <ChevronRight className="w-4 h-4 text-primary shrink-0 transition-transform group-open:rotate-90" />
                </summary>
                <p className="mt-2.5 font-body text-body-md text-on-surface-variant leading-relaxed">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </SectionContainer>
      </section>
    </>
  );
}
