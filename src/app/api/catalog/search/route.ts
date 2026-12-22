import { NextResponse, type NextRequest } from "next/server";
import { searchStorefrontCatalog } from "@/lib/data/catalog-repository";
import type { StorefrontDepartmentKey } from "@/lib/data/dev-storefront";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const q = searchParams.get("q") ?? undefined;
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
    q,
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
