import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const submitReviewSchema = z.object({
  productId: z.string().uuid(),
  authorName: z.string().trim().min(2, "Your name is required.").max(100),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(140).optional().nullable(),
  body: z.string().trim().min(10, "Please share at least 10 characters.").max(2000),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId")?.trim();
    if (!productId) {
      return NextResponse.json({ reviews: [] });
    }

    const db =
      (await createServerSupabaseClient()) ?? createAdminSupabaseClient();
    if (!db) {
      return NextResponse.json({ reviews: [] });
    }

    const { data } = await db
      .from("reviews")
      .select(
        "id, author_name, rating, title, body, is_verified_purchase, created_at"
      )
      .eq("product_id", productId)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(50);

    return NextResponse.json({ reviews: data ?? [] });
  } catch {
    return NextResponse.json({ reviews: [] });
  }
}

export async function POST(request: NextRequest) {
  try {
    const parsed = submitReviewSchema.safeParse(await request.json());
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

    let userId: string | null = null;
    let isVerifiedPurchase = false;
    if (userClient) {
      const {
        data: { user },
      } = await userClient.auth.getUser();
      userId = user?.id ?? null;

      if (userId) {
        const { data: paidOrders } = await db
          .from("orders")
          .select("id")
          .eq("user_id", userId)
          .eq("payment_status", "paid");
        const orderIds = (paidOrders ?? []).map((o) => o.id);
        if (orderIds.length > 0) {
          const { data: matchingItem } = await db
            .from("order_items")
            .select("id")
            .in("order_id", orderIds)
            .eq("product_id", parsed.data.productId)
            .limit(1);
          isVerifiedPurchase = Boolean(matchingItem && matchingItem.length > 0);
        }
      }
    }

    const { data, error } = await db
      .from("reviews")
      .insert({
        product_id: parsed.data.productId,
        user_id: userId,
        author_name: parsed.data.authorName,
        rating: parsed.data.rating,
        title: parsed.data.title || null,
        body: parsed.data.body,
        is_verified_purchase: isVerifiedPurchase,
        status: "pending",
      })
      .select("id, status")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "Could not submit review." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        review: data,
        message:
          "Thank you! Your review has been submitted and will appear once approved by our team.",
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
