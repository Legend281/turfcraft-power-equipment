import "server-only";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import {
  AuthorizationError,
  getAuthenticatedSession,
  requirePermission,
  type AuthenticatedSession,
} from "@/lib/auth/rbac";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Json, PermissionKey } from "@/types/database";

export async function getAdminDb() {
  const adminClient = createAdminSupabaseClient();
  if (adminClient) {
    return { db: adminClient, hasServiceRole: true as const };
  }
  const userClient = await createServerSupabaseClient();
  return { db: userClient, hasServiceRole: false as const };
}

export async function requireAdminApi(permission: PermissionKey) {
  const session = await requirePermission(permission);
  const { db, hasServiceRole } = await getAdminDb();
  if (!db) {
    throw new AuthorizationError("Database client is not configured.", 503);
  }
  return { session, db, hasServiceRole };
}

export function handleAdminApiError(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.statusCode }
    );
  }
  const message =
    error instanceof Error ? error.message : "Unexpected server error.";
  return NextResponse.json({ error: message }, { status: 500 });
}

export function sessionHasPermission(
  session: AuthenticatedSession,
  permission: PermissionKey
): boolean {
  return (
    session.roles.includes("super_admin") ||
    session.permissions.includes(permission)
  );
}

export async function requireAdminPage(
  permission: PermissionKey
): Promise<AuthenticatedSession> {
  const session = await getAuthenticatedSession();
  if (!session) {
    redirect("/admin/login");
  }
  if (!sessionHasPermission(session, permission)) {
    redirect("/admin");
  }
  return session;
}

export async function recordAuditLog(params: {
  actorId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  try {
    const { db } = await getAdminDb();
    if (!db) return;
    await db.from("audit_logs").insert({
      actor_id: params.actorId,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? null,
      metadata: (params.metadata ?? {}) as Json,
    });
  } catch {
    // Non-blocking audit trail write
  }
}

export interface AdminSidebarCounts {
  productsTotal: number;
  lowStockCount: number;
  pendingOrdersCount: number;
  openInquiriesCount: number;
  unreadSupportCount: number;
  activeJunkyardCount: number;
}

export async function getAdminSidebarCounts(): Promise<AdminSidebarCounts> {
  const { db } = await getAdminDb();
  if (!db) {
    return {
      productsTotal: 0,
      lowStockCount: 0,
      pendingOrdersCount: 0,
      openInquiriesCount: 0,
      unreadSupportCount: 0,
      activeJunkyardCount: 0,
    };
  }

  const [
    productsRes,
    inventoryRes,
    ordersRes,
    pullReqRes,
    contactRes,
    supportRes,
    junkyardRes,
  ] = await Promise.all([
    db.from("products").select("id", { count: "exact", head: true }),
    db.from("inventory").select("quantity_on_hand, reorder_point, track_inventory"),
    db
      .from("orders")
      .select("id", { count: "exact", head: true })
      .in("fulfillment_status", ["pending", "processing", "pdi_pending", "ready_to_pack"]),
    db
      .from("junkyard_pull_requests")
      .select("id", { count: "exact", head: true })
      .in("status", ["new", "reviewing"]),
    db
      .from("contact_inquiries")
      .select("id", { count: "exact", head: true })
      .eq("status", "new"),
    db
      .from("support_conversations")
      .select("id", { count: "exact", head: true })
      .eq("status", "open"),
    db
      .from("junkyard_units")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
  ]);

  const lowStockCount = (inventoryRes.data ?? []).filter(
    (row) => row.track_inventory && row.quantity_on_hand <= row.reorder_point
  ).length;

  return {
    productsTotal: productsRes.count ?? 0,
    lowStockCount,
    pendingOrdersCount: ordersRes.count ?? 0,
    openInquiriesCount: (pullReqRes.count ?? 0) + (contactRes.count ?? 0),
    unreadSupportCount: supportRes.error ? 0 : (supportRes.count ?? 0),
    activeJunkyardCount: junkyardRes.count ?? 0,
  };
}
