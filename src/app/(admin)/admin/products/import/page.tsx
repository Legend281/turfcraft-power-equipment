import { requireAdminPage } from "@/lib/admin/server";
import { CsvImportClient } from "@/components/admin/csv-import-client";

export const dynamic = "force-dynamic";

export default async function AdminCsvImportPage() {
  await requireAdminPage("products.write");
  return <CsvImportClient />;
}
