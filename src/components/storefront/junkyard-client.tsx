"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  MapPin,
  Phone,
  Recycle,
  Search,
  ShieldCheck,
  Truck,
  Wrench,
} from "lucide-react";
import type { StorefrontJunkyardUnit } from "@/lib/data/dev-storefront";
import { parseUsAddress } from "@/lib/seo/address";
import { cn, formatMoney } from "@/lib/utils";
import { PaginationBar, SectionContainer, usePagination } from "@/components/ui";
import { useStorefront } from "./storefront-provider";

const YARD_METRICS = [
  {
    icon: Recycle,
    value: "Fresh Donor Mowers",
    detail: "Commercial ZTs, tractors & walk-behinds",
  },
  {
    icon: Wrench,
    value: "We Pull For You",
    detail: "Shop techs pull, clean & bench-check",
  },
  {
    icon: Truck,
    value: "Nationwide Shipping",
    detail: "UPS/FedEx parcel & palletized LTL",
  },
  {
    icon: MapPin,
    value: "Local Salvage Yard",
    detail: "Local counter pickup available",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Find a Matching Donor Mower",
    desc: "Search our active salvage rows by brand, model, or deck size—or request any model even if it just rolled off the trailer.",
  },
  {
    step: "02",
    title: "Request a Part Pull or Whole Chassis",
    desc: "Click any donor machine to pre-fill the part pull desk below with the Yard Stock #, or ask for an as-is whole parts-mower quote.",
  },
  {
    step: "03",
    title: "We Pull, Verify & Ship Same/Next Day",
    desc: "Our technicians inspect threads, bearings, coils, and housings before texting/emailing your price and shipping nationwide.",
  },
];

interface JunkyardClientProps {
  units: StorefrontJunkyardUnit[];
}

