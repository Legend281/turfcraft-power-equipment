import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import {
  CustomersManagerClient,
  type AdminCustomerOrderSummary,
  type AdminCustomerRow,
} from "@/components/admin/customers-manager-client";

export const dynamic = "force-dynamic";

async function fetchAllBatched<T>(
  fetchBatch: (from: number, to: number) => PromiseLike<{ data: T[] | null }>,
  batchSize = 1000,
  maxRows = 10000
): Promise<T[]> {
  const all: T[] = [];
  for (let offset = 0; offset < maxRows; offset += batchSize) {
    const { data } = await fetchBatch(offset, offset + batchSize - 1);
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < batchSize) break;
  }
  return all;
}

export default async function AdminCustomersPage() {
  await requireAdminPage("customers.read");
  const { db } = await getAdminDb();
  if (!db) return null;

  const [profilesData, ordersData, adminRolesRes] = await Promise.all([
    fetchAllBatched((from, to) =>
      db
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false })
        .range(from, to)
    ),
    fetchAllBatched((from, to) =>
      db
        .from("orders")
        .select(
          "id, user_id, order_number, total_cents, fulfillment_status, payment_status, created_at"
        )
        .order("created_at", { ascending: false })
        .range(from, to)
    ),
    db.from("user_roles").select("user_id"),
  ]);

  // Exclude internal admin accounts so this directory stays focused on real storefront buyers
  const adminUserIds = new Set(
    (adminRolesRes.data ?? []).map((ur) => ur.user_id)
  );

  const statsByUser = new Map<
    string,
    { count: number; spent: number; recentOrders: AdminCustomerOrderSummary[] }
  >();
  for (const o of ordersData) {
    if (!o.user_id) continue;
    const prev = statsByUser.get(o.user_id) ?? {
      count: 0,
      spent: 0,
      recentOrders: [],
    };
    prev.count += 1;
    if (o.payment_status === "paid") prev.spent += o.total_cents;
    if (prev.recentOrders.length < 10) {
      prev.recentOrders.push({
        id: o.id,
        orderNumber: o.order_number,
        totalCents: o.total_cents,
        status: o.fulfillment_status,
        paymentStatus: o.payment_status,
        createdAt: o.created_at,
      });
    }
    statsByUser.set(o.user_id, prev);
  }

  const rows: AdminCustomerRow[] = profilesData
    .filter((p) => !adminUserIds.has(p.id))
    .map((p) => {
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
        recentOrders: st?.recentOrders ?? [],
      };
    });

  return <CustomersManagerClient initialCustomers={rows} />;
}
