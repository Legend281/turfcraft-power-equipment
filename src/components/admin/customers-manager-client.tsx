"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Users,
  Loader2,
  CheckCircle2,
  X,
  Mail,
  Phone,
  Building2,
  ShoppingBag,
  DollarSign,
  Pencil,
  ExternalLink,
} from "lucide-react";
import { PaginationBar, usePagination } from "@/components/ui";
import { formatMoney } from "@/lib/utils";
import type { CustomerSegment } from "@/types/database";

export interface AdminCustomerOrderSummary {
  id: string;
  orderNumber: string;
  totalCents: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
}

export interface AdminCustomerRow {
  id: string;
  email: string;
  fullName: string | null;
  companyName: string | null;
  phone: string | null;
  segment: CustomerSegment;
  taxExempt: boolean;
  taxExemptCertificateId: string | null;
  net30LimitCents: number;
  isActive: boolean;
  createdAt: string;
  orderCount: number;
  totalSpentCents: number;
  recentOrders: AdminCustomerOrderSummary[];
}

interface CustomersManagerClientProps {
  initialCustomers: AdminCustomerRow[];
}

const SEGMENT_META: Record<
  CustomerSegment,
  { label: string; badgeClass: string }
> = {
  residential: {
    label: "Residential",
    badgeClass: "bg-surface-container text-on-surface-variant",
  },
  commercial_fleet: {
    label: "Commercial Fleet",
    badgeClass: "bg-primary-container/80 text-on-primary-container",
  },
  municipal: {
    label: "Municipal",
    badgeClass: "bg-amber-100 text-amber-900",
  },
};

