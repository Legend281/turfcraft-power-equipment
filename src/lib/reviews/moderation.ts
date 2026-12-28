import "server-only";
import { createHash } from "crypto";
import type { NextRequest } from "next/server";

export const REVIEW_MIN_BODY_LENGTH = 15;
export const REVIEW_MAX_BODY_LENGTH = 4000;
export const REVIEW_MAX_TITLE_LENGTH = 140;
export const REVIEW_MAX_AUTHOR_LENGTH = 100;

/**
 * Word-boundary profanity & abuse list.
 * Avoids short substrings that could cause false positives on legitimate power-equipment
 * terms (e.g., grass, class, pass, assembly, shaft, scag, spindle, screw, nut, bolt).
 */
const PROFANITY_PATTERNS: RegExp[] = [
  /\bf+[\W_]*u+[\W_]*c+[\W_]*k+(?:ed|er|ers|ing|s)?\b/i,
  /\bs+[\W_]*h+[\W_]*[i1!]+[\W_]*t+(?:ty|ting|s|head)?\b/i,
  /\bb+[\W_]*[i1!]+[\W_]*t+[\W_]*c+[\W_]*h+(?:es|ing|y)?\b/i,
  /\ba+[\W_]*s+[\W_]*s+[\W_]*h+[\W_]*[o0]+[\W_]*l+[\W_]*e+s?\b/i,
  /\bb+[\W_]*a+[\W_]*s+[\W_]*t+[\W_]*a+[\W_]*r+[\W_]*d+s?\b/i,
  /\bc+[\W_]*u+[\W_]*n+[\W_]*t+s?\b/i,
  /\bd+[\W_]*[i1!]+[\W_]*c+[\W_]*k+[\W_]*h+[\W_]*e+[\W_]*a+[\W_]*d+s?\b/i,
  /\bm+[\W_]*o+[\W_]*t+[\W_]*h+[\W_]*e+[\W_]*r+[\W_]*f+[\W_]*u+[\W_]*c+[\W_]*k+(?:er|ers|ing)?\b/i,
  /\bd+[\W_]*o+[\W_]*u+[\W_]*c+[\W_]*h+[\W_]*e+(?:bag)?s?\b/i,
  /\bw+[\W_]*h+[\W_]*[o0]+[\W_]*r+[\W_]*e+s?\b/i,
  /\bs+[\W_]*l+[\W_]*u+[\W_]*t+s?\b/i,
  /\bp+[\W_]*r+[\W_]*[i1!]+[\W_]*c+[\W_]*k+s?\b/i,
  /\bn+[\W_]*[i1!]+[\W_]*g+[\W_]*g+[\W_]*[ae3]+[\W_]*r*s?\b/i,
  /\bf+[\W_]*a+[\W_]*g+[\W_]*g+[\W_]*[o0]+[\W_]*t+s?\b/i,
  /\br+[\W_]*e+[\W_]*t+[\W_]*a+[\W_]*r+[\W_]*d+(?:ed|s)?\b/i,
];

const URL_PATTERN = /(?:https?:\/\/|www\.)\S+/gi;

export interface SpamCheckResult {
  ok: boolean;
  reason?: string;
}

export function normalizeReviewContent(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function containsProfanity(text: string): boolean {
  if (!text) return false;
  // Collapse extreme character elongation (e.g., "fuuuuuck" -> "fuuck")
  const collapsed = text.replace(/(.)\1{2,}/gi, "$1$1");
  return PROFANITY_PATTERNS.some(
    (pattern) => pattern.test(text) || pattern.test(collapsed)
  );
}

/**
 * Runs deterministic server-side content quality and anti-spam checks
 * prior to inserting any customer review.
 */
export function runReviewContentChecks(params: {
  authorName?: string | null;
  title?: string | null;
  body: string;
}): SpamCheckResult {
  const body = params.body.trim();
  const title = (params.title ?? "").trim();
  const authorName = (params.authorName ?? "").trim();

  if (!body || body.length < REVIEW_MIN_BODY_LENGTH) {
    return {
      ok: false,
      reason: `Please write at least ${REVIEW_MIN_BODY_LENGTH} characters describing your experience.`,
    };
  }

  if (body.length > REVIEW_MAX_BODY_LENGTH) {
    return {
      ok: false,
      reason: `Review body cannot exceed ${REVIEW_MAX_BODY_LENGTH.toLocaleString()} characters.`,
    };
  }

  // Must contain at least 3 meaningful alphanumeric words
  const words = normalizeReviewContent(body)
    .split(" ")
    .filter((w) => w.length >= 2);
  if (words.length < 3) {
    return {
      ok: false,
      reason: "Please provide a brief, meaningful description of your experience.",
    };
  }

  // Reject single-character spam or low-entropy gibberish (e.g. "aaaaaaaaaaaaaaa")
  const alnumOnly = body.replace(/[^a-z0-9]/gi, "").toLowerCase();
  const uniqueChars = new Set(alnumOnly.split("")).size;
  if (alnumOnly.length < 10 || uniqueChars < 4) {
    return {
      ok: false,
      reason: "Your review appears to contain repetitive or unreadable text.",
    };
  }

  if (/(.)\1{7,}/.test(body)) {
    return {
      ok: false,
      reason: "Please avoid excessive repeated characters in your review.",
    };
  }

  // Reject promotional link spam
  const urlMatches = `${title} ${body}`.match(URL_PATTERN) ?? [];
  if (urlMatches.length > 0) {
    return {
      ok: false,
      reason: "External links and URLs are not permitted in customer reviews.",
    };
  }

  // Profanity check across author name, title, and body
  if (
    containsProfanity(body) ||
    containsProfanity(title) ||
    containsProfanity(authorName)
  ) {
    return {
      ok: false,
      reason:
        "Your review contains language that violates our community guidelines. Please revise and try again.",
    };
  }

  return { ok: true };
}

/**
 * Extracts and hashes the client IP address for duplicate-submission detection
 * without storing raw IP addresses in the database.
 */
export function getSubmitterIpHash(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("cf-connecting-ip")?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    null;

  if (!realIp) return null;

  const salt =
    process.env.REVIEW_IP_HASH_SALT?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    "turfcraft-reviews-v1";

  return createHash("sha256")
    .update(`${salt}:${realIp}`)
    .digest("hex");
}

export interface ReviewDistributionSummary {
  averageRating: number;
  totalCount: number;
  verifiedCount: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export function computeReviewSummary(
  reviews: Array<{ rating: number; isVerifiedPurchase?: boolean; is_verified_purchase?: boolean }>
): ReviewDistributionSummary {
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = {
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
  };

  let sum = 0;
  let verifiedCount = 0;

  for (const r of reviews) {
    const rating = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0))) as
      | 1
      | 2
      | 3
      | 4
      | 5;
    distribution[rating] += 1;
    sum += rating;
    if (r.isVerifiedPurchase || r.is_verified_purchase) {
      verifiedCount += 1;
    }
  }

  const totalCount = reviews.length;
  const averageRating =
    totalCount > 0 ? Number((sum / totalCount).toFixed(1)) : 0;

  return {
    averageRating,
    totalCount,
    verifiedCount,
    distribution,
  };
}
