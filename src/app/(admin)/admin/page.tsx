import Link from "next/link";
import {
  DollarSign,
  ShoppingBag,
  AlertTriangle,
  Users,
  ArrowUpRight,
  PackagePlus,
  Upload,
  Inbox,
  Wrench,
  Activity,
} from "lucide-react";
import { getAdminDb } from "@/lib/admin/server";
import { formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const { db } = await getAdminDb();

  if (!db) {
    return (
      <div className="rounded border border-outline-variant bg-surface p-8 text-center">
        <p className="font-body text-body-md text-on-surface-variant">
          Database connection unavailable.
        </p>
      </div>
    );
  }

  const [
    ordersRes,
    productsRes,
    customersRes,
    inventoryRes,
    categoriesRes,
    pullReqsRes,
    inquiriesRes,
    auditRes,
  ] = await Promise.all([
    db
      .from("orders")
      .select(
        "id, order_number, customer_name, customer_email, total_cents, payment_status, fulfillment_status, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(50),
    db
      .from("products")
      .select("id, sku, mpn, name, slug, category_id, condition, status, price_cents"),
    db.from("profiles").select("id", { count: "exact", head: true }),
    db
      .from("inventory")
      .select("product_id, quantity_on_hand, reorder_point, warehouse_bin, track_inventory"),
    db.from("categories").select("id, name, slug").eq("is_active", true),
    db
      .from("junkyard_pull_requests")
      .select("id, ticket_code, requester_name, part_needed, status, created_at")
      .in("status", ["new", "reviewing"])
      .order("created_at", { ascending: false })
      .limit(5),
    db
      .from("contact_inquiries")
      .select("id, full_name, topic, status, created_at")
      .eq("status", "new")
      .order("created_at", { ascending: false })
      .limit(5),
    db
      .from("audit_logs")
      .select("id, action, entity_type, entity_id, created_at")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const orders = ordersRes.data ?? [];
  const products = productsRes.data ?? [];
  const inventory = inventoryRes.data ?? [];
  const categories = categoriesRes.data ?? [];
  const openPulls = pullReqsRes.data ?? [];
  const openInquiries = inquiriesRes.data ?? [];
  const audits = auditRes.data ?? [];

  const paidOrders = orders.filter((o) => o.payment_status === "paid");
  const grossRevenueCents = paidOrders.reduce((sum, o) => sum + o.total_cents, 0);
  const pendingFulfillmentCount = orders.filter((o) =>
    ["pending", "processing", "pdi_pending", "ready_to_pack"].includes(
      o.fulfillment_status
    )
  ).length;

  const publishedProductsCount = products.filter(
    (p) => p.status === "published"
  ).length;

  const productById = new Map(products.map((p) => [p.id, p]));
  const lowStockRows = inventory
    .filter(
      (inv) => inv.track_inventory && inv.quantity_on_hand <= inv.reorder_point
    )
    .map((inv) => ({
      ...inv,
      product: productById.get(inv.product_id) ?? null,
    }))
    .filter((r) => r.product !== null)
    .sort((a, b) => a.quantity_on_hand - b.quantity_on_hand);

  // Real catalog breakdown by category
  const invQtyByProduct = new Map(
    inventory.map((i) => [i.product_id, i.quantity_on_hand])
  );
  const categoryStats = categories
    .map((cat) => {
      const catProducts = products.filter((p) => p.category_id === cat.id);
      const stockUnits = catProducts.reduce(
        (sum, p) => sum + (invQtyByProduct.get(p.id) ?? 0),
        0
      );
      return {
        id: cat.id,
        name: cat.name,
        skuCount: catProducts.length,
        stockUnits,
      };
    })
    .filter((c) => c.skuCount > 0)
    .sort((a, b) => b.skuCount - a.skuCount)
    .slice(0, 6);

  const maxSkuCount = Math.max(1, ...categoryStats.map((c) => c.skuCount));

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="font-label text-label-sm uppercase tracking-wider text-primary">
            TurfCraft Power Equipment · Live Database Telemetry
          </span>
          <h1 className="mt-0.5 font-headline text-headline-lg text-on-surface">
            Operations &amp; Catalog Overview
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-1.5 rounded bg-primary px-4 py-2 font-label text-label-md text-on-primary transition-colors hover:bg-secondary"
          >
            <PackagePlus className="h-4 w-4" />
            Add Product
          </Link>
          <Link
            href="/admin/products/import"
            className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface px-4 py-2 font-label text-label-md text-on-surface transition-colors hover:bg-surface-container"
          >
            <Upload className="h-4 w-4" />
            CSV Import
          </Link>
        </div>
      </div>

      {/* 4 Live KPI Summary Cards */}
      <section
        aria-label="Key Performance Metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="flex flex-col gap-1.5 rounded border border-outline-variant bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm uppercase text-on-surface-variant">
              Paid Revenue
            </span>
            <DollarSign className="h-4 w-4 text-primary" />
          </div>
          <span className="font-headline text-headline-lg tabular-nums text-on-surface">
            {formatMoney(grossRevenueCents)}
          </span>
          <span className="font-body text-body-sm text-on-surface-variant">
            {paidOrders.length} verified paid{" "}
            {paidOrders.length === 1 ? "order" : "orders"}
          </span>
        </div>

        <div className="flex flex-col gap-1.5 rounded border border-outline-variant bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm uppercase text-on-surface-variant">
              Total Orders
            </span>
            <ShoppingBag className="h-4 w-4 text-primary" />
          </div>
          <span className="font-headline text-headline-lg tabular-nums text-on-surface">
            {orders.length}
          </span>
          <span className="font-body text-body-sm text-on-surface-variant">
            {pendingFulfillmentCount} awaiting pack or freight dispatch
          </span>
        </div>

        <div className="flex flex-col gap-1.5 rounded border border-outline-variant bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm uppercase text-on-surface-variant">
              Low-Stock Alerts
            </span>
            <AlertTriangle
              className={`h-4 w-4 ${
                lowStockRows.length > 0 ? "text-warning" : "text-success"
              }`}
            />
          </div>
          <span className="font-headline text-headline-lg tabular-nums text-on-surface">
            {lowStockRows.length}
          </span>
          <span className="font-body text-body-sm text-on-surface-variant">
            {publishedProductsCount} of {products.length} catalog SKUs published
          </span>
        </div>

        <div className="flex flex-col gap-1.5 rounded border border-outline-variant bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm uppercase text-on-surface-variant">
              Customers &amp; Service Desk
            </span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <span className="font-headline text-headline-lg tabular-nums text-on-surface">
            {customersRes.count ?? 0}
          </span>
          <span className="font-body text-body-sm text-on-surface-variant">
            {openPulls.length + openInquiries.length} open pull requests &amp;
            inquiries
          </span>
        </div>
      </section>

      {/* Catalog Category Distribution + Service Desk Queue */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="flex flex-col gap-5 rounded border border-outline-variant bg-surface p-6 xl:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Active Catalog by Category
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Live SKU count and warehouse stock depth across populated
                departments
              </p>
            </div>
            <Link
              href="/admin/taxonomy"
              className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline"
            >
              Manage Taxonomy
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {categoryStats.length === 0 ? (
            <p className="py-10 text-center font-body text-body-md text-on-surface-variant">
              No categorized products found yet.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {categoryStats.map((cat) => {
                const widthPct = Math.max(
                  10,
                  Math.round((cat.skuCount / maxSkuCount) * 100)
                );
                return (
                  <div key={cat.id} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-body-sm">
                      <span className="font-title text-title-sm text-on-surface">
                        {cat.name}
                      </span>
                      <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
                        {cat.skuCount} {cat.skuCount === 1 ? "SKU" : "SKUs"} ·{" "}
                        {cat.stockUnits} units on hand
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Service Desk & Junkyard Queue */}
        <div className="flex flex-col gap-4 rounded border border-outline-variant bg-surface p-6 xl:col-span-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Inbox className="h-4 w-4 text-primary" />
              <h2 className="font-headline text-headline-sm text-on-surface">
                Open Service Desk
              </h2>
            </div>
            <Link
              href="/admin/inquiries"
              className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline"
            >
              Open Queue
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {openPulls.length === 0 && openInquiries.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded border border-dashed border-outline-variant bg-surface-container-low p-8 text-center">
              <Wrench className="mb-2 h-6 w-6 text-on-surface-variant/60" />
              <p className="font-title text-title-sm text-on-surface">
                Inbox Clear
              </p>
              <p className="mt-1 font-body text-body-sm text-on-surface-variant">
                New customer inquiries and junkyard part pull requests will
                appear here in real time.
              </p>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-outline-variant">
              {openPulls.map((pull) => (
                <div key={pull.id} className="flex items-start justify-between gap-3 py-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 font-mono text-mono-sm text-primary">
                      {pull.ticket_code}
                    </span>
                    <p className="font-title text-title-sm text-on-surface">
                      {pull.requester_name}
                    </p>
                    <p className="line-clamp-1 font-body text-body-sm text-on-surface-variant">
                      {pull.part_needed}
                    </p>
                  </div>
                  <span className="shrink-0 rounded bg-accent-container px-2 py-0.5 font-label text-[11px] uppercase text-on-accent-container">
                    Pull · {pull.status}
                  </span>
                </div>
              ))}
              {openInquiries.map((inq) => (
                <div key={inq.id} className="flex items-start justify-between gap-3 py-3">
                  <div>
                    <p className="font-title text-title-sm text-on-surface">
                      {inq.full_name}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {inq.topic}
                    </p>
                  </div>
                  <span className="shrink-0 rounded bg-primary-container px-2 py-0.5 font-label text-[11px] uppercase text-on-primary-container">
                    Counter
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Low Stock Alerts + Recent Orders */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Recent Orders */}
        <div className="flex flex-col gap-4 rounded border border-outline-variant bg-surface p-6 xl:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Recent Orders
            </h2>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline"
            >
              All Orders
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="rounded border border-dashed border-outline-variant bg-surface-container-low p-8 text-center">
              <p className="font-title text-title-sm text-on-surface">
                No Orders Yet
              </p>
              <p className="mt-1 font-body text-body-sm text-on-surface-variant">
                Live storefront checkout orders will stream here automatically
                with separate payment and fulfillment statuses.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-outline-variant font-label text-[11px] uppercase tracking-wider text-on-surface-variant">
                    <th className="pb-2.5 pr-4">Order #</th>
                    <th className="pb-2.5 pr-4">Customer</th>
                    <th className="pb-2.5 pr-4">Payment</th>
                    <th className="pb-2.5 pr-4">Fulfillment</th>
                    <th className="pb-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant font-body text-body-sm">
                  {orders.slice(0, 8).map((order) => (
                    <tr key={order.id} className="hover:bg-surface-container-low">
                      <td className="py-3 pr-4 font-mono text-mono-sm text-primary">
                        {order.order_number}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-title text-title-sm text-on-surface">
                          {order.customer_name}
                        </div>
                        <div className="text-on-surface-variant">
                          {order.customer_email}
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <span className="rounded bg-surface-container px-2 py-0.5 font-label text-[11px] uppercase text-on-surface">
                          {order.payment_status}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <span className="rounded bg-primary-container px-2 py-0.5 font-label text-[11px] uppercase text-on-primary-container">
                          {order.fulfillment_status.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="py-3 text-right font-mono text-mono-sm tabular-nums text-on-surface">
                        {formatMoney(order.total_cents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Low Stock Alert Panel */}
        <div className="flex flex-col gap-4 rounded border border-outline-variant bg-surface p-6 xl:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Low-Stock Watchlist
            </h2>
            <Link
              href="/admin/inventory"
              className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline"
            >
              Manage Stock
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {lowStockRows.length === 0 ? (
            <div className="rounded border border-outline-variant bg-surface-container-low p-6 text-center">
              <p className="font-title text-title-sm text-success">
                All SKUs Above Reorder Point
              </p>
              <p className="mt-1 font-body text-body-sm text-on-surface-variant">
                Every tracked item currently meets its warehouse buffer target.
              </p>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-outline-variant">
              {lowStockRows.slice(0, 6).map((row) => (
                <div
                  key={row.product_id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-title text-title-sm text-on-surface">
                      {row.product?.name}
                    </p>
                    <p className="font-mono text-mono-sm text-on-surface-variant">
                      {row.product?.sku}
                      {row.warehouse_bin ? ` · Bin ${row.warehouse_bin}` : ""}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded px-2 py-0.5 font-mono text-mono-sm tabular-nums ${
                      row.quantity_on_hand === 0
                        ? "bg-error-container text-error"
                        : "bg-accent-container text-on-accent-container"
                    }`}
                  >
                    {row.quantity_on_hand} / {row.reorder_point}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent Admin Audit Activity */}
      <section className="rounded border border-outline-variant bg-surface p-6">
        <div className="mb-4 flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" />
          <h2 className="font-headline text-headline-sm text-on-surface">
            Recent Admin Activity
          </h2>
        </div>
        {audits.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant">
            Admin actions (product edits, stock adjustments, status updates) are
            logged automatically here.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {audits.map((log) => (
              <div
                key={log.id}
                className="rounded border border-outline-variant bg-surface-container-low p-3"
              >
                <span className="font-mono text-[11px] font-semibold uppercase text-primary">
                  {log.action}
                </span>
                <p className="mt-0.5 font-body text-body-sm text-on-surface">
                  {log.entity_type}
                  {log.entity_id ? ` · ${log.entity_id.slice(0, 8)}` : ""}
                </p>
                <p className="mt-1 font-mono text-[11px] text-on-surface-variant">
                  {new Date(log.created_at).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