function getInitials(name: string | null, email: string) {
  const source = name?.trim() || email;
  return source
    .split(/[\s@]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function CustomersManagerClient({
  initialCustomers,
}: CustomersManagerClientProps) {
  const router = useRouter();
  const [customers, setCustomers] = useState(initialCustomers);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<
    "all" | "buyers" | "residential" | "commercial_fleet" | "inactive"
  >("all");
  const [selected, setSelected] = useState<AdminCustomerRow | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const listTopRef = useRef<HTMLDivElement>(null);

  // Edit drawer state
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [segment, setSegment] = useState<CustomerSegment>("residential");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const openEditor = (c: AdminCustomerRow) => {
    setSelected(c);
    setFullName(c.fullName ?? "");
    setCompanyName(c.companyName ?? "");
    setPhone(c.phone ?? "");
    setSegment(c.segment);
    setIsActive(c.isActive);
    setError(null);
  };

  // KPI stats
  const totalCustomers = customers.length;
  const activeBuyersCount = customers.filter((c) => c.orderCount > 0).length;
  const commercialCount = customers.filter(
    (c) => c.segment === "commercial_fleet" || c.segment === "municipal"
  ).length;
  const totalSpentAllCents = customers.reduce(
    (sum, c) => sum + c.totalSpentCents,
    0
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => {
      if (filter === "buyers" && c.orderCount === 0) return false;
      if (filter === "inactive" && c.isActive) return false;
      if (
        (filter === "residential" || filter === "commercial_fleet") &&
        c.segment !== filter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        c.email.toLowerCase().includes(q) ||
        (c.fullName?.toLowerCase().includes(q) ?? false) ||
        (c.companyName?.toLowerCase().includes(q) ?? false) ||
        (c.phone?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [customers, query, filter]);

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
    resetPage,
  } = usePagination(filtered, 25);

  useEffect(() => {
    resetPage();
  }, [query, filter, resetPage]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/customers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: selected.id,
          fullName: fullName.trim() || null,
          companyName: companyName.trim() || null,
          phone: phone.trim() || null,
          segment,
          taxExempt: selected.taxExempt,
          taxExemptCertificateId: selected.taxExemptCertificateId,
          net30LimitCents: selected.net30LimitCents,
          isActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to update customer.");
        return;
      }

      setCustomers((prev) =>
        prev.map((c) =>
          c.id === selected.id
            ? {
                ...c,
                fullName: fullName.trim() || null,
                companyName: companyName.trim() || null,
                phone: phone.trim() || null,
                segment,
                isActive,
              }
            : c
        )
      );
      setSelected(null);
      showToast(`Saved customer profile for ${fullName.trim() || selected.email}.`);
      router.refresh();
    } catch {
      setError("Network error while saving customer.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Clean Page Header */}
      <div>
        <h1 className="font-headline text-[24px] font-bold tracking-[-0.02em] text-on-surface sm:text-[28px]">
          Customers
        </h1>
        <p className="mt-1 font-body text-[13.5px] text-on-surface-variant">
          Registered storefront buyers, contact details, and complete order history.
        </p>
      </div>

      {/* Feedback Toast */}
      {toast && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary-container px-4 py-2.5 font-body text-[13px] font-medium text-on-primary-container">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {toast}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Band 1: 4 Actionable KPI Tiles (2×2 Mobile Bento, 4-col Desktop) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            filter === "all"
              ? "border-primary/50 ring-1 ring-primary/15"
              : "border-outline-variant/90 hover:border-primary/35"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Total Customers
            </span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {totalCustomers}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Registered buyer accounts
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === "buyers" ? "all" : "buyers")}
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            filter === "buyers"
              ? "border-primary/50 ring-1 ring-primary/15"
              : "border-outline-variant/90 hover:border-primary/35"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Ordering Customers
            </span>
            <ShoppingBag className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {activeBuyersCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Have placed ≥ 1 order
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            setFilter(
              filter === "commercial_fleet" ? "all" : "commercial_fleet"
            )
          }
          className={`flex flex-col justify-between rounded-xl border bg-surface p-4 text-left shadow-[0_1px_2px_rgba(16,24,20,0.04)] transition-[border-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
            filter === "commercial_fleet"
              ? "border-primary/50 ring-1 ring-primary/15"
              : "border-outline-variant/90 hover:border-primary/35"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Commercial / Fleet
            </span>
            <Building2 className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {commercialCount}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Lawn crews &amp; fleet accounts
          </p>
        </button>

        <div className="flex flex-col justify-between rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:p-5">
          <div className="flex items-center justify-between">
            <span className="font-body text-[12.5px] font-medium text-on-surface-variant">
              Lifetime Spend
            </span>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-headline text-[26px] font-bold leading-none tabular-nums text-on-surface sm:text-[30px]">
            {formatMoney(totalSpentAllCents)}
          </p>
          <p className="mt-2 font-body text-[11.5px] text-on-surface-variant">
            Verified paid orders
          </p>
        </div>
      </div>

      {/* Band 2: Search & Filter Strip */}
      <div
        ref={listTopRef}
        className="flex flex-col justify-between gap-3 rounded-xl border border-outline-variant/90 bg-surface p-3.5 shadow-[0_1px_2px_rgba(16,24,20,0.04)] sm:flex-row sm:items-center"
      >
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, email, phone, or company..."
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-[13.5px] text-on-surface focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["all", "All"],
              ["buyers", "Has Orders"],
              ["residential", "Residential"],
              ["commercial_fleet", "Commercial"],
              ["inactive", "Inactive"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-1.5 font-body text-[12.5px] font-semibold transition-colors ${
                filter === key
                  ? "bg-charcoal text-white"
                  : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Band 3: Customer List (Zero-Scroll Mobile Cards + Desktop Table) */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-outline-variant/90 bg-surface px-6 py-16 text-center">
          <Users className="h-9 w-9 text-on-surface-variant/35" />
          <p className="mt-3 font-headline text-[16px] font-semibold text-on-surface">
            {customers.length === 0
              ? "No registered customers yet"
              : "No customers match your filter"}
          </p>
          <p className="mt-1 max-w-sm font-body text-[13px] text-on-surface-variant">
            {customers.length === 0
              ? "Customers automatically appear here as soon as they create an account or check out on your website."
              : "Try clearing your search or switching buyer filters."}
          </p>
          {(query || filter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
              className="mt-4 rounded-lg border border-outline-variant px-3.5 py-2 font-body text-[12.5px] font-semibold text-primary hover:bg-surface-container"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile Customer Cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {paginatedItems.map((c) => {
              const seg = SEGMENT_META[c.segment];
              return (
                <div
                  key={c.id}
                  className="flex flex-col gap-3 rounded-xl border border-outline-variant/90 bg-surface p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04)]"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-container font-headline text-[13px] font-bold text-on-primary-container">
                      {getInitials(c.fullName, c.email)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-body text-[14.5px] font-semibold text-on-surface">
                          {c.fullName || "Unnamed Customer"}
                        </p>
                        <span
                          className={`shrink-0 rounded-md px-2 py-0.5 font-body text-[10.5px] font-semibold ${seg.badgeClass}`}
                        >
                          {seg.label}
                        </span>
                      </div>
                      <p className="truncate font-body text-[12px] text-on-surface-variant">
                        {c.email}
                      </p>
                      {(c.companyName || c.phone) && (
                        <p className="mt-0.5 font-body text-[12px] text-on-surface-variant">
                          {[c.companyName, c.phone].filter(Boolean).join(" · ")}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-outline-variant/70 pt-3">
                    <div className="font-mono text-[12px] text-on-surface-variant">
                      <strong className="text-on-surface">
                        {formatMoney(c.totalSpentCents)}
                      </strong>{" "}
                      · {c.orderCount} {c.orderCount === 1 ? "order" : "orders"}
                    </div>
                    <button
                      type="button"
                      onClick={() => openEditor(c)}
                      className="inline-flex items-center gap-1 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12px] font-semibold text-on-surface hover:border-primary hover:text-primary"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Crisp Table */}
          <div className="hidden overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left font-body text-[13.5px]">
                <thead className="border-b border-outline-variant/80 bg-surface-container-low/70 text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Contact &amp; Company</th>
                    <th className="px-4 py-3">Buyer Type</th>
                    <th className="px-4 py-3 text-right">Orders</th>
                    <th className="px-4 py-3 text-right">Total Spent</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/70">
                  {paginatedItems.map((c) => {
                    const seg = SEGMENT_META[c.segment];
                    return (
                      <tr
                        key={c.id}
                        className="transition-colors hover:bg-surface-container-low/60"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container font-headline text-[12px] font-bold text-on-primary-container">
                              {getInitials(c.fullName, c.email)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-on-surface">
                                  {c.fullName || "Unnamed Customer"}
                                </span>
                                {!c.isActive && (
                                  <span className="rounded bg-error-container px-1.5 py-0.5 font-body text-[10px] font-semibold text-error">
                                    Inactive
                                  </span>
                                )}
                              </div>
                              <div className="font-body text-[12px] text-on-surface-variant">
                                {c.email}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-[12.5px] text-on-surface-variant">
                          <div>{c.companyName || "—"}</div>
                          {c.phone && (
                            <div className="font-mono text-[11.5px]">
                              {c.phone}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-md px-2 py-0.5 font-body text-[11.5px] font-semibold ${seg.badgeClass}`}
                          >
                            {seg.label}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-right font-mono tabular-nums text-on-surface">
                          {c.orderCount}
                        </td>

                        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-on-surface">
                          {formatMoney(c.totalSpentCents)}
                        </td>

                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openEditor(c)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12.5px] font-semibold text-on-surface hover:border-primary hover:text-primary"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            View / Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-outline-variant/90 bg-surface px-4 py-3 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
            <PaginationBar
              page={page}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[25, 50, 100]}
              itemLabel="customers"
              scrollTargetRef={listTopRef}
              alwaysShow
            />
          </div>
        </>
      )}

      {/* Slide-Over Customer Profile & Order History Drawer */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-charcoal/65 backdrop-blur-xs"
          onClick={() => setSelected(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-lg flex-col bg-surface shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-outline-variant/80 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-container font-headline text-[14px] font-bold text-on-primary-container">
                  {getInitials(selected.fullName, selected.email)}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate font-headline text-[17px] font-bold text-on-surface">
                    {selected.fullName || "Unnamed Customer"}
                  </h2>
                  <p className="truncate font-body text-[12.5px] text-on-surface-variant">
                    {selected.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close drawer"
                className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Quick Contact & Spend Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-outline-variant/80 bg-surface-container-low/70 p-3.5">
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`mailto:${selected.email}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12px] font-semibold text-on-surface hover:border-primary hover:text-primary"
                  >
                    <Mail className="h-3.5 w-3.5 text-primary" />
                    Email
                  </a>
                  {selected.phone && (
                    <a
                      href={`tel:${selected.phone}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-3 py-1.5 font-body text-[12px] font-semibold text-on-surface hover:border-primary hover:text-primary"
                    >
                      <Phone className="h-3.5 w-3.5 text-primary" />
                      Call
                    </a>
                  )}
                </div>
                <div className="text-right font-mono text-[12px]">
                  <span className="block font-bold text-on-surface">
                    {formatMoney(selected.totalSpentCents)}
                  </span>
                  <span className="text-on-surface-variant">
                    {selected.orderCount}{" "}
                    {selected.orderCount === 1 ? "order" : "orders"}
                  </span>
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-error/30 bg-error-container px-4 py-3 font-body text-[12.5px] text-on-error-container">
                  {error}
                </div>
              )}

              {/* Editable Profile Details */}
              <div className="space-y-3.5">
                <h3 className="font-headline text-[14.5px] font-semibold text-on-surface">
                  Contact &amp; Account Details
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-body text-[12px] font-semibold text-on-surface">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-lg border border-outline-variant px-3 py-2 font-body text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-body text-[12px] font-semibold text-on-surface">
                      Phone
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (573) 555-0199"
                      className="w-full rounded-lg border border-outline-variant px-3 py-2 font-mono text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-body text-[12px] font-semibold text-on-surface">
                      Company / Crew Name
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-lg border border-outline-variant px-3 py-2 font-body text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-body text-[12px] font-semibold text-on-surface">
                      Buyer Type
                    </label>
                    <select
                      value={segment}
                      onChange={(e) =>
                        setSegment(e.target.value as CustomerSegment)
                      }
                      className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 font-body text-[13.5px]"
                    >
                      <option value="residential">Residential Homeowner</option>
                      <option value="commercial_fleet">
                        Commercial Lawn Fleet
                      </option>
                      <option value="municipal">Municipal / School</option>
                    </select>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 pt-1 font-body text-[13px] font-medium text-on-surface">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded border-outline text-primary"
                  />
                  Account Active (can sign in &amp; place orders)
                </label>
              </div>

              {/* Customer's Recent Orders */}
              <div className="space-y-2.5 border-t border-outline-variant/80 pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-headline text-[14.5px] font-semibold text-on-surface">
                    Order History ({selected.orderCount})
                  </h3>
                  {selected.orderCount > 0 && (
                    <Link
                      href={`/admin/orders?q=${encodeURIComponent(selected.email)}`}
                      className="inline-flex items-center gap-1 font-body text-[12px] font-semibold text-primary hover:underline"
                    >
                      Open in Orders
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>

                {selected.recentOrders.length === 0 ? (
                  <p className="rounded-lg bg-surface-container-low px-3.5 py-3 font-body text-[12.5px] text-on-surface-variant">
                    This customer hasn&apos;t placed an order yet.
                  </p>
                ) : (
                  <div className="divide-y divide-outline-variant/70 rounded-xl border border-outline-variant/80 bg-surface-container-low/50">
                    {selected.recentOrders.map((o) => (
                      <div
                        key={o.id}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5"
                      >
                        <div>
                          <span className="font-mono text-[12.5px] font-semibold text-primary">
                            #{o.orderNumber}
                          </span>
                          <span className="ml-2 font-body text-[11.5px] text-on-surface-variant">
                            {new Date(o.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-surface px-2 py-0.5 font-body text-[11px] font-semibold capitalize text-on-surface-variant">
                            {o.status}
                          </span>
                          <span className="font-mono text-[12.5px] font-bold tabular-nums text-on-surface">
                            {formatMoney(o.totalCents)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Sticky Drawer Footer */}
            <div className="flex items-center justify-end gap-2 border-t border-outline-variant/80 bg-surface px-5 py-3.5">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-outline-variant px-4 py-2 font-body text-[13px] font-semibold text-on-surface hover:bg-surface-container"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2 font-body text-[13px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] hover:bg-secondary active:scale-[0.97] disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Customer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
