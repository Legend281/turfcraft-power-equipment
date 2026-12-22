"use client";

import { useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Loader2,
} from "lucide-react";

interface PreviewRow {
  rowNumber: number;
  sku: string;
  name: string;
  action: "create" | "update" | "error";
  valid: boolean;
  errors: string[];
}

function parseCsvText(csvText: string): Array<Record<string, string>> {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(cell);
        cell = "";
      } else if (ch === "\r" && next === "\n") {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
        i++;
      } else if (ch === "\n" || ch === "\r") {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += ch;
      }
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  const nonEmpty = rows.filter((r) => r.some((c) => c.trim().length > 0));
  const headerRow = nonEmpty[0];
  if (!headerRow || nonEmpty.length < 2) return [];

  const headers = headerRow.map((h) => h.trim().toLowerCase());
  return nonEmpty.slice(1).map((values) => {
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      obj[header] = (values[idx] ?? "").trim();
    });
    return obj;
  });
}

export function CsvImportClient() {
  const router = useRouter();
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<Array<Record<string, string>>>(
    []
  );
  const [preview, setPreview] = useState<{
    totalRows: number;
    validCount: number;
    errorCount: number;
    results: PreviewRow[];
  } | null>(null);
  const [importSummary, setImportSummary] = useState<{
    createdCount: number;
    updatedCount: number;
    importErrors: Array<{ rowNumber: number; sku: string; error: string }>;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setImportSummary(null);
    setFileName(file.name);

    try {
      const text = await file.text();
      const rows = parseCsvText(text);
      if (rows.length === 0) {
        setError(
          "No data rows found in CSV. Ensure Row 1 contains headers and Row 2+ contains product records."
        );
        return;
      }

      setParsedRows(rows);
      setBusy(true);
      const res = await fetch("/api/admin/products/csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun: true, rows }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to validate CSV rows.");
        return;
      }
      setPreview(json);
    } catch {
      setError("Unable to read or validate the selected CSV file.");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  };

  const commitImport = async () => {
    if (parsedRows.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/products/csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun: false, rows: parsedRows }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Import failed.");
        return;
      }
      setImportSummary({
        createdCount: json.createdCount ?? 0,
        updatedCount: json.updatedCount ?? 0,
        importErrors: json.importErrors ?? [],
      });
      router.refresh();
    } catch {
      setError("Network error while importing CSV.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Products
          </Link>
          <h1 className="mt-1 font-headline text-headline-lg text-on-surface">
            Bulk CSV Catalog Import &amp; Export
          </h1>
          <p className="mt-1 font-body text-body-md text-on-surface-variant">
            Import hundreds of OEM parts or mower listings safely. SKUs are
            deduplicated automatically (existing SKUs update cleanly without
            duplicates).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              window.location.assign("/api/admin/products/csv?mode=template")
            }
            className="inline-flex items-center gap-1.5 rounded border border-outline-variant bg-surface px-4 py-2 font-label text-label-md text-on-surface hover:bg-surface-container"
          >
            <FileSpreadsheet className="h-4 w-4 text-primary" />
            Download Sample CSV
          </button>
          <button
            type="button"
            onClick={() =>
              window.location.assign("/api/admin/products/csv?mode=export")
            }
            className="inline-flex items-center gap-1.5 rounded bg-charcoal px-4 py-2 font-label text-label-md text-on-charcoal hover:bg-primary"
          >
            <Download className="h-4 w-4 text-accent" />
            Export Current Catalog
          </button>
        </div>
      </div>

      {/* Upload Dropzone */}
      <div className="rounded border-2 border-dashed border-outline-variant bg-surface p-8 text-center">
        <Upload className="mx-auto h-8 w-8 text-primary" />
        <h2 className="mt-3 font-headline text-headline-sm text-on-surface">
          {fileName ? `Loaded: ${fileName}` : "Upload Product Catalog CSV"}
        </h2>
        <p className="mt-1 font-body text-body-sm text-on-surface-variant">
          Columns supported: <code className="font-mono">sku</code>,{" "}
          <code className="font-mono">name</code>,{" "}
          <code className="font-mono">slug</code>,{" "}
          <code className="font-mono">mpn</code>,{" "}
          <code className="font-mono">brand_slug</code>,{" "}
          <code className="font-mono">category_slug</code>,{" "}
          <code className="font-mono">condition</code>,{" "}
          <code className="font-mono">status</code>,{" "}
          <code className="font-mono">price_dollars</code>,{" "}
          <code className="font-mono">sale_price_dollars</code>,{" "}
          <code className="font-mono">quantity_on_hand</code>,{" "}
          <code className="font-mono">warehouse_bin</code>,{" "}
          <code className="font-mono">image_url</code>.
        </p>
        <label className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary hover:bg-secondary">
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
          <span>{busy ? "Validating..." : "Select CSV File"}</span>
          <input
            type="file"
            accept=".csv,text/csv"
            disabled={busy}
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>
      </div>

      {error && (
        <div className="rounded border border-error/30 bg-error-container px-4 py-3 font-body text-body-sm text-on-error-container">
          {error}
        </div>
      )}

      {importSummary && (
        <div className="flex flex-col gap-2 rounded border border-primary/30 bg-primary-container p-5 text-on-primary-container">
          <div className="flex items-center gap-2 font-headline text-headline-sm">
            <CheckCircle2 className="h-5 w-5" />
            Import Complete
          </div>
          <p className="font-body text-body-md">
            Created <strong>{importSummary.createdCount}</strong> new products
            and updated <strong>{importSummary.updatedCount}</strong> existing
            products.
          </p>
          {importSummary.importErrors.length > 0 && (
            <ul className="mt-2 list-disc pl-5 font-body text-body-sm text-error">
              {importSummary.importErrors.map((e) => (
                <li key={`${e.rowNumber}-${e.sku}`}>
                  Row {e.rowNumber} ({e.sku}): {e.error}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Validation Preview Table */}
      {preview && (
        <div className="flex flex-col gap-4 rounded border border-outline-variant bg-surface p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-headline text-headline-sm text-on-surface">
                Validation Preview ({preview.totalRows} rows)
              </span>
              <span className="rounded bg-primary-container px-2.5 py-1 font-label text-label-sm text-on-primary-container">
                {preview.validCount} Valid
              </span>
              {preview.errorCount > 0 && (
                <span className="rounded bg-error-container px-2.5 py-1 font-label text-label-sm text-on-error-container">
                  {preview.errorCount} Invalid (will be skipped)
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={busy || preview.validCount === 0}
              onClick={commitImport}
              className="inline-flex items-center justify-center gap-2 rounded bg-primary px-5 py-2.5 font-label text-label-md text-on-primary hover:bg-secondary disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Import {preview.validCount} Valid{" "}
              {preview.validCount === 1 ? "Row" : "Rows"}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-outline-variant font-label text-[11px] uppercase text-on-surface-variant">
                <tr>
                  <th className="py-2 pr-4">Row</th>
                  <th className="py-2 pr-4">SKU</th>
                  <th className="py-2 pr-4">Product Name</th>
                  <th className="py-2 pr-4">Action</th>
                  <th className="py-2">Validation Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant font-body text-body-sm">
                {preview.results.map((r) => (
                  <tr key={`${r.rowNumber}-${r.sku}`}>
                    <td className="py-2.5 pr-4 font-mono text-mono-sm text-on-surface-variant">
                      #{r.rowNumber}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-mono-sm text-on-surface">
                      {r.sku || "—"}
                    </td>
                    <td className="py-2.5 pr-4 text-on-surface">
                      {r.name || "—"}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded px-2 py-0.5 font-label text-[11px] uppercase ${
                          r.action === "create"
                            ? "bg-primary-container text-on-primary-container"
                            : r.action === "update"
                              ? "bg-accent-container text-on-accent-container"
                              : "bg-error-container text-error"
                        }`}
                      >
                        {r.action}
                      </span>
                    </td>
                    <td className="py-2.5">
                      {r.valid ? (
                        <span className="inline-flex items-center gap-1 text-success">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Ready
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-error">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          {r.errors.join(" · ")}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
