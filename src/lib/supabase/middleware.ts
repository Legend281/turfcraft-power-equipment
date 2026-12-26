import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";
import { getSupabasePublicEnv } from "./env";
import { getPublicOrigin } from "./origin";

const PROTECTED_CUSTOMER_PREFIXES = ["/account"];
const PROTECTED_ADMIN_PREFIXES = ["/admin"];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, anonKey, isConfigured } = getSupabasePublicEnv();

  if (!isConfigured) {
    return response;
  }

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: { name: string; value: string; options: CookieOptions }[]
      ) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isAdminLoginRoute = pathname === "/admin/login";
  const requiresCustomerAuth = PROTECTED_CUSTOMER_PREFIXES.some((p) =>
    pathname.startsWith(p)
  );
  const requiresAdminAuth =
    !isAdminLoginRoute &&
    PROTECTED_ADMIN_PREFIXES.some((p) => pathname.startsWith(p));

  if (requiresAdminAuth && !user) {
    const publicOrigin = getPublicOrigin(request);
    return NextResponse.redirect(new URL("/admin/login", publicOrigin));
  }

  if (requiresCustomerAuth && !user) {
    const publicOrigin = getPublicOrigin(request);
    const loginUrl = new URL("/login", publicOrigin);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}
