import { z } from "zod";

export const addressSchema = z.object({
  label: z.string().trim().max(60).optional().nullable(),
  fullName: z.string().trim().min(2, "Recipient name is required.").max(120),
  company: z.string().trim().max(150).optional().nullable(),
  line1: z.string().trim().min(3, "Street address is required.").max(200),
  line2: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().min(2, "City is required.").max(100),
  state: z.string().trim().min(2, "State is required.").max(60),
  postalCode: z.string().trim().min(3, "ZIP / Postal code is required.").max(20),
  country: z.string().trim().min(2).max(2).default("US"),
  phone: z.string().trim().max(40).optional().nullable(),
  isDefaultShipping: z.boolean().default(false),
  isDefaultBilling: z.boolean().default(false),
});

export const cartItemUpdateSchema = z.object({
  productId: z.string().uuid("Invalid product ID."),
  quantity: z.number().int().min(0).max(999),
});

export const couponCodeSchema = z
  .string()
  .trim()
  .min(2, "Enter a coupon code.")
  .max(40)
  .transform((v) => v.toUpperCase());

export const tradeInRequestSchema = z.object({
  customerName: z.string().trim().min(2, "Name is required.").max(120),
  customerEmail: z.string().trim().email("Valid email is required."),
  customerPhone: z.string().trim().max(40).optional().nullable(),
  brandName: z.string().trim().min(2, "Manufacturer is required.").max(80),
  modelNumber: z.string().trim().min(2, "Model number is required.").max(100),
  equipmentYear: z.number().int().min(1970).max(2100).optional().nullable(),
  estimatedHours: z.number().int().min(0).max(50000).optional().nullable(),
  conditionSummary: z.string().trim().max(300).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  source: z.string().trim().max(60).default("homepage"),
});

export type AddressInput = z.infer<typeof addressSchema>;
export type CartItemUpdateInput = z.infer<typeof cartItemUpdateSchema>;
export type TradeInRequestInput = z.infer<typeof tradeInRequestSchema>;
