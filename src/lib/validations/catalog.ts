import { z } from "zod";

export const productConditionSchema = z.enum(["new", "used", "refurbished"]);
export const productStatusSchema = z.enum(["draft", "published", "archived"]);
export const shippingClassSchema = z.enum([
  "parcel",
  "freight_ltl",
  "local_pickup_only",
]);

export const productWriteSchema = z
  .object({
    sku: z.string().trim().min(2, "SKU is required.").max(80),
    mpn: z.string().trim().max(120).optional().nullable(),
    crossReferenceMpns: z.array(z.string().trim().min(1)).default([]),
    name: z.string().trim().min(3, "Product title is required.").max(240),
    slug: z
      .string()
      .trim()
      .min(2, "URL slug is required.")
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must use lowercase letters, numbers, and hyphens."),
    brandId: z.string().uuid().optional().nullable(),
    categoryId: z.string().uuid().optional().nullable(),
    partSystem: z.string().trim().max(80).optional().nullable(),
    partType: z.string().trim().max(120).optional().nullable(),
    condition: productConditionSchema.default("new"),
    status: productStatusSchema.default("draft"),
    shortDescription: z.string().trim().max(500).optional().nullable(),
    description: z.string().trim().optional().nullable(),
    specifications: z.record(z.string(), z.string()).default({}),
    priceCents: z.number().int().min(0, "Price must be 0 or greater."),
    salePriceCents: z.number().int().min(0).optional().nullable(),
    costCents: z.number().int().min(0).optional().nullable(),
    shippingClass: shippingClassSchema.default("parcel"),
    weightLbs: z.number().min(0).optional().nullable(),
    isFeatured: z.boolean().default(false),
    isBestseller: z.boolean().default(false),
    moonpayEligible: z.boolean().default(true),
    usedYear: z.number().int().min(1970).max(2100).optional().nullable(),
    usedHours: z.number().int().min(0).optional().nullable(),
    usedInspectionNotes: z.string().trim().optional().nullable(),
    seoTitle: z.string().trim().max(160).optional().nullable(),
    seoDescription: z.string().trim().max(320).optional().nullable(),
    quantityOnHand: z.number().int().min(0).default(0),
    reorderPoint: z.number().int().min(0).default(5),
    warehouseBin: z.string().trim().max(80).optional().nullable(),
    compatibleModelIds: z.array(z.string().uuid()).default([]),
  })
  .refine(
    (data) =>
      data.salePriceCents == null || data.salePriceCents <= data.priceCents,
    {
      message: "Sale price cannot exceed regular price.",
      path: ["salePriceCents"],
    }
  );

export type ProductWriteInput = z.infer<typeof productWriteSchema>;
