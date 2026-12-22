import { getAdminDb, requireAdminPage } from "@/lib/admin/server";
import { SettingsManagerClient } from "@/components/admin/settings-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdminPage("settings.read");
  const { db } = await getAdminDb();
  if (!db) return null;

  const { data: settings } = await db
    .from("store_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (!settings) {
    return (
      <div className="rounded border border-outline-variant bg-surface p-8 text-center">
        <p className="font-body text-body-md text-on-surface-variant">
          Store settings row (id = 1) was not found in Supabase.
        </p>
      </div>
    );
  }

  return <SettingsManagerClient initialSettings={settings} />;
}
