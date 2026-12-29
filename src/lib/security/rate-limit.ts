import { NextResponse, type NextRequest } from "next/server";

interface BucketEntry {
  count: number;
  resetAt: number;
}

const MAX_STORE_ENTRIES = 5_000;
const rateBuckets = new Map<string, BucketEntry>();

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  return "unknown";
}

function pruneExpired(now: number) {
  if (rateBuckets.size < MAX_STORE_ENTRIES) return;
  for (const [key, entry] of rateBuckets.entries()) {
    if (entry.resetAt <= now) {
      rateBuckets.delete(key);
    }
  }
  // If still oversized under heavy bot flood, evict oldest entries
  if (rateBuckets.size >= MAX_STORE_ENTRIES) {
    const dropCount = Math.floor(MAX_STORE_ENTRIES * 0.25);
    let dropped = 0;
    for (const key of rateBuckets.keys()) {
      rateBuckets.delete(key);
      dropped++;
      if (dropped >= dropCount) break;
    }
  }
}

export interface RateLimitOptions {
  /** Unique namespace per route, e.g. "contact", "reviews-post", "order-track". */
  key: string;
  /** Maximum requests allowed within the window. */
  limit: number;
  /** Window duration in milliseconds. */
  windowMs: number;
  /** Optional custom message returned on 429. */
  message?: string;
}

/**
 * In-memory per-IP sliding-window rate limiter for public write & lookup routes.
 * Returns a 429 NextResponse when exceeded, or null when the request is allowed.
 */
export function enforceRateLimit(
  request: NextRequest,
  options: RateLimitOptions
): NextResponse | null {
  const now = Date.now();
  pruneExpired(now);

  const ip = getClientIp(request);
  const bucketKey = `${options.key}:${ip}`;
  const existing = rateBuckets.get(bucketKey);

  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(bucketKey, {
      count: 1,
      resetAt: now + options.windowMs,
    });
    return null;
  }

  existing.count += 1;
  if (existing.count > options.limit) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((existing.resetAt - now) / 1000)
    );
    return NextResponse.json(
      {
        ok: false,
        error:
          options.message ??
          "Too many requests. Please wait a moment and try again.",
        message:
          options.message ??
          "Too many requests. Please wait a moment and try again.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSec),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  return null;
}