export function JunkyardClient({ units }: JunkyardClientProps) {
  const { storeSettings } = useStorefront();
  const { cityState } = parseUsAddress(storeSettings.address);
  const [query, setQuery] = React.useState("");
  const [selectedBrand, setSelectedBrand] = React.useState("all");
  const [equipType, setEquipType] = React.useState("all");

  // Pull request form state
  const [requesterName, setRequesterName] = React.useState("");
  const [requesterContact, setRequesterContact] = React.useState("");
  const [mowerBrand, setMowerBrand] = React.useState("");
  const [mowerModel, setMowerModel] = React.useState("");
  const [donorStock, setDonorStock] = React.useState("");
  const [partNeeded, setPartNeeded] = React.useState("");
  const [submittingPull, setSubmittingPull] = React.useState(false);
  const [pullError, setPullError] = React.useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] = React.useState<string | null>(
    null
  );

  const yardRef = React.useRef<HTMLElement>(null);
  const formRef = React.useRef<HTMLElement>(null);

  const brands = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const u of units) {
      map.set(u.brandSlug, u.brandName);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [units]);

  const filteredUnits = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return units.filter((u) => {
      if (selectedBrand !== "all" && u.brandSlug !== selectedBrand) {
        return false;
      }
      if (equipType !== "all" && u.equipmentType !== equipType) return false;
      if (!q) return true;
      return (
        u.yardStockNumber.toLowerCase().includes(q) ||
        u.brandName.toLowerCase().includes(q) ||
        u.model.toLowerCase().includes(q) ||
        u.deckSize.toLowerCase().includes(q) ||
        u.engineInfo.toLowerCase().includes(q) ||
        u.goodParts.some((part) => part.toLowerCase().includes(q))
      );
    });
  }, [units, selectedBrand, equipType, query]);

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
    resetPage,
  } = usePagination(filteredUnits, 12);

  React.useEffect(() => {
    resetPage();
  }, [selectedBrand, equipType, query, resetPage]);

  function selectDonorForPull(unit: StorefrontJunkyardUnit) {
    setDonorStock(unit.yardStockNumber);
    setMowerBrand(unit.brandName);
    setMowerModel(`${unit.year} ${unit.model}`);
    setSubmittedTicket(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function handlePullSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!requesterName.trim() || !requesterContact.trim() || !partNeeded.trim()) {
      return;
    }
    setSubmittingPull(true);
    setPullError(null);
    try {
      const res = await fetch("/api/junkyard/pull-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requesterName: requesterName.trim(),
          requesterContact: requesterContact.trim(),
          mowerBrand: mowerBrand.trim(),
          mowerModel: mowerModel.trim(),
          donorStockNumber: donorStock.trim(),
          partNeeded: partNeeded.trim(),
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        ticketCode?: string;
        message?: string;
      };
      if (!data.ok || !data.ticketCode) {
        setPullError(data.message ?? "Could not log request. Please try again.");
        return;
      }
      setSubmittedTicket(data.ticketCode);
    } catch {
      setPullError("Network error while logging pull request. Please try again.");
    } finally {
      setSubmittingPull(false);
    }
  }

  return (
    <>
      {/* Industrial Salvage Yard Hero */}
      <div className="border-b border-secondary bg-charcoal">
        <section
          aria-label="Mower Junkyard and Salvage Yard"
          className="relative bg-charcoal text-on-charcoal overflow-hidden min-h-[460px] lg:min-h-[520px] flex items-center py-section-sm"
        >
          <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/banners/junkyard-hero-yard.jpg"
              alt="Commercial mower salvage yard and donor equipment bays at TurfCraft Power Equipment"
              className="w-full h-full object-cover object-center"
            />
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0B1710]/95 via-[#0F2418]/84 to-[#0F2418]/35"
          />

          <div className="relative z-10 w-full">
            <SectionContainer>
              <div className="max-w-2xl flex flex-col gap-gutter-md lg:gap-gutter-lg">
                <nav
                  aria-label="Breadcrumb"
                  className="flex items-center gap-gutter-xs font-body text-body-sm text-accent"
                >
                  <Link href="/" className="hover:underline">
                    Home
                  </Link>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="text-surface">Junkyard</span>
                </nav>

                <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-sm py-1 bg-primary/95 text-on-primary rounded-sm border border-secondary">
                  <span className="w-2 h-2 bg-accent rounded-full" />
                  <span className="font-label text-label-sm uppercase tracking-wider">
                    Mow More. Spend Less! · Salvage &amp; Donor Yard
                  </span>
                </div>

                <div className="flex flex-col gap-gutter-sm">
                  <h1 className="font-display text-display-lg-mobile md:text-display-lg text-surface text-balance">
                    Mower Junkyard &amp; Salvage Yard.
                  </h1>
                  <p className="font-body text-body-lg text-on-charcoal/95 max-w-xl text-pretty">
                    Need an obsolete deck shell, steering linkage, transaxle, or
                    complete parts mower? Browse fresh commercial and
                    residential donor machines in our yard and request a part
                    pull shipped straight to your door.
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    yardRef.current?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }}
                  className="w-full max-w-xl bg-surface p-1.5 rounded border border-outline-variant shadow-[0_14px_36px_rgba(0,0,0,0.32)] flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5"
                >
                  <label className="relative flex items-center flex-1">
                    <span className="sr-only">
                      Search junkyard donor mowers by brand, model, or part
                    </span>
                    <Search
                      className="w-4 h-4 absolute left-3 text-on-surface-variant pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search donor yard (Exmark 60&quot;, Z355E, Hydro-Gear, PTO)..."
                      className="w-full pl-9 pr-3 py-2.5 bg-transparent text-on-surface font-body text-body-md placeholder:text-on-surface-variant border-0 focus:ring-0"
                    />
                  </label>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 px-gutter-lg py-2.5 bg-accent text-on-accent font-label text-label-lg rounded-sm hover:bg-accent-container active:scale-[0.98] transition-all duration-state-change shrink-0"
                  >
                    <span>Search Yard</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-gutter-md">
                  <a
                    href="#pull-request"
                    className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 bg-primary text-on-primary border border-secondary font-label text-label-lg rounded hover:bg-secondary active:scale-[0.98] transition-all duration-state-change"
                  >
                    <Wrench className="w-4 h-4 text-accent" aria-hidden="true" />
                    <span>Request a Custom Part Pull</span>
                  </a>
                  <Link
                    href="/used-parts"
                    className="inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-2 text-surface hover:text-accent font-label text-label-md transition-colors duration-state-change"
                  >
                    <span>Shop Ready-to-Ship Used Parts</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </SectionContainer>
          </div>
        </section>

        {/* Docked Yard Proof Strip */}
        <div className="bg-charcoal text-on-charcoal border-t border-secondary">
          <SectionContainer className="py-gutter-md">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md lg:gap-gutter-lg">
              {YARD_METRICS.map((item) => {
                const Icon = item.icon;
                const displayValue =
                  item.value === "Local Salvage Yard"
                    ? `${cityState} Yard`
                    : item.value;
                return (
                  <div key={item.value} className="flex items-center gap-gutter-sm">
                    <div className="w-8 h-8 rounded bg-primary/70 border border-secondary text-accent flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-label text-label-md text-surface leading-tight truncate">
                        {displayValue}
                      </p>
                      <p className="font-body text-body-sm text-on-charcoal/80 leading-tight truncate">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionContainer>
        </div>
      </div>

      {/* How the Salvage Yard Works */}
      <section className="bg-surface border-b border-outline-variant py-gutter-xl">
        <SectionContainer className="flex flex-col gap-gutter-md">
          <div>
            <span className="font-label text-label-sm text-primary uppercase tracking-wider">
              Simple 3-Step Salvage Pull Process
            </span>
            <h2 className="font-headline text-headline-md text-on-surface mt-0.5">
              How Our Mower Junkyard Works
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="bg-surface-container-low border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm"
              >
                <span className="font-mono text-mono-sm font-bold text-primary bg-primary-container self-start px-2.5 py-0.5 rounded-sm">
                  STEP {item.step}
                </span>
                <h3 className="font-title text-title-md text-on-surface">
                  {item.title}
                </h3>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </SectionContainer>
      </section>

      {/* Active Donor Machines in the Yard */}
      <section ref={yardRef} className="py-gutter-xl lg:py-section-sm">
        <SectionContainer className="flex flex-col gap-gutter-xl">
          <div className="bg-surface border border-outline-variant rounded-md p-gutter-md flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
            <div>
              <span className="font-label text-label-sm text-primary uppercase">
                Active Salvage Yard Inventory
              </span>
              <h2 className="font-headline text-headline-md text-on-surface">
                Current Donor &amp; Parts Mowers ({filteredUnits.length})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              <select
                aria-label="Filter yard by brand"
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="pl-3 pr-9 py-2 bg-surface-container-low border border-outline-variant rounded font-label text-label-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value="all">All Brands</option>
                {brands.map(([slug, name]) => (
                  <option key={slug} value={slug}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter yard by equipment type"
                value={equipType}
                onChange={(e) => setEquipType(e.target.value)}
                className="pl-3 pr-9 py-2 bg-surface-container-low border border-outline-variant rounded font-label text-label-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
              >
                <option value="all">All Machine Types</option>
                <option value="Zero-Turn Mower">Zero-Turn Mowers</option>
                <option value="Riding Lawn Tractor">Riding Tractors</option>
                <option value="Walk-Behind Mower">Walk-Behind Mowers</option>
              </select>
            </div>
          </div>

          {filteredUnits.length === 0 ? (
            <div className="bg-surface border border-outline-variant rounded-md p-section-sm text-center flex flex-col items-center gap-gutter-md">
              <h3 className="font-headline text-headline-sm text-on-surface">
                {units.length === 0
                  ? "Fresh Donor Machines Are Being Logged Into the Yard"
                  : "No Listed Donor Machine Matches That Search"}
              </h3>
              <p className="font-body text-body-md text-on-surface-variant max-w-md">
                Not every mower on the yard is cataloged online yet. Submit your
                model and needed part below and we&apos;ll walk the rows for
                you.
              </p>
              <a
                href="#pull-request"
                className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
              >
                <span>Submit Part Pull Request</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-lg">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
                {paginatedItems.map((unit) => (
                <article
                  key={unit.id}
                  className="bg-surface border border-outline-variant rounded-md overflow-hidden flex flex-col hover:border-primary transition-colors"
                >
                  <div className="relative aspect-[16/10] bg-surface-container-low overflow-hidden border-b border-outline-variant">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={unit.imageUrl}
                      alt={`${unit.year} ${unit.brandName} ${unit.model} salvage donor mower`}
                      className="w-full h-full object-cover object-center"
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="px-2.5 py-1 bg-charcoal/90 text-accent font-mono text-xs font-semibold rounded-sm border border-secondary">
                        {unit.yardStockNumber}
                      </span>
                      <span className="px-2.5 py-1 bg-primary/90 text-on-primary font-label text-xs rounded-sm">
                        {unit.yardRow}
                      </span>
                    </div>
                  </div>

                  <div className="p-gutter-lg flex flex-col gap-gutter-md flex-1">
                    <div>
                      <div className="flex items-center justify-between gap-2 font-label text-label-sm text-primary uppercase">
                        <span>{unit.brandName}</span>
                        <span className="text-on-surface-variant">
                          {unit.equipmentType}
                        </span>
                      </div>
                      <h3 className="font-title text-title-md text-on-surface mt-1">
                        {unit.year} {unit.model}
                      </h3>
                      <p className="font-body text-body-sm text-on-surface-variant mt-1">
                        {unit.donorReason}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-gutter-xs p-gutter-sm bg-surface-container-low rounded border border-outline-variant font-body text-xs">
                      <div>
                        <span className="text-on-surface-variant block">
                          Deck Spec
                        </span>
                        <strong className="text-on-surface">
                          {unit.deckSize}
                        </strong>
                      </div>
                      <div>
                        <span className="text-on-surface-variant block">
                          Engine Status
                        </span>
                        <strong className="text-on-surface line-clamp-1">
                          {unit.engineInfo}
                        </strong>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="font-label text-label-sm text-on-surface uppercase">
                        Good Salvageable Parts Available:
                      </span>
                      <ul className="flex flex-wrap gap-1.5">
                        {unit.goodParts.map((part) => (
                          <li
                            key={part}
                            className="px-2 py-0.5 bg-primary-container text-on-primary-container rounded-sm font-body text-xs"
                          >
                            {part}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-gutter-sm mt-auto border-t border-outline-variant flex flex-col gap-gutter-sm">
                      {unit.wholeChassisPriceCents != null && (
                        <div className="flex items-baseline justify-between">
                          <span className="font-body text-body-sm text-on-surface-variant">
                            Whole Parts Mower (As-Is):
                          </span>
                          <span className="font-headline text-headline-sm text-on-surface tabular-nums">
                            {formatMoney(unit.wholeChassisPriceCents)}
                          </span>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => selectDonorForPull(unit)}
                        className={cn(
                          "w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded font-label text-label-md transition-colors",
                          donorStock === unit.yardStockNumber
                            ? "bg-accent text-on-accent"
                            : "bg-primary text-on-primary hover:bg-secondary"
                        )}
                      >
                        <Wrench className="w-4 h-4" aria-hidden="true" />
                        <span>
                          Request Part Pull ({unit.yardStockNumber})
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
              </div>
              <PaginationBar
                page={page}
                totalPages={totalPages}
                totalItems={totalItems}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
                pageSizeOptions={[12, 24, 36]}
                itemLabel="donor machines"
                scrollTargetRef={yardRef}
              />
            </div>
          )}

          {/* Junkyard Part Pull Request Desk */}
          <section
            id="pull-request"
            ref={formRef}
            className="bg-surface border border-outline-variant rounded-md overflow-hidden grid grid-cols-1 lg:grid-cols-12"
          >
            <div className="lg:col-span-5 bg-primary text-on-primary p-gutter-lg lg:p-gutter-xl flex flex-col justify-between gap-gutter-lg">
              <div className="flex flex-col gap-gutter-sm">
                <span className="font-label text-label-sm text-accent uppercase tracking-wider">
                  Salvage Parts Pull Desk
                </span>
                <h2 className="font-headline text-headline-md text-surface">
                  Request a Junkyard Part Pull or Donor Quote
                </h2>
                <p className="font-body text-body-md text-on-charcoal">
                  Need a specific deck bracket, hydro pump, wiring harness, seat
                  pan, or whole as-is parts mower? Send your machine details and
                  our yard technicians will inspect the part and quote you with
                  photos.
                </p>
              </div>

              <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-secondary font-body text-body-sm text-on-charcoal">
                <div className="flex items-center gap-gutter-sm">
                  <Phone className="w-4 h-4 text-accent shrink-0" />
                  <span>Yard Desk: {storeSettings.phone}</span>
                </div>
                <div className="flex items-center gap-gutter-sm">
                  <MapPin className="w-4 h-4 text-accent shrink-0" />
                  <span>{storeSettings.address}</span>
                </div>
                <div className="flex items-center gap-gutter-sm">
                  <Clock className="w-4 h-4 text-accent shrink-0" />
                  <span>{storeSettings.hours}</span>
                </div>
                <div className="flex items-center gap-gutter-sm text-accent">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Same-business-day yard availability confirmation</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 p-gutter-lg lg:p-gutter-xl">
              {submittedTicket ? (
                <div className="h-full flex flex-col justify-center items-start gap-gutter-md py-gutter-lg">
                  <div className="w-12 h-12 rounded-full bg-primary-container text-primary flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div>
                    <span className="font-mono text-mono-sm text-primary uppercase">
                      Yard Request Ticket · {submittedTicket}
                    </span>
                    <h3 className="font-headline text-headline-sm text-on-surface mt-1">
                      Junkyard Part Pull Request Logged
                    </h3>
                    <p className="font-body text-body-md text-on-surface-variant mt-2 max-w-lg">
                      Thank you, <strong>{requesterName}</strong>. Our salvage
                      yard team has received your request
                      {donorStock ? ` for donor unit ${donorStock}` : ""} and
                      will contact you at <strong>{requesterContact}</strong>{" "}
                      with availability, condition photos, and shipping or
                      pickup pricing.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedTicket(null);
                      setPartNeeded("");
                    }}
                    className="px-gutter-lg py-2.5 bg-primary text-on-primary rounded font-label text-label-md hover:bg-secondary"
                  >
                    Submit Another Yard Request
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handlePullSubmit}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md"
                >
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-on-surface">
                      Your Name *
                    </span>
                    <input
                      type="text"
                      required
                      value={requesterName}
                      onChange={(e) => setRequesterName(e.target.value)}
                      placeholder="Mike Henderson"
                      className="px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-on-surface">
                      Phone or Email *
                    </span>
                    <input
                      type="text"
                      required
                      value={requesterContact}
                      onChange={(e) => setRequesterContact(e.target.value)}
                      placeholder="+1 (573) 555-0192 or email@domain.com"
                      className="px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-on-surface">
                      Mower Brand
                    </span>
                    <input
                      type="text"
                      value={mowerBrand}
                      onChange={(e) => setMowerBrand(e.target.value)}
                      placeholder="e.g., Exmark, John Deere, Cub Cadet"
                      className="px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-on-surface">
                      Mower Model &amp; Deck Size
                    </span>
                    <input
                      type="text"
                      value={mowerModel}
                      onChange={(e) => setMowerModel(e.target.value)}
                      placeholder='e.g., Lazer Z 60" or RZT-54'
                      className="px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1 sm:col-span-2">
                    <span className="font-label text-label-sm text-on-surface">
                      Donor Yard Stock # (Optional)
                    </span>
                    <input
                      type="text"
                      value={donorStock}
                      onChange={(e) => setDonorStock(e.target.value)}
                      placeholder="e.g., JY-2041 (auto-filled when you click a donor card above)"
                      className="px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-mono text-mono-sm text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1 sm:col-span-2">
                    <span className="font-label text-label-sm text-on-surface">
                      Part(s) Needed or Whole Chassis Inquiry *
                    </span>
                    <textarea
                      required
                      rows={3}
                      value={partNeeded}
                      onChange={(e) => setPartNeeded(e.target.value)}
                      placeholder="Describe the part you need pulled (e.g. RH Hydro-Gear ZT-3400 transaxle, bare 60-inch deck shell, steering damper bracket, or quote for the whole donor machine)..."
                      className="px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded font-body text-body-md text-on-surface focus:bg-surface focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </label>

                  {pullError && (
                    <div
                      role="alert"
                      className="sm:col-span-2 p-gutter-sm bg-error-container text-on-error-container rounded font-body text-body-sm"
                    >
                      {pullError}
                    </div>
                  )}

                  <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-gutter-sm pt-1">
                    <p className="font-body text-xs text-on-surface-variant">
                      No obligation — we verify part condition before you pay.
                    </p>
                    <button
                      type="submit"
                      disabled={submittingPull}
                      className="inline-flex items-center gap-gutter-xs px-gutter-xl py-3 bg-primary text-on-primary font-label text-label-lg rounded hover:bg-secondary active:scale-[0.97] disabled:opacity-60 transition-[transform,background-color]"
                    >
                      <span>
                        {submittingPull ? "Logging Request..." : "Send Yard Pull Request"}
                      </span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </form>
              )}
            </div>
          </section>
        </SectionContainer>
      </section>
    </>
  );
}
