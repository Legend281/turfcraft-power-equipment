import { NextResponse } from "next/server";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  const { isConfigured } = getSupabasePublicEnv();
  if (!isConfigured) {
    return NextResponse.json({ configured: false, user: null });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ configured: false, user: null });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ configured: true, user: null });
  }

  const [{ data: profile }, { data: roleRows }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, company_name, phone")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("user_roles")
      .select("role_id")
      .eq("user_id", user.id)
      .limit(1),
  ]);

  const isAdmin = (roleRows?.length ?? 0) > 0;

  return NextResponse.json({
    configured: true,
    user: {
      id: user.id,
      email: user.email ?? "",
      fullName:
        profile?.full_name ??
        (user.user_metadata?.full_name as string | undefined) ??
        null,
      companyName: profile?.company_name ?? null,
      phone: profile?.phone ?? null,
      isAdmin,
    },
  });
}
