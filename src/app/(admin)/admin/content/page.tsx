import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import { ContentManagerClient } from "@/components/admin/content-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  await requireAdminPage("content.read");
  const { db } = await getAdminDb();
  if (!db) return null;

  const [postsRes, pagesRes, faqsRes] = await Promise.all([
    db.from("blog_posts").select("*").order("created_at", { ascending: false }),
    db.from("pages").select("*").order("title", { ascending: true }),
    db.from("faqs").select("*").order("sort_order", { ascending: true }),
  ]);

  return (
    <ContentManagerClient
      initialPosts={postsRes.data ?? []}
      initialPages={pagesRes.data ?? []}
      initialFaqs={faqsRes.data ?? []}
    />
  );
}
