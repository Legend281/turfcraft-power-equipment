import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import {
  ReviewsManagerClient,
  type AdminReviewProductOption,
  type AdminReviewRow,
  type AdminReviewStats,
} from "@/components/admin/reviews-manager-client";

export const dynamic = "force-dynamic";

const INITIAL_PAGE_SIZE = 20;

export default async function AdminReviewsPage() {
  await requireAdminPage("reviews.moderate");
  const { db } = await getAdminDb();
  if (!db) return null;

  const [reviewsRes, productsRes] = await Promise.all([
    db
      .from("reviews")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(1000),
    db
      .from("products")
      .select("id, name, sku, slug")
      .order("name", { ascending: true }),
  ]);

  const allReviews = reviewsRes.data ?? [];
  const allProducts = productsRes.data ?? [];
  const prodMap = new Map(allProducts.map((p) => [p.id, p]));

  let pendingCount = 0;
  let approvedCount = 0;
  let rejectedCount = 0;
  let approvedRatingSum = 0;

  for (const r of allReviews) {
    if (r.status === "pending") pendingCount += 1;
    else if (r.status === "approved") {
      approvedCount += 1;
      approvedRatingSum += Number(r.rating) || 0;
    } else if (r.status === "rejected") {
      rejectedCount += 1;
    }
  }

  const initialStats: AdminReviewStats = {
    pendingCount,
    approvedCount,
    rejectedCount,
    totalCount: allReviews.length,
    averageApprovedRating:
      approvedCount > 0
        ? Number((approvedRatingSum / approvedCount).toFixed(1))
        : null,
  };

  const rows: AdminReviewRow[] = allReviews
    .slice(0, INITIAL_PAGE_SIZE)
    .map((r) => {
      const prod = r.product_id ? prodMap.get(r.product_id) : undefined;
      const rowExtras = r as typeof r & {
        rejection_reason?: string | null;
        experience_date?: string | null;
      };
      return {
        id: r.id,
        productId: r.product_id ?? "general",
        productName: r.product_id
          ? prod?.name ?? "Product"
          : "General Store Review",
        productSku: r.product_id ? prod?.sku ?? "—" : "STOREWIDE",
        productSlug: prod?.slug ?? null,
        authorName: r.author_name,
        rating: r.rating,
        title: r.title,
        body: r.body,
        isVerifiedPurchase: r.is_verified_purchase,
        status: r.status,
        rejectionReason: rowExtras.rejection_reason ?? null,
        experienceDate: rowExtras.experience_date ?? null,
        moderatedAt: r.moderated_at,
        createdAt: r.created_at,
      };
    });

  const productOptions: AdminReviewProductOption[] = allProducts.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
  }));

  return (
    <ReviewsManagerClient
      initialReviews={rows}
      initialStats={initialStats}
      initialPagination={{
        page: 1,
        pageSize: INITIAL_PAGE_SIZE,
        total: allReviews.length,
        totalPages: Math.max(1, Math.ceil(allReviews.length / INITIAL_PAGE_SIZE)),
      }}
      products={productOptions}
    />
  );
}
