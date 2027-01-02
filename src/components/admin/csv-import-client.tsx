"use client";

import {
  useMemo,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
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
  ChevronDown,
  Copy,
  Check,
  X,
  RefreshCw,
  ArrowRight,
  Link2,
  ClipboardPaste,
  Recycle,
} from "lucide-react";
import { UrlImportPanel } from "./url-import-panel";
import { SmartPastePanel } from "./smart-paste-panel";
import { JunkyardImportPanel } from "./junkyard-import-panel";

interface PreviewRow {
  rowNumber: number;
  sku: string;
  name: string;
  brandName: string | null;
  categoryName: string | null;
  priceDollars: number | null;
  quantityOnHand: number | null;
  matchedModelsCount?: number;
  action: "create" | "update" | "error";
  valid: boolean;
  errors: string[];
}

interface CsvImportClientProps {
  totalCatalogProducts: number;
  brands: Array<{ name: string; slug: string }>;
  categories: Array<{ name: string; slug: string }>;
  initialTab?: "url" | "paste" | "csv" | "junkyard";
}

const EXPORT_OPTIONS = [
  { key: "all", label: "Full Catalog (All Departments)" },
  { key: "new-mowers", label: "New Mowers Only" },
  { key: "used-mowers", label: "Used Mowers Only" },
  { key: "engines", label: "Engines Only (/engines)" },
  { key: "new-parts", label: "New OEM Parts Only" },
  { key: "used-parts", label: "Used OEM Parts Only" },
] as const;

function parseCsvText(rawText: string): Array<Record<string, string>> {
  // Strip UTF-8 BOM prepended by Excel/Sheets
  const csvText = rawText.replace(/^\uFEFF/, "");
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

  const headers = headerRow.map((h) =>
    h
      .replace(/^\uFEFF/, "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "_")
  );
  return nonEmpty.slice(1).map((values) => {
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      if (header) {
        obj[header] = (values[idx] ?? "").trim();
      }
    });
    return obj;
  });
}

