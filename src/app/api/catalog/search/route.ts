import { NextResponse, type NextRequest } from "next/server";
import {
  getStorefrontAutocomplete,
  searchStorefrontCatalog,
} from "@/lib/data/catalog-repository";
import type { StorefrontDepartmentKey } from "@/lib/data/dev-storefront";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const mode = searchParams.get("mode");
  const q = searchParams.get("q") ?? "";

  if (mode === "autocomplete") {
    const payload = await getStorefrontAutocomplete(q);
    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "private, max-age=15",
      },
    });
  }

  const brand = searchParams.get("brand") ?? undefined;
  const condition = searchParams.get("condition") ?? undefined;
  const rawDept = searchParams.get("department");
  const validDepts = new Set<StorefrontDepartmentKey>([
    "new-mowers",
    "used-mowers",
    "new-parts",
    "used-parts",
  ]);
  const department =
    rawDept && validDepts.has(rawDept as StorefrontDepartmentKey)
      ? (rawDept as StorefrontDepartmentKey)
      : undefined;
  const limitParam = Number(searchParams.get("limit") ?? "48");
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(1, limitParam), 100)
    : 48;

  const results = await searchStorefrontCatalog({
    q: q || undefined,
    brand,
    department,
    condition,
    limit,
  });

  return NextResponse.json({
    count: results.length,
    products: results,
  });
}
