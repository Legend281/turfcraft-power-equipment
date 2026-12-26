import type { NextRequest } from "next/server";

/**
 * Resolves the true public origin (scheme + host) behind reverse proxies
 * like Hostinger Node.js Web Apps, where `request.nextUrl.origin` can
 * erroneously report the internal bind address `0.0.0.0:3000`.
 */
export function getPublicOrigin(request: NextRequest): string {
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const forwardedProto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";

  if (forwardedHost && !forwardedHost.startsWith("0.0.0.0")) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  const host = request.headers.get("host")?.trim();
  if (host && !host.startsWith("0.0.0.0")) {
    const isLocal =
      host.startsWith("localhost") ||
      host.startsWith("127.0.0.1") ||
      host.startsWith("192.168.") ||
      host.startsWith("10.");
    return `${isLocal ? "http" : "https"}://${host}`;
  }

  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl;
  }

  return request.nextUrl.origin;
}
