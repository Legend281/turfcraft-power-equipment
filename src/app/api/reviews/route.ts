import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import {
  REVIEW_MAX_AUTHOR_LENGTH,
  REVIEW_MAX_BODY_LENGTH,
  REVIEW_MAX_TITLE_LENGTH,
  computeReviewSummary,
  getSubmitterIpHash,
  normalizeReviewContent,
  runReviewContentChecks,
} from "@/lib/reviews/moderation";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const submitReviewSchema = z.object({
  productId: z
    .string()
    .uuid("Invalid product identifier.")
    .optional()
    .nullable(),
  authorName: z
    .string()
    .trim()
    .max(REVIEW_MAX_AUTHOR_LENGTH, "Display name must be 100 characters or fewer.")
    .optional()
    .nullable(),
  rating: z
    .number()
    .int()
    .min(1, "Please select a star rating from 1 to 5.")
    .max(5, "Please select a star rating from 1 to 5."),
  title: z
    .string()
    .trim()
    .max(REVIEW_MAX_TITLE_LENGTH, "Title must be 140 characters or fewer.")
    .optional()
    .nullable(),
  body: z
    .string()
    .trim()
    .min(1, "Please enter your review.")
    .max(
      REVIEW_MAX_BODY_LENGTH,
      `Review must be ${REVIEW_MAX_BODY_LENGTH.toLocaleString()} characters or fewer.`
    ),
  experienceDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format for date of experience.")
    .optional()
    .nullable(),
});

/**
 * Public endpoint: returns ONLY approved reviews (general storewide by default,
 * or filtered to a product when ?productId=<uuid> is passed).
 * Supports: GET /api/reviews?status=approved&rating=5&verifiedOnly=true&sort=newest
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId")?.trim() || null;
    const requestedStatus = searchParams.get("status")?.trim();

    if (requestedStatus && requestedStatus !== "approved") {
      return NextResponse.json(
        {
          error: "Only approved reviews are publicly accessible.",
          reviews: [],
          summary: computeReviewSummary([]),
        },
        { status: 400 }
      );
    }

    if (productId && !UUID_REGEX.test(productId)) {
      return NextResponse.json({
        reviews: [],
        summary: computeReviewSummary([]),
      });
    }

    const db =
      (await createServerSupabaseClient()) ?? createAdminSupabaseClient();
    if (!db) {
      return NextResponse.json({
        reviews: [],
        summary: computeReviewSummary([]),
      });
    }

    // Always query strictly approved reviews
    let primaryQuery = db
      .from("reviews")
      .select(
        "id, author_name, rating, title, body, is_verified_purchase, experience_date, created_at"
      )
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(200);
    if (productId) {
      primaryQuery = primaryQuery.eq("product_id", productId);
    }
    const primaryRes = await primaryQuery;

    let allApproved: Array<{
      id: string;
      author_name: string;
      rating: number;
      title: string | null;
      body: string;
      is_verified_purchase: boolean;
      experience_date: string | null;
      created_at: string;
    }> = [];

    if (primaryRes.error) {
      // Graceful fallback if migration 011 columns are not yet applied
      let fallbackQuery = db
        .from("reviews")
        .select(
          "id, author_name, rating, title, body, is_verified_purchase, created_at"
        )
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(200);
      if (productId) {
        fallbackQuery = fallbackQuery.eq("product_id", productId);
      }
      const fallbackRes = await fallbackQuery;
      allApproved = (fallbackRes.data ?? []).map((row) => ({
        ...row,
        experience_date: null,
      }));
    } else {
      allApproved = (primaryRes.data ?? []).map((row) => ({
        ...row,
        experience_date: row.experience_date ?? null,
      }));
    }

    const summary = computeReviewSummary(allApproved);

    const ratingParam = searchParams.get("rating");
    const ratingFilter =
      ratingParam && /^[1-5]$/.test(ratingParam) ? Number(ratingParam) : null;
    const verifiedOnly =
      searchParams.get("verifiedOnly") === "true" ||
      searchParams.get("verifiedOnly") === "1";
    const sort = searchParams.get("sort") ?? "newest";

    let filtered = allApproved.filter((rev) => {
      if (ratingFilter !== null && rev.rating !== ratingFilter) return false;
      if (verifiedOnly && !rev.is_verified_purchase) return false;
      return true;
    });

    if (sort === "oldest") {
      filtered = [...filtered].sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
    } else if (sort === "highest") {
      filtered = [...filtered].sort(
        (a, b) =>
          b.rating - a.rating ||
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    } else if (sort === "lowest") {
      filtered = [...filtered].sort(
        (a, b) =>
          a.rating - b.rating ||
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }

    return NextResponse.json({
      reviews: filtered.map((r) => ({
        id: r.id,
        authorName: r.author_name,
        author_name: r.author_name,
        rating: r.rating,
        title: r.title,
        body: r.body,
        isVerifiedPurchase: r.is_verified_purchase,
        is_verified_purchase: r.is_verified_purchase,
        experienceDate: r.experience_date,
        experience_date: r.experience_date,
        createdAt: r.created_at,
        created_at: r.created_at,
      })),
      summary,
    });
  } catch {
    return NextResponse.json({
      reviews: [],
      summary: computeReviewSummary([]),
    });
  }
}

/**
 * Public submission endpoint:
 * - Runs server-side spam checks (length, quality, profanity, link spam, duplicate content)
 * - Verifies purchase against delivered orders for authenticated users
 * - Inserts with status = 'pending' by default
 */
