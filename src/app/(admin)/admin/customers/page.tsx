import {
  getAdminDb,
  requireAdminPage,
  sessionHasPermission,
} from "@/lib/admin/server";
import {
  CustomersManagerClient,
  type AdminCustomerRow,
} from "@/components/admin/customers-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const session = await requireAdminPage("customers.read");
  const { db } = await getAdminDb();
  if (!db) return null;

  const [profilesRes, ordersRes, rolesRes, userRolesRes] = await Promise.all([
    db
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),
    db
      .from("orders")
      .select("user_id, total_cents, payment_status"),
    db.from("roles").select("id, slug, name, description").order("name"),
    db.from("user_roles").select("user_id, role_id"),
  ]);

  const statsByUser = new Map<string, { count: number; spent: number }>();
  for (const o of ordersRes.data ?? []) {
    if (!o.user_id) continue;
    const prev = statsByUser.get(o.user_id) ?? { count: 0, spent: 0 };
    prev.count += 1;
    if (o.payment_status === "paid") prev.spent += o.total_cents;
    statsByUser.set(o.user_id, prev);
  }

  const rolesByUser = new Map<string, string[]>();
  for (const ur of userRolesRes.data ?? []) {
    const arr = rolesByUser.get(ur.user_id) ?? [];
    arr.push(ur.role_id);
    rolesByUser.set(ur.user_id, arr);
  }

  const rows: AdminCustomerRow[] = (profilesRes.data ?? []).map((p) => {
    const st = statsByUser.get(p.id);
    return {
      id: p.id,
      email: p.email,
      fullName: p.full_name,
      companyName: p.company_name,
      phone: p.phone,
      segment: p.segment,
      taxExempt: p.tax_exempt,
      taxExemptCertificateId: p.tax_exempt_certificate_id,
      net30LimitCents: p.net30_limit_cents,
      isActive: p.is_active,
      createdAt: p.created_at,
      orderCount: st?.count ?? 0,
      totalSpentCents: st?.spent ?? 0,
      roleIds: rolesByUser.get(p.id) ?? [],
    };
  });

  return (
    <CustomersManagerClient
      initialCustomers={rows}
      roles={rolesRes.data ?? []}
      canManageRoles={sessionHasPermission(session, "roles.manage")}
    />
  );
}
