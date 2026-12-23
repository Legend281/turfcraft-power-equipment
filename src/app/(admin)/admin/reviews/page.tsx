import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import {
  ReviewsManagerClient,
  type AdminReviewRow,
} from "@/components/admin/reviews-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  await requireAdminPage("reviews.moderate");
  const { db } = await getAdminDb();
  if (!db) return null;

  const [reviewsRes, productsRes] = await Promise.all([
    db
      .from("reviews")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    db.from("products").select("id, name, sku, slug"),
  ]);

  const prodMap = new Map((productsRes.data ?? []).map((p) => [p.id, p]));
  const rows: AdminReviewRow[] = (reviewsRes.data ?? []).map((r) => {
    const prod = prodMap.get(r.product_id);
    return {
      id: r.id,
      productName: prod?.name ?? "Product",
      productSku: prod?.sku ?? "—",
      productSlug: prod?.slug ?? null,
      authorName: r.author_name,
      rating: r.rating,
      title: r.title,
      body: r.body,
      isVerifiedPurchase: r.is_verified_purchase,
      status: r.status,
      createdAt: r.created_at,
    };
  });

  return <ReviewsManagerClient initialReviews={rows} />;
}