export async function POST(request: NextRequest) {
  try {
    const limited = enforceRateLimit(request, {
      key: "reviews-post",
      limit: 6,
      windowMs: 15 * 60 * 1000,
      message: "Too many review submissions. Please try again later.",
    });
    if (limited) return limited;

    const rawBody = await request.json().catch(() => null);
    const parsed = submitReviewSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid review input." },
        { status: 400 }
      );
    }

    const userClient = await createServerSupabaseClient();
    const adminClient = createAdminSupabaseClient();
    const db = adminClient ?? userClient;
    if (!db) {
      return NextResponse.json(
        { error: "Reviews require database configuration." },
        { status: 503 }
      );
    }

    // If tied to a specific product, confirm the product exists and is published.
    // Otherwise allow general storewide customer reviews (product_id = null).
    const targetProductId = parsed.data.productId ?? null;
    if (targetProductId) {
      const { data: productRow } = await db
        .from("products")
        .select("id")
        .eq("id", targetProductId)
        .eq("status", "published")
        .maybeSingle();

      if (!productRow) {
        return NextResponse.json(
          { error: "Product not found or unavailable for reviews." },
          { status: 404 }
        );
      }
    }

    // Resolve authenticated user & delivered-order verified purchase status
    let userId: string | null = null;
    let resolvedDisplayName = parsed.data.authorName?.trim() || "";
    let isVerifiedPurchase = false;

    if (userClient) {
      const {
        data: { user },
      } = await userClient.auth.getUser();
      userId = user?.id ?? null;

      if (userId) {
        if (!resolvedDisplayName) {
          const { data: profile } = await db
            .from("profiles")
            .select("full_name, email")
            .eq("id", userId)
            .maybeSingle();

          const metaName =
            typeof user?.user_metadata?.full_name === "string"
              ? user.user_metadata.full_name.trim()
              : "";
          const emailPrefix = (profile?.email || user?.email || "")
            .split("@")[0]
            ?.trim();

          resolvedDisplayName =
            profile?.full_name?.trim() || metaName || emailPrefix || "Customer";
        }

        // Check if this user has a matching DELIVERED order (specific product or any store order)
        const { data: deliveredOrders } = await db
          .from("orders")
          .select("id")
          .eq("user_id", userId)
          .eq("fulfillment_status", "delivered");

        const deliveredOrderIds = (deliveredOrders ?? []).map((o) => o.id);
        if (deliveredOrderIds.length > 0) {
          if (targetProductId) {
            const { data: matchingItem } = await db
              .from("order_items")
              .select("id")
              .in("order_id", deliveredOrderIds)
              .eq("product_id", targetProductId)
              .limit(1);

            isVerifiedPurchase = Boolean(
              matchingItem && matchingItem.length > 0
            );
          } else {
            isVerifiedPurchase = true;
          }
        }
      }
    }

    // Guests are always unverified and fall back to "Anonymous Customer" if no name given
    if (!userId) {
      isVerifiedPurchase = false;
      if (!resolvedDisplayName) {
        resolvedDisplayName = "Anonymous Customer";
      }
    }

    // Validate experience date (optional, cannot be in the future)
    let experienceDate: string | null = parsed.data.experienceDate ?? null;
    if (experienceDate) {
      const todayIso = new Date().toISOString().slice(0, 10);
      if (experienceDate > todayIso) {
        return NextResponse.json(
          { error: "Date of experience cannot be in the future." },
          { status: 400 }
        );
      }
    } else {
      experienceDate = new Date().toISOString().slice(0, 10);
    }

    // 1) Server-side content & profanity spam checks
    const spamCheck = runReviewContentChecks({
      authorName: resolvedDisplayName,
      title: parsed.data.title,
      body: parsed.data.body,
    });
    if (!spamCheck.ok) {
      return NextResponse.json(
        { error: spamCheck.reason ?? "Review could not be accepted." },
        { status: 400 }
      );
    }

    // 2) Duplicate-content check against recent reviews from the same user or IP
    const ipHash = getSubmitterIpHash(request);
    const lookbackIso = new Date(
      Date.now() - 7 * 24 * 60 * 60 * 1000
    ).toISOString();
    const normalizedIncoming = normalizeReviewContent(parsed.data.body);

    const recentBodies: string[] = [];

    if (userId) {
      const { data: userRecent } = await db
        .from("reviews")
        .select("body")
        .eq("user_id", userId)
        .gte("created_at", lookbackIso)
        .order("created_at", { ascending: false })
        .limit(20);
      for (const row of userRecent ?? []) {
        recentBodies.push(row.body);
      }
    }

    if (ipHash) {
      const { data: ipRecent, error: ipErr } = await db
        .from("reviews")
        .select("body")
        .eq("submitter_ip_hash", ipHash)
        .gte("created_at", lookbackIso)
        .order("created_at", { ascending: false })
        .limit(20);
      if (!ipErr) {
        for (const row of ipRecent ?? []) {
          recentBodies.push(row.body);
        }
      }
    }

    // Also check recent identical body even if IP header wasn't available
    let recentQuery = db
      .from("reviews")
      .select("body")
      .gte("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      .order("created_at", { ascending: false })
      .limit(25);
    if (targetProductId) {
      recentQuery = recentQuery.eq("product_id", targetProductId);
    }
    const { data: productRecent } = await recentQuery;
    for (const row of productRecent ?? []) {
      recentBodies.push(row.body);
    }

    const isDuplicate = recentBodies.some(
      (existing) => normalizeReviewContent(existing) === normalizedIncoming
    );

    if (isDuplicate) {
      return NextResponse.json(
        {
          error:
            "It looks like this review was already submitted recently. Duplicate reviews cannot be posted.",
        },
        { status: 409 }
      );
    }

    // Insert with status = 'pending' by default (admin approval required before public visibility)
    const primaryInsert = await db
      .from("reviews")
      .insert({
        product_id: targetProductId,
        user_id: userId,
        author_name: resolvedDisplayName,
        rating: parsed.data.rating,
        title: parsed.data.title?.trim() || null,
        body: parsed.data.body.trim(),
        is_verified_purchase: isVerifiedPurchase,
        experience_date: experienceDate,
        submitter_ip_hash: ipHash,
        status: "pending",
      })
      .select("id, status, is_verified_purchase")
      .single();

    let inserted = primaryInsert.data;
    let insertError = primaryInsert.error;

    // Graceful fallback if migration 011 columns haven't been run yet
    if (
      insertError &&
      (insertError.message.includes("experience_date") ||
        insertError.message.includes("submitter_ip_hash"))
    ) {
      const fallbackInsert = await db
        .from("reviews")
        .insert({
          product_id: targetProductId,
          user_id: userId,
          author_name: resolvedDisplayName,
          rating: parsed.data.rating,
          title: parsed.data.title?.trim() || null,
          body: parsed.data.body.trim(),
          is_verified_purchase: isVerifiedPurchase,
          status: "pending",
        })
        .select("id, status, is_verified_purchase")
        .single();
      inserted = fallbackInsert.data;
      insertError = fallbackInsert.error;
    }

    if (insertError || !inserted) {
      const isNullConstraint =
        !targetProductId &&
        insertError?.message.toLowerCase().includes("null value in column");
      return NextResponse.json(
        {
          error: isNullConstraint
            ? "General store reviews require migration 015_general_storewide_reviews.sql to be applied in Supabase."
            : insertError?.message ?? "Could not submit review.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        review: {
          id: inserted.id,
          status: inserted.status,
          isVerifiedPurchase: inserted.is_verified_purchase,
        },
        message: "Thanks — your review is pending approval.",
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to submit review.",
      },
      { status: 500 }
    );
  }
}
