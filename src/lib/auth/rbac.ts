import "server-only";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { PermissionKey, RoleSlug } from "@/types/database";

export interface AuthenticatedSession {
  userId: string;
  email: string;
  roles: RoleSlug[];
  permissions: PermissionKey[];
  isAdmin: boolean;
}

export class AuthorizationError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number = 403) {
    super(message);
    this.name = "AuthorizationError";
    this.statusCode = statusCode;
  }
}

/**
 * Resolves the currently authenticated user alongside their staff roles
 * and flattened permissions from Supabase. Returns null if unauthenticated
 * or if Supabase is not yet configured.
 */
export async function getAuthenticatedSession(): Promise<AuthenticatedSession | null> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return null;
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: userRolesRows } = await supabase
    .from("user_roles")
    .select("role_id")
    .eq("user_id", user.id);

  const roleIds = (userRolesRows ?? []).map((r) => r.role_id);
  if (roleIds.length === 0) {
    return {
      userId: user.id,
      email: user.email ?? "",
      roles: [],
      permissions: [],
      isAdmin: false,
    };
  }

  const [{ data: roleRows }, { data: rolePermRows }] = await Promise.all([
    supabase.from("roles").select("id, slug").in("id", roleIds),
    supabase
      .from("role_permissions")
      .select("permission_id")
      .in("role_id", roleIds),
  ]);

  const roles = (roleRows ?? []).map((r) => r.slug);
  const permIds = Array.from(
    new Set((rolePermRows ?? []).map((rp) => rp.permission_id))
  );

  let permissions: PermissionKey[] = [];
  if (permIds.length > 0) {
    const { data: permRows } = await supabase
      .from("permissions")
      .select("key")
      .in("id", permIds);
    permissions = (permRows ?? []).map((p) => p.key);
  }

  return {
    userId: user.id,
    email: user.email ?? "",
    roles,
    permissions,
    isAdmin: roles.length > 0,
  };
}

/**
 * Enforces an authenticated user for Server Components & pages.
 */
export async function requireAuth(
  redirectTo: string = "/login"
): Promise<AuthenticatedSession> {
  const session = await getAuthenticatedSession();
  if (!session) {
    redirect(redirectTo);
  }
  return session;
}

/**
 * Enforces staff admin access and an optional granular permission key.
 * Safe for both Server Actions (throws AuthorizationError) and Route Handlers.
 */
export async function requirePermission(
  permission: PermissionKey
): Promise<AuthenticatedSession> {
  const session = await getAuthenticatedSession();
  if (!session) {
    throw new AuthorizationError("Authentication required.", 401);
  }
  if (
    session.roles.includes("super_admin") ||
    session.permissions.includes(permission)
  ) {
    return session;
  }
  throw new AuthorizationError(
    `Missing required permission: ${permission}`,
    403
  );
}
