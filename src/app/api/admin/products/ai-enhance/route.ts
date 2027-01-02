import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { handleAdminApiError, requireAdminApi } from "@/lib/admin/server";
import {
  enhanceJunkyardDonorWithGemini,
  enhanceProductWithGemini,
  isGeminiConfigured,
} from "@/lib/admin/gemini-import-ai";
import {
  detectCompatibleModelSlugs,
  extractEngineSpecifications,
  matchSmartBrandSlug,
} from "@/lib/admin/import-intelligence";

export const maxDuration = 60;

const productInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2).max(240),
  brandSlug: z.string().trim().max(120).optional().default(""),
  department: z.string().trim().max(40).optional().default("auto"),
  condition: z.string().trim().max(30).optional().default("new"),
  sku: z.string().trim().max(80).optional().default(""),
  mpn: z.string().trim().max(80).optional().default(""),
  priceDollars: z.number().optional().default(0),
  description: z.string().max(12_000).optional().default(""),
  specifications: z.record(z.string(), z.string()).optional().default({}),
  compatibleModelSlugs: z.array(z.string()).optional().default([]),
});

const requestSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("product"),
    items: z.array(productInputSchema).min(1).max(15),
  }),
  z.object({
    mode: z.literal("junkyard"),
    rawText: z.string().max(15_000).optional().default(""),
    year: z.number().int().min(1960).max(2100),
    brandName: z.string().trim().min(1).max(120),
    model: z.string().trim().min(1).max(140),
    equipmentType: z.string().trim().min(2).max(80),
    deckSize: z.string().trim().max(60),
    engineInfo: z.string().trim().max(160),
    donorReason: z.string().trim().max(500),
    goodParts: z.array(z.string()).default([]),
  }),
]);

export async function GET() {
  try {
    await requireAdminApi("products.write");
    return NextResponse.json({ enabled: isGeminiConfigured() });
  } catch (error) {
    return handleAdminApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { db } = await requireAdminApi("products.write");

    if (!isGeminiConfigured()) {
      return NextResponse.json(
        {
          error:
            "AI SEO Enhance is not active yet — add GEMINI_API_KEY in your environment variables.",
        },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid AI enhance request." },
        { status: 400 }
      );
    }

    const { data: brands } = await db
      .from("brands")
      .select("id, name, slug")
      .eq("is_active", true);
    const brandList = brands ?? [];

    if (parsed.data.mode === "junkyard") {
      const d = parsed.data;
      const enhanced = await enhanceJunkyardDonorWithGemini(d);
      const brandSlug = matchSmartBrandSlug({
        detectedBrand: enhanced.brandName,
        title: `${enhanced.year} ${enhanced.brandName} ${enhanced.model}`,
        description: `${enhanced.donorReason} ${d.rawText}`,
        departmentTarget: "used-mowers",
        brands: brandList,
      });
      const matchedBrand = brandList.find((b) => b.slug === brandSlug);
      return NextResponse.json({
        donor: {
          ...enhanced,
          brandSlug,
          brandName: matchedBrand?.name ?? enhanced.brandName,
        },
      });
    }

    // Mode: product (fast concurrent batch; UI chunks up to 200 items in batches of 6)
    const items = parsed.data.items;
    const results: Array<{
      id: string | undefined;
      name: string;
      brandSlug: string;
      shortDescription: string;
      description: string;
      specifications: Record<string, string>;
      crossReferenceMpns: string[];
      compatibleModelSlugs: string[];
      usedYear: number | null;
      usedHours: number | null;
    }> = [];
    const errors: Array<{ id?: string; name: string; error: string }> = [];

    const concurrency = Math.min(3, items.length);
    let cursor = 0;

    await Promise.all(
      Array.from({ length: concurrency }, async () => {
        while (cursor < items.length) {
          const item = items[cursor++]!;
          try {
            const brandObj = brandList.find((b) => b.slug === item.brandSlug);
            const enhanced = await enhanceProductWithGemini({
              name: item.name,
              brandName: brandObj?.name,
              department: item.department,
              condition: item.condition,
              sku: item.sku,
              mpn: item.mpn,
              priceDollars: item.priceDollars,
              description: item.description,
              specifications: item.specifications,
            });

            const resolvedBrandSlug =
              item.brandSlug ||
              matchSmartBrandSlug({
                detectedBrand: null,
                title: enhanced.name,
                description: `${enhanced.description} ${enhanced.detectedModelHints.join(" ")}`,
                departmentTarget:
                  item.department === "engines" ? "engines" : "auto",
                brands: brandList,
              });

            const mergedSpecs =
              item.department === "engines"
                ? extractEngineSpecifications(
                    `${enhanced.name}\n${enhanced.description}`,
                    enhanced.specifications
                  )
                : enhanced.specifications;

            const autoModels = detectCompatibleModelSlugs({
              brandSlug: resolvedBrandSlug,
              name: `${enhanced.name} ${enhanced.detectedModelHints.join(" ")}`,
              mpn: item.mpn,
              sku: item.sku,
              description: enhanced.description,
              specifications: mergedSpecs,
            });

            const mergedModels = Array.from(
              new Set([...item.compatibleModelSlugs, ...autoModels])
            ).slice(0, 30);

            results.push({
              id: item.id,
              name: enhanced.name,
              brandSlug: resolvedBrandSlug,
              shortDescription: enhanced.shortDescription,
              description: enhanced.description,
              specifications: mergedSpecs,
              crossReferenceMpns: enhanced.crossReferenceMpns,
              compatibleModelSlugs: mergedModels,
              usedYear: enhanced.usedYear,
              usedHours: enhanced.usedHours,
            });
          } catch (err) {
            errors.push({
              id: item.id,
              name: item.name,
              error:
                err instanceof Error ? err.message : "AI SEO Enhance failed.",
            });
          }
        }
      })
    );

    if (results.length === 0 && errors.length > 0) {
      return NextResponse.json(
        { error: errors[0]!.error, items: [], errors },
        { status: 502 }
      );
    }

    return NextResponse.json({ items: results, errors });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
