import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getSupabasePublicEnv, getSupabaseServiceRoleKey } from "./env";

/**
 * Privileged server-only Supabase client (bypasses RLS).
 * Use ONLY for verified webhooks, guest cart/order operations, and
 * server-side RBAC-checked administrative workflows.
 */
export function createAdminSupabaseClient() {
  const { url, isConfigured } = getSupabasePublicEnv();
  const serviceKey = getSupabaseServiceRoleKey();

  if (!isConfigured || !serviceKey) {
    return null;
  }

  return createClient<Database>(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
