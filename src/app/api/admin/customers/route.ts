import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";

const updateCustomerSchema = z.object({
  userId: z.string().uuid(),
  fullName: z.string().trim().max(120).optional().nullable(),
  companyName: z.string().trim().max(160).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  segment: z.enum(["residential", "commercial_fleet", "municipal"]),
  taxExempt: z.boolean(),
  taxExemptCertificateId: z.string().trim().max(100).optional().nullable(),
  net30LimitCents: z.number().int().min(0),
  isActive: z.boolean(),
});

const assignRoleSchema = z.object({
  userId: z.string().uuid(),
  roleIds: z.array(z.string().uuid()),
});

export async function PATCH(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("customers.write");
    const parsed = updateCustomerSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid customer data." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const { data, error } = await db
      .from("profiles")
      .update({
        full_name: d.fullName || null,
        company_name: d.companyName || null,
        phone: d.phone || null,
        segment: d.segment,
        tax_exempt: d.taxExempt,
        tax_exempt_certificate_id: d.taxExemptCertificateId || null,
        net30_limit_cents: d.net30LimitCents,
        is_active: d.isActive,
      })
      .eq("id", d.userId)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to update customer." },
        { status: 400 }
      );
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "customer.update",
      entityType: "profile",
      entityId: d.userId,
      metadata: {
        segment: d.segment,
        taxExempt: d.taxExempt,
        isActive: d.isActive,
      },
    });

    return NextResponse.json({ profile: data });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

/**
 * Staff Role-Based Access Control assignment (Super Admin / roles.manage only).
 */
export async function POST(request: NextRequest) {
  try {
    const { session, db } = await requireAdminApi("roles.manage");
    const parsed = assignRoleSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Provide valid userId and roleIds." },
        { status: 400 }
      );
    }

    const { userId, roleIds } = parsed.data;

    // Prevent super admin from accidentally removing all of their own roles
    if (userId === session.userId && roleIds.length === 0) {
      return NextResponse.json(
        { error: "You cannot revoke all roles from your own active account." },
        { status: 400 }
      );
    }

    await db.from("user_roles").delete().eq("user_id", userId);

    if (roleIds.length > 0) {
      const { error } = await db.from("user_roles").insert(
        roleIds.map((roleId) => ({
          user_id: userId,
          role_id: roleId,
          assigned_by: session.userId,
        }))
      );
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "rbac.roles_update",
      entityType: "user_roles",
      entityId: userId,
      metadata: { roleIds },
    });

    return NextResponse.json({ updated: true, userId, roleIds });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
