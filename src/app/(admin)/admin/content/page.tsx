import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import { ContentManagerClient } from "@/components/admin/content-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  await requireAdminPage("content.read");
  const { db } = await getAdminDb();
  if (!db) return null;

  const { data: posts } = await db
    .from("blog_posts")
    .select("*")
    .order("created_at", { ascending: false });

  return <ContentManagerClient initialPosts={posts ?? []} />;
}
