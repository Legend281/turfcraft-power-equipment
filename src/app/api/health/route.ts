import { NextResponse } from "next/server";
import {
  getSupabasePublicEnv,
  getSupabaseServiceRoleKey,
} from "@/lib/supabase/env";

export async function GET() {
  const supabasePublic = getSupabasePublicEnv();
  const hasServiceRole = Boolean(getSupabaseServiceRoleKey());

  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    environment: process.env.NEXT_PUBLIC_APP_ENV ?? "development",
    services: {
      supabasePublicConfigured: supabasePublic.isConfigured,
      supabaseAdminConfigured: supabasePublic.isConfigured && hasServiceRole,
      paymentMode: process.env.PAYMENT_PROVIDER_MODE ?? "sandbox",
      emailConfigured: Boolean(process.env.RESEND_API_KEY),
    },
  });
}