export function CsvImportClient({
  totalCatalogProducts,
  brands,
  categories,
  initialTab = "url",
}: CsvImportClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"url" | "paste" | "csv" | "junkyard">(
    initialTab
  );
  const [exportDept, setExportDept] = useState<string>("all");
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<Array<Record<string, string>>>(
    []
  );
  const [preview, setPreview] = useState<{
    totalRows: number;
    validCount: number;
    createCount: number;
    updateCount: number;
    errorCount: number;
    results: PreviewRow[];
  } | null>(null);
  const [previewFilter, setPreviewFilter] = useState<
    "all" | "create" | "update" | "error"
  >("all");
  const [importSummary, setImportSummary] = useState<{
    createdCount: number;
    updatedCount: number;
    importErrors: Array<{ rowNumber: number; sku: string; error: string }>;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const processCsvFile = async (file: File) => {
    setError(null);
    setImportSummary(null);
    setPreviewFilter("all");
    setFileName(file.name);

    try {
      const text = await file.text();
      const rows = parseCsvText(text);
      if (rows.length === 0) {
        setPreview(null);
        setParsedRows([]);
        setError(
          "No data rows found in CSV. Make sure Row 1 has column headers (sku, name, price_dollars...) and Row 2+ has your products."
        );
        return;
      }

      if (rows.length > 1000) {
        setPreview(null);
        setParsedRows([]);
        setError(
          `This CSV has ${rows.length} rows. Please split uploads into batches of up to 1,000 rows per file.`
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
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await processCsvFile(file);
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv") && file.type !== "text/csv") {
      setError("Please drop a .csv spreadsheet file.");
      return;
    }
    await processCsvFile(file);
  };

  const resetUpload = () => {
    setFileName(null);
    setParsedRows([]);
    setPreview(null);
    setImportSummary(null);
    setError(null);
    setPreviewFilter("all");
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

  const downloadErrorReport = () => {
    if (!preview) return;
    const failed = preview.results.filter((r) => !r.valid);
    if (failed.length === 0) return;
    const header = "row_number,sku,name,errors\n";
    const lines = failed
      .map(
        (r) =>
          `${r.rowNumber},"${r.sku.replace(/"/g, '""')}","${r.name.replace(
            /"/g,
            '""'
          )}","${r.errors.join("; ").replace(/"/g, '""')}"`
      )
      .join("\n");
    const blob = new Blob([header + lines], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "turfcraft-csv-errors.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const copySlug = (slug: string) => {
    navigator.clipboard?.writeText(slug);
    setCopiedSlug(slug);
    setTimeout(() => {
      setCopiedSlug((curr) => (curr === slug ? null : curr));
    }, 1500);
  };

  const filteredPreviewRows = useMemo(() => {
    if (!preview) return [];
    if (previewFilter === "all") return preview.results;
    return preview.results.filter((r) => r.action === previewFilter);
  }, [preview, previewFilter]);

  return (
    <div className="flex flex-col gap-5">
      {/* Clean Page Header */}
      <div className="flex flex-col justify-between gap-3.5 sm:flex-row sm:items-end">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 font-body text-[12.5px] font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Products
          </Link>
          <h1 className="mt-1 font-headline text-[24px] font-bold tracking-[-0.02em] text-on-surface sm:text-[28px]">
            Bulk Product Import &amp; Export
          </h1>
          <p className="mt-1 font-body text-[13.5px] text-on-surface-variant">
            Smart-import up to 200 products from partner URLs, paste raw listings, upload CSVs, or import salvage donor machines to /junkyard — with automatic 45-brand &amp; 1,835-model detection ({totalCatalogProducts} live products).
          </p>
        </div>

        {/* Clean Four-Mode Switcher */}
        <div
          role="tablist"
          aria-label="Import mode"
          className="inline-flex flex-wrap self-start rounded-lg border border-outline-variant bg-surface p-1 shadow-xs sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "url"}
            onClick={() => setActiveTab("url")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 font-body text-[13px] font-semibold transition-colors ${
              activeTab === "url"
                ? "bg-primary text-white shadow-xs"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            <span>Partner URLs</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "paste"}
            onClick={() => setActiveTab("paste")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 font-body text-[13px] font-semibold transition-colors ${
              activeTab === "paste"
                ? "bg-primary text-white shadow-xs"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            <span>Smart Paste</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "junkyard"}
            onClick={() => setActiveTab("junkyard")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 font-body text-[13px] font-semibold transition-colors ${
              activeTab === "junkyard"
                ? "bg-primary text-white shadow-xs"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Recycle className="h-3.5 w-3.5" />
            <span>Junkyard Donor</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "csv"}
            onClick={() => setActiveTab("csv")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 font-body text-[13px] font-semibold transition-colors ${
              activeTab === "csv"
                ? "bg-primary text-white shadow-xs"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>CSV Import / Export</span>
          </button>
        </div>
      </div>

      {activeTab === "url" ? (
        <UrlImportPanel
          brands={brands}
          categories={categories}
          onSwitchToSmartPaste={() => setActiveTab("paste")}
        />
      ) : activeTab === "paste" ? (
        <SmartPastePanel brands={brands} categories={categories} />
      ) : activeTab === "junkyard" ? (
        <JunkyardImportPanel brands={brands} />
      ) : (
        <>

      {/* Band 1: Two-Card Action Strip (Template & Export) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Card A: Sample Template */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-container/80 text-primary">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-headline text-[15.5px] font-semibold text-on-surface">
                1. Start With a Clean Template
              </h2>
              <p className="mt-0.5 font-body text-[12.5px] text-on-surface-variant">
                Includes a sample New Mower and OEM Part row with exact column names. Existing SKUs update safely without creating duplicates.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                window.location.assign("/api/admin/products/csv?mode=template")
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-4 py-2 font-body text-[13px] font-semibold text-on-surface shadow-xs transition-colors hover:border-primary hover:text-primary"
            >
              <Download className="h-4 w-4 text-primary" />
              Download Sample CSV
            </button>
          </div>
        </div>

        {/* Card B: Export Current Catalog */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-outline-variant/90 bg-surface p-5 shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-charcoal text-accent">
              <Download className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-headline text-[15.5px] font-semibold text-on-surface">
                Export Live Catalog
              </h2>
              <p className="mt-0.5 font-body text-[12.5px] text-on-surface-variant">
                Download your current prices, stock counts, and SKUs—edit in Excel, then re-upload below to bulk update.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              value={exportDept}
              onChange={(e) => setExportDept(e.target.value)}
              aria-label="Choose department to export"
              className="flex-1 rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 font-body text-[13px] text-on-surface"
            >
              {EXPORT_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                window.location.assign(
                  `/api/admin/products/csv?mode=export&dept=${encodeURIComponent(
                    exportDept
                  )}`
                )
              }
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-charcoal px-4 py-2 font-body text-[13px] font-semibold text-white transition-colors hover:bg-primary"
            >
              <Download className="h-4 w-4 text-accent" />
              Export CSV
            </button>
          </div>
        </div>
      </div>

      {/* Band 2: Drag-and-Drop CSV Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-7 text-center transition-colors sm:p-10 ${
          dragActive
            ? "border-primary bg-primary-container/30"
            : "border-outline-variant bg-surface hover:border-primary/45"
        }`}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-container/70 text-primary">
          {busy ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <Upload className="h-6 w-6" />
          )}
        </div>

        <h2 className="mt-3 font-headline text-[17px] font-bold text-on-surface">
          {fileName
            ? `Loaded: ${fileName}`
            : "2. Drag & Drop Your CSV Here, or Click to Browse"}
        </h2>
        <p className="mt-1 max-w-xl font-body text-[13px] text-on-surface-variant">
          Every row is validated automatically before anything touches your database. Accepts both slugs (<code className="font-mono text-[12px]">john-deere</code>) and full names (<code className="font-mono text-[12px]">John Deere</code>), plus <code className="font-mono text-[12px]">$</code> signs in prices.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-body text-[13.5px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] duration-150 hover:bg-secondary active:scale-[0.97]">
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            <span>
              {busy
                ? "Validating CSV..."
                : fileName
                  ? "Choose Different CSV"
                  : "Select CSV File"}
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              disabled={busy}
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
          {fileName && !busy && (
            <button
              type="button"
              onClick={resetUpload}
              className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface px-4 py-2.5 font-body text-[13px] font-semibold text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-error/30 bg-error-container px-4 py-3 font-body text-[13px] text-on-error-container">
          <span className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Import Complete Banner */}
      {importSummary && (
        <div className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary-container/80 p-5 text-on-primary-container">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-headline text-[17px] font-bold">
              <CheckCircle2 className="h-5 w-5" />
              Import Complete &amp; Synced Live
            </div>
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 font-body text-[13px] font-semibold text-white hover:bg-secondary"
            >
              View Products
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <p className="font-body text-[13.5px]">
            Created <strong>{importSummary.createdCount}</strong> new{" "}
            {importSummary.createdCount === 1 ? "product" : "products"} and
            updated <strong>{importSummary.updatedCount}</strong> existing{" "}
            {importSummary.updatedCount === 1 ? "product" : "products"}.
          </p>
          {importSummary.importErrors.length > 0 && (
            <div className="rounded-lg border border-error/25 bg-surface/90 p-3 text-error">
              <p className="font-body text-[12.5px] font-semibold">
                {importSummary.importErrors.length} rows failed during database write:
              </p>
              <ul className="mt-1 list-disc pl-5 font-body text-[12px]">
                {importSummary.importErrors.map((e) => (
                  <li key={`${e.rowNumber}-${e.sku}`}>
                    Row #{e.rowNumber} ({e.sku}): {e.error}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Band 3: Validation Preview & Commit */}
      {preview && (
        <section className="overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
          {/* Preview Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-outline-variant/80 p-5 lg:flex-row lg:items-center">
            <div>
              <h2 className="font-headline text-[17px] font-bold text-on-surface">
                3. Review Validation Preview ({preview.totalRows} rows)
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewFilter("all")}
                  className={`rounded-md px-2.5 py-1 font-body text-[12px] font-semibold transition-colors ${
                    previewFilter === "all"
                      ? "bg-charcoal text-white"
                      : "bg-surface-container text-on-surface-variant"
                  }`}
                >
                  All ({preview.totalRows})
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewFilter("create")}
                  className={`rounded-md px-2.5 py-1 font-body text-[12px] font-semibold transition-colors ${
                    previewFilter === "create"
                      ? "bg-primary text-white"
                      : "bg-emerald-50 text-emerald-800"
                  }`}
                >
                  Create New ({preview.createCount})
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewFilter("update")}
                  className={`rounded-md px-2.5 py-1 font-body text-[12px] font-semibold transition-colors ${
                    previewFilter === "update"
                      ? "bg-amber-600 text-white"
                      : "bg-amber-100 text-amber-900"
                  }`}
                >
                  Update Existing ({preview.updateCount})
                </button>
                {preview.errorCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setPreviewFilter("error")}
                    className={`rounded-md px-2.5 py-1 font-body text-[12px] font-semibold transition-colors ${
                      previewFilter === "error"
                        ? "bg-error text-white"
                        : "bg-error-container text-error"
                    }`}
                  >
                    Errors ({preview.errorCount})
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {preview.errorCount > 0 && (
                <button
                  type="button"
                  onClick={downloadErrorReport}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-error/35 bg-surface px-3.5 py-2.5 font-body text-[12.5px] font-semibold text-error hover:bg-error-container"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Errors
                </button>
              )}
              <button
                type="button"
                disabled={busy || preview.validCount === 0}
                onClick={commitImport}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-body text-[13.5px] font-semibold text-on-primary shadow-xs transition-[transform,background-color] hover:bg-secondary active:scale-[0.97] disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                <span>
                  Import {preview.validCount} Valid{" "}
                  {preview.validCount === 1 ? "Row" : "Rows"}
                </span>
              </button>
            </div>
          </div>

          {/* Mobile Preview Cards */}
          <div className="divide-y divide-outline-variant/70 md:hidden">
            {filteredPreviewRows.map((r) => (
              <div key={`${r.rowNumber}-${r.sku}`} className="flex flex-col gap-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11.5px] font-semibold text-on-surface-variant">
                    Row #{r.rowNumber} · {r.sku || "NO SKU"}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 font-body text-[11px] font-semibold uppercase ${
                      r.action === "create"
                        ? "bg-emerald-50 text-emerald-800"
                        : r.action === "update"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-error-container text-error"
                    }`}
                  >
                    {r.action}
                  </span>
                </div>
                <p className="font-body text-[13.5px] font-semibold text-on-surface">
                  {r.name || "Untitled Row"}
                </p>
                {r.valid ? (
                  <p className="font-mono text-[11.5px] text-on-surface-variant">
                    {r.priceDollars != null ? `$${r.priceDollars.toFixed(2)}` : "—"} ·
                    Qty {r.quantityOnHand ?? 0}
                    {r.brandName ? ` · ${r.brandName}` : ""}
                  </p>
                ) : (
                  <p className="flex items-start gap-1.5 font-body text-[12px] text-error">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{r.errors.join(" · ")}</span>
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Preview Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left font-body text-[13px]">
              <thead className="border-b border-outline-variant/80 bg-surface-container-low/70 text-[11.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                <tr>
                  <th className="px-4 py-3">Row</th>
                  <th className="px-4 py-3">SKU &amp; Product</th>
                  <th className="px-4 py-3">Brand / Category</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Validation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/70">
                {filteredPreviewRows.map((r) => (
                  <tr
                    key={`${r.rowNumber}-${r.sku}`}
                    className={
                      r.valid ? "hover:bg-surface-container-low/60" : "bg-error-container/25"
                    }
                  >
                    <td className="px-4 py-3 font-mono text-[12px] text-on-surface-variant">
                      #{r.rowNumber}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-on-surface">
                        {r.name || "—"}
                      </div>
                      <div className="font-mono text-[11px] text-on-surface-variant">
                        {r.sku || "Missing SKU"}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[12.5px] text-on-surface-variant">
                      <div>
                        {[r.brandName, r.categoryName].filter(Boolean).join(" · ") ||
                          "—"}
                      </div>
                      {(r.matchedModelsCount ?? 0) > 0 && (
                        <span className="mt-0.5 inline-block rounded bg-sky-50 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-sky-900">
                          {r.matchedModelsCount} model
                          {r.matchedModelsCount === 1 ? "" : "s"} matched
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-on-surface">
                      {r.priceDollars != null
                        ? `$${r.priceDollars.toFixed(2)}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-on-surface">
                      {r.quantityOnHand ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-md px-2 py-0.5 font-body text-[11px] font-semibold uppercase ${
                          r.action === "create"
                            ? "bg-emerald-50 text-emerald-800"
                            : r.action === "update"
                              ? "bg-amber-100 text-amber-900"
                              : "bg-error-container text-error"
                        }`}
                      >
                        {r.action}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {r.valid ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Ready
                        </span>
                      ) : (
                        <span className="inline-flex items-start gap-1 text-error">
                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{r.errors.join(" · ")}</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Collapsible Reference Guide: Valid Brand & Category Slugs */}
      <section className="overflow-hidden rounded-xl border border-outline-variant/90 bg-surface shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
        <button
          type="button"
          onClick={() => setGuideOpen((o) => !o)}
          className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-surface-container-low/60"
        >
          <div>
            <span className="block font-headline text-[15px] font-semibold text-on-surface">
              Column Guide &amp; Valid Brand / Category Reference
            </span>
            <span className="font-body text-[12.5px] text-on-surface-variant">
              Click to view supported columns and copy exact slugs for your spreadsheet
            </span>
          </div>
          <ChevronDown
            className={`h-4 w-4 text-on-surface-variant transition-transform duration-150 ${
              guideOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {guideOpen && (
          <div className="grid grid-cols-1 gap-6 border-t border-outline-variant/80 p-5 lg:grid-cols-2">
            <div>
              <h3 className="font-body text-[12.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Valid Brands ({brands.length}) — tap to copy
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {brands.map((b) => (
                  <button
                    key={b.slug}
                    type="button"
                    onClick={() => copySlug(b.slug)}
                    className="inline-flex items-center gap-1 rounded-md border border-outline-variant bg-surface-container-low px-2 py-1 font-mono text-[11px] text-on-surface hover:border-primary hover:text-primary"
                  >
                    <span>{b.slug}</span>
                    {copiedSlug === b.slug ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3 opacity-45" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-body text-[12.5px] font-semibold uppercase tracking-wider text-on-surface-variant">
                Valid Categories ({categories.length}) — tap to copy
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {categories.map((c) => (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => copySlug(c.slug)}
                    className="inline-flex items-center gap-1 rounded-md border border-outline-variant bg-surface-container-low px-2 py-1 font-mono text-[11px] text-on-surface hover:border-primary hover:text-primary"
                  >
                    <span>{c.slug}</span>
                    {copiedSlug === c.slug ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3 opacity-45" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
}
