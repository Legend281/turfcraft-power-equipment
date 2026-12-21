/**
 * Safe Supabase environment helpers.
 * Never throws during static build if .env.local has placeholder values;
 * explicitly reports configuration status so pages can surface clear diagnostics.
 */
export function getSupabasePublicEnv(): {
  url: string;
  anonKey: string;
  isConfigured: boolean;
} {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

  const isPlaceholder =
    !url ||
    !anonKey ||
    url.includes("your-project-ref") ||
    anonKey.includes("your-supabase-anon-key");

  return {
    url,
    anonKey,
    isConfigured: !isPlaceholder,
  };
}

export function getSupabaseServiceRoleKey(): string | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!key || key.includes("your-supabase-service-role-key")) {
    return null;
  }
  return key;
}
