"use client";

import { useState, useMemo, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, Shield, Users, Loader2, CheckCircle2, X } from "lucide-react";
import { formatMoney } from "@/lib/utils";
import type { CustomerSegment } from "@/types/database";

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
  roleIds: string[];
}

export interface AdminRoleOption {
  id: string;
  slug: string;
  name: string;
  description: string | null;
}

interface CustomersManagerClientProps {
  initialCustomers: AdminCustomerRow[];
  roles: AdminRoleOption[];
  canManageRoles: boolean;
}

export function CustomersManagerClient({
  initialCustomers,
  roles,
  canManageRoles,
}: CustomersManagerClientProps) {
  const router = useRouter();
  const [customers, setCustomers] = useState(initialCustomers);
  const [query, setQuery] = useState("");
  const [segmentFilter, setSegmentFilter] = useState("all");
  const [selected, setSelected] = useState<AdminCustomerRow | null>(null);

  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [segment, setSegment] = useState<CustomerSegment>("residential");
  const [taxExempt, setTaxExempt] = useState(false);
  const [taxCertId, setTaxCertId] = useState("");
  const [net30Dollars, setNet30Dollars] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const openEditor = (c: AdminCustomerRow) => {
    setSelected(c);
    setFullName(c.fullName ?? "");
    setCompanyName(c.companyName ?? "");
    setPhone(c.phone ?? "");
    setSegment(c.segment);
    setTaxExempt(c.taxExempt);
    setTaxCertId(c.taxExemptCertificateId ?? "");
    setNet30Dollars((c.net30LimitCents / 100).toFixed(2));
    setIsActive(c.isActive);
    setSelectedRoleIds(c.roleIds);
    setError(null);
    setNotice(null);
  };

  const roleNameById = useMemo(
    () => new Map(roles.map((r) => [r.id, r.name])),
    [roles]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => {
      if (segmentFilter === "staff" && c.roleIds.length === 0) return false;
      if (
        segmentFilter !== "all" &&
        segmentFilter !== "staff" &&
        c.segment !== segmentFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        c.email.toLowerCase().includes(q) ||
        (c.fullName?.toLowerCase().includes(q) ?? false) ||
        (c.companyName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [customers, query, segmentFilter]);

  const toggleRole = (roleId: string) => {
    setSelectedRoleIds((prev) =>
      prev.includes(roleId)
        ? prev.filter((id) => id !== roleId)
        : [...prev, roleId]
    );
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const profileRes = await fetch("/api/admin/customers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: selected.id,
          fullName: fullName.trim() || null,
          companyName: companyName.trim() || null,
          phone: phone.trim() || null,
          segment,
          taxExempt,
          taxExemptCertificateId: taxCertId.trim() || null,
          net30LimitCents: Math.round((Number(net30Dollars) || 0) * 100),
          isActive,
        }),
      });
      const profileJson = await profileRes.json();
      if (!profileRes.ok) {
        setError(profileJson.error ?? "Failed to update customer profile.");
        return;
      }

      if (canManageRoles) {
        const roleRes = await fetch("/api/admin/customers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: selected.id,
            roleIds: selectedRoleIds,
          }),
        });
        const roleJson = await roleRes.json();
        if (!roleRes.ok) {
          setError(roleJson.error ?? "Profile saved, but role update failed.");
          return;
        }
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
                taxExempt,
                taxExemptCertificateId: taxCertId.trim() || null,
                net30LimitCents: Math.round((Number(net30Dollars) || 0) * 100),
                isActive,
                roleIds: canManageRoles ? selectedRoleIds : c.roleIds,
              }
            : c
        )
      );
      setNotice("Customer account and permissions updated.");
      router.refresh();
    } catch {
      setError("Network error while saving customer.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <span className="font-label text-label-sm uppercase tracking-wider text-primary">
          Accounts, Commercial Fleet &amp; RBAC Staff Roles
        </span>
        <h1 className="mt-0.5 font-headline text-headline-lg text-on-surface">
          Customers &amp; Staff Permissions ({filtered.length})
        </h1>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded border border-outline-variant bg-surface p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by customer email, name, or company..."
            className="w-full rounded border border-outline-variant bg-surface-container-low py-2 pl-9 pr-3 font-body text-body-md"
          />
        </div>
        <select
          aria-label="Filter by segment"
          value={segmentFilter}
          onChange={(e) => setSegmentFilter(e.target.value)}
          className="rounded border border-outline-variant px-3 py-2 font-body text-body-sm"
        >
          <option value="all">All Accounts</option>
          <option value="residential">Residential</option>
          <option value="commercial_fleet">Commercial Fleet</option>
          <option value="municipal">Municipal</option>
          <option value="staff">Staff / Admins Only</option>
        </select>
      </div>

      {/* Customers Table */}
      <div className="overflow-hidden rounded border border-outline-variant bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body text-body-sm">
            <thead className="border-b border-outline-variant bg-surface-container-low font-label text-[11px] uppercase text-on-surface-variant">
              <tr>
                <th className="px-4 py-3">Customer / Company</th>
                <th className="px-4 py-3">Segment &amp; Tax</th>
                <th className="px-4 py-3">Staff Roles</th>
                <th className="px-4 py-3 text-right">Orders</th>
                <th className="px-4 py-3 text-right">Total Spent</th>
                <th className="px-4 py-3 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-on-surface-variant"
                  >
                    No customer accounts found yet.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-surface-container-low">
                    <td className="px-4 py-3">
                      <div className="font-title text-title-sm text-on-surface">
                        {c.fullName || c.email}
                      </div>
                      <div className="text-[12px] text-on-surface-variant">
                        {c.email}
                        {c.companyName ? ` · ${c.companyName}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-surface-container px-2 py-0.5 font-label text-[11px] uppercase">
                        {c.segment.replace(/_/g, " ")}
                      </span>
                      {c.taxExempt && (
                        <span className="ml-1.5 rounded bg-primary-container px-2 py-0.5 font-label text-[11px] uppercase text-on-primary-container">
                          Tax Exempt
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {c.roleIds.length === 0 ? (
                        <span className="text-on-surface-variant">Customer</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {c.roleIds.map((rid) => (
                            <span
                              key={rid}
                              className="inline-flex items-center gap-1 rounded bg-charcoal px-2 py-0.5 font-label text-[11px] text-accent"
                            >
                              <Shield className="h-3 w-3" />
                              {roleNameById.get(rid) ?? "Staff"}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {c.orderCount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatMoney(c.totalSpentCents)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEditor(c)}
                        className="inline-flex items-center gap-1.5 rounded border border-outline-variant px-3 py-1.5 font-label text-label-sm hover:border-primary hover:text-primary"
                      >
                        <Users className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-charcoal/70 backdrop-blur-xs">
          <form
            onSubmit={handleSave}
            className="flex h-full w-full max-w-lg flex-col gap-4 overflow-y-auto bg-surface p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-outline-variant pb-4">
              <div>
                <h2 className="font-headline text-headline-sm text-on-surface">
                  {selected.fullName || selected.email}
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {selected.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded border border-outline-variant p-1.5"
                aria-label="Close drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="rounded bg-error-container px-3 py-2 font-body text-body-sm text-on-error-container">
                {error}
              </div>
            )}
            {notice && (
              <div className="flex items-center gap-2 rounded bg-primary-container px-3 py-2 font-body text-body-sm text-on-primary-container">
                <CheckCircle2 className="h-4 w-4" />
                {notice}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-label text-label-sm">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-label text-label-sm">
                  Phone
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-label text-label-sm">
                  Company / Fleet Name
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-label text-label-sm">
                  Customer Segment
                </label>
                <select
                  value={segment}
                  onChange={(e) =>
                    setSegment(e.target.value as CustomerSegment)
                  }
                  className="w-full rounded border border-outline-variant px-3 py-2 text-body-sm"
                >
                  <option value="residential">Residential</option>
                  <option value="commercial_fleet">Commercial Fleet</option>
                  <option value="municipal">Municipal / Grounds</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-label text-label-sm">
                  Net-30 Credit Limit ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={net30Dollars}
                  onChange={(e) => setNet30Dollars(e.target.value)}
                  className="w-full rounded border border-outline-variant px-3 py-2 font-mono text-mono-sm"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded border border-outline-variant bg-surface-container-low p-3">
              <label className="flex items-center gap-2 font-body text-body-sm">
                <input
                  type="checkbox"
                  checked={taxExempt}
                  onChange={(e) => setTaxExempt(e.target.checked)}
                  className="rounded border-outline text-primary"
                />
                Verified Tax-Exempt Fleet Account ($0 sales tax at checkout)
              </label>
              {taxExempt && (
                <input
                  type="text"
                  placeholder="Tax Exempt Certificate ID"
                  value={taxCertId}
                  onChange={(e) => setTaxCertId(e.target.value)}
                  className="rounded border border-outline-variant bg-surface px-3 py-1.5 font-mono text-mono-sm"
                />
              )}
              <label className="flex items-center gap-2 font-body text-body-sm">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-outline text-primary"
                />
                Account Active
              </label>
            </div>

            {canManageRoles && (
              <div className="flex flex-col gap-2 border-t border-outline-variant pt-4">
                <div className="flex items-center gap-1.5 font-label text-label-sm uppercase text-primary">
                  <Shield className="h-4 w-4" />
                  Admin Dashboard Role Assignment (RBAC)
                </div>
                <p className="font-body text-[12px] text-on-surface-variant">
                  Leave all unchecked for a normal storefront customer.
                </p>
                <div className="flex flex-col gap-2">
                  {roles.map((r) => (
                    <label
                      key={r.id}
                      className="flex cursor-pointer items-start gap-2.5 rounded border border-outline-variant p-2.5 hover:bg-surface-container-low"
                    >
                      <input
                        type="checkbox"
                        checked={selectedRoleIds.includes(r.id)}
                        onChange={() => toggleRole(r.id)}
                        className="mt-0.5 rounded border-outline text-primary"
                      />
                      <div>
                        <span className="block font-title text-title-sm text-on-surface">
                          {r.name}
                        </span>
                        {r.description && (
                          <span className="font-body text-[12px] text-on-surface-variant">
                            {r.description}
                          </span>
                        )}
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded bg-primary px-4 py-2.5 font-label text-label-md text-on-primary hover:bg-secondary disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Account &amp; Roles
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
