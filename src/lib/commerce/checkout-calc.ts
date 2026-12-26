import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  MoonPayConfig,
  ProductCondition,
  ShippingClass,
} from "@/types/database";

export interface CheckoutItemRequest {
  productId: string;
  quantity: number;
}

export interface PricedCheckoutItem {
  productId: string;
  sku: string;
  mpn: string | null;
  name: string;
  slug: string;
  condition: ProductCondition;
  shippingClass: ShippingClass;
  imageUrl: string | null;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  availableStock: number;
}

export interface ComputedShippingMethod {
  id: string;
  code: string;
  name: string;
  description: string;
  shippingClass: ShippingClass;
  rateCents: number;
  isPickup: boolean;
  estimatedDaysMin: number | null;
  estimatedDaysMax: number | null;
}

export interface CheckoutQuote {
  items: PricedCheckoutItem[];
  hasFreightLtl: boolean;
  hasLocalPickupOnly: boolean;
  shippingMethods: ComputedShippingMethod[];
  selectedShippingMethod: ComputedShippingMethod;
  subtotalCents: number;
  couponId: string | null;
  couponCode: string | null;
  discountCents: number;
  shippingCents: number;
  taxRateBps: number;
  taxExemptApplied: boolean;
  taxCents: number;
  totalCents: number;
  currency: string;
  moonpayConfig: MoonPayConfig;
  storeName: string;
  supportEmail: string;
  supportPhone: string;
  addressLine: string;
}

const DEFAULT_MOONPAY_CONFIG: MoonPayConfig = {
  enabled: false,
  mode: "sandbox",
  min_order_cents: 15000,
  max_order_cents: 500000,
  enabled_regions: ["OH", "IN", "MI", "PA", "TX"],
  restricted_regions: ["NY", "HI"],
  settlement_mode: "pending_merchant_approval",
};

export function parseMoonPayConfig(raw: unknown): MoonPayConfig {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return DEFAULT_MOONPAY_CONFIG;
  }
  const obj = raw as Record<string, unknown>;
  return {
    enabled: Boolean(obj.enabled),
    mode: obj.mode === "live" ? "live" : "sandbox",
    min_order_cents: Number(obj.min_order_cents) || 15000,
    max_order_cents: Number(obj.max_order_cents) || 500000,
    enabled_regions: Array.isArray(obj.enabled_regions)
      ? obj.enabled_regions.map(String)
      : DEFAULT_MOONPAY_CONFIG.enabled_regions,
    restricted_regions: Array.isArray(obj.restricted_regions)
      ? obj.restricted_regions.map(String)
      : DEFAULT_MOONPAY_CONFIG.restricted_regions,
    settlement_mode:
      typeof obj.settlement_mode === "string"
        ? obj.settlement_mode
        : DEFAULT_MOONPAY_CONFIG.settlement_mode,
  };
}

/**
 * Computes authoritative server-side pricing, stock validation, shipping options,
 * coupon discount, and sales tax directly from PostgreSQL.
 * Never trusts any price, shipping cost, or discount sent from the browser.
 */
export async function computeServerCheckoutQuote(params: {
  db: SupabaseClient<Database>;
  items: CheckoutItemRequest[];
  shippingMethodCode?: string | null;
  couponCode?: string | null;
  shippingState?: string | null;
  userId?: string | null;
}): Promise<CheckoutQuote> {
  const { db, items, shippingMethodCode, couponCode, shippingState, userId } =
    params;

  if (!items.length) {
    throw new Error("Your cart is empty.");
  }

  // Merge duplicate productIds
  const qtyByProductId = new Map<string, number>();
  for (const item of items) {
    if (!item.productId || item.quantity <= 0) continue;
    qtyByProductId.set(
      item.productId,
      (qtyByProductId.get(item.productId) ?? 0) + item.quantity
    );
  }
  const productIds = Array.from(qtyByProductId.keys());
  if (!productIds.length) {
    throw new Error("No valid items in cart.");
  }

  const [productsRes, invRes, imgsRes, settingsRes, zonesRes, methodsRes, profileRes] =
    await Promise.all([
      db
        .from("products")
        .select(
          "id, sku, mpn, name, slug, condition, status, price_cents, sale_price_cents, shipping_class"
        )
        .in("id", productIds),
      db
        .from("inventory")
        .select("product_id, quantity_on_hand, track_inventory, allow_backorder")
        .in("product_id", productIds),
      db
        .from("product_images")
        .select("product_id, url, is_primary, sort_order")
        .in("product_id", productIds)
        .order("is_primary", { ascending: false })
        .order("sort_order", { ascending: true }),
      db.from("store_settings").select("*").eq("id", 1).maybeSingle(),
      db.from("shipping_zones").select("*").eq("is_active", true),
      db
        .from("shipping_methods")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      userId
        ? db
            .from("profiles")
            .select("tax_exempt, segment")
            .eq("id", userId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  const productMap = new Map((productsRes.data ?? []).map((p) => [p.id, p]));
  const invMap = new Map((invRes.data ?? []).map((i) => [i.product_id, i]));
  const imgMap = new Map<string, string>();
  for (const img of imgsRes.data ?? []) {
    if (!imgMap.has(img.product_id)) imgMap.set(img.product_id, img.url);
  }

  const pricedItems: PricedCheckoutItem[] = [];
  for (const [productId, quantity] of qtyByProductId.entries()) {
    const prod = productMap.get(productId);
    if (!prod || prod.status !== "published") {
      throw new Error(
        "One or more items in your cart are no longer available."
      );
    }

    const inv = invMap.get(productId);
    const track = inv?.track_inventory ?? true;
    const allowBackorder = inv?.allow_backorder ?? false;
    const available = inv?.quantity_on_hand ?? 0;

    if (track && !allowBackorder && available < quantity) {
      throw new Error(
        `Insufficient stock for "${prod.name}" (only ${available} available).`
      );
    }

    const unitPriceCents =
      prod.sale_price_cents != null && prod.sale_price_cents >= 0
        ? prod.sale_price_cents
        : prod.price_cents;

    pricedItems.push({
      productId: prod.id,
      sku: prod.sku,
      mpn: prod.mpn,
      name: prod.name,
      slug: prod.slug,
      condition: prod.condition,
      shippingClass: prod.shipping_class,
      imageUrl: imgMap.get(prod.id) ?? null,
      unitPriceCents,
      quantity,
      lineTotalCents: unitPriceCents * quantity,
      availableStock: available,
    });
  }

  const subtotalCents = pricedItems.reduce(
    (sum, item) => sum + item.lineTotalCents,
    0
  );
  const hasFreightLtl = pricedItems.some(
    (item) => item.shippingClass === "freight_ltl"
  );
  const hasLocalPickupOnly = pricedItems.some(
    (item) => item.shippingClass === "local_pickup_only"
  );

  // Coupon evaluation
  let couponId: string | null = null;
  let normalizedCouponCode: string | null = null;
  let discountCents = 0;

  if (couponCode && couponCode.trim()) {
    const cleanCode = couponCode.trim().toUpperCase();
    const { data: coupon } = await db
      .from("coupons")
      .select("*")
      .eq("code", cleanCode)
      .eq("is_active", true)
      .maybeSingle();

    if (coupon) {
      const now = Date.now();
      const started = !coupon.starts_at || new Date(coupon.starts_at).getTime() <= now;
      const notExpired =
        !coupon.expires_at || new Date(coupon.expires_at).getTime() >= now;
      const underLimit =
        coupon.usage_limit === null || coupon.usage_count < coupon.usage_limit;
      const meetsMin = subtotalCents >= coupon.min_order_cents;

      if (started && notExpired && underLimit && meetsMin) {
        couponId = coupon.id;
        normalizedCouponCode = coupon.code;
        if (coupon.discount_type === "percentage") {
          discountCents = Math.round(
            (subtotalCents * coupon.discount_value) / 100
          );
        } else {
          discountCents = coupon.discount_value;
        }
        if (
          coupon.max_discount_cents !== null &&
          discountCents > coupon.max_discount_cents
        ) {
          discountCents = coupon.max_discount_cents;
        }
        discountCents = Math.min(discountCents, subtotalCents);
      }
    }
  }

  const settings = settingsRes.data;
  const freeGroundThreshold = settings?.free_ground_threshold_cents ?? 9900;
  const flatLtlRate = settings?.flat_ltl_rate_cents ?? 14500;
  const willCallEnabled = settings?.will_call_enabled ?? true;
  const defaultTaxBps = settings?.default_tax_rate_bps ?? 725;
  const addressLine =
    settings?.address_line ?? "66 North Kniffin Street, Greenwich, OH 44837";

  // Match active zone by state or default
  const upperState = shippingState?.trim().toUpperCase() ?? "";
  const zones = zonesRes.data ?? [];
  const matchedZone =
    zones.find((z) => upperState && z.states.includes(upperState)) ??
    zones.find((z) => z.is_default) ??
    zones[0];

  const dbMethods = (methodsRes.data ?? []).filter(
    (m) => !matchedZone || m.zone_id === matchedZone.id
  );

  // Filter methods compatible with cart's heaviest shipping class
  const shippingMethods: ComputedShippingMethod[] = [];

  for (const m of dbMethods) {
    if (m.is_pickup && !willCallEnabled) continue;
    if (hasLocalPickupOnly && !m.is_pickup) continue;
    if (hasFreightLtl && !m.is_pickup && m.shipping_class === "parcel") {
      continue;
    }
    if (!hasFreightLtl && !m.is_pickup && m.shipping_class === "freight_ltl") {
      continue;
    }

    const freeThreshold =
      m.free_over_cents ??
      (m.shipping_class === "parcel" && m.code.includes("ground")
        ? freeGroundThreshold
        : null);

    const rateCents = m.is_pickup
      ? 0
      : freeThreshold !== null && subtotalCents >= freeThreshold
        ? 0
        : m.base_rate_cents;

    shippingMethods.push({
      id: m.id,
      code: m.code,
      name: m.name,
      description:
        m.description ??
        (m.is_pickup
          ? `Local pickup at ${addressLine}`
          : "Calculated from active warehouse zone"),
      shippingClass: m.shipping_class,
      rateCents,
      isPickup: m.is_pickup,
      estimatedDaysMin: m.estimated_days_min,
      estimatedDaysMax: m.estimated_days_max,
    });
  }

  // Safe fallback if shipping_methods table was emptied by admin
  if (shippingMethods.length === 0) {
    if (!hasLocalPickupOnly) {
      shippingMethods.push({
        id: "fallback-primary",
        code: hasFreightLtl ? "ltl_freight" : "standard_ground",
        name: hasFreightLtl
          ? "LTL Pallet Freight with Liftgate"
          : "Standard Ground Shipping",
        description: hasFreightLtl
          ? "Insured pallet freight with scheduled delivery appointment"
          : `Free over $${(freeGroundThreshold / 100).toFixed(0)} · Same-day dispatch before ${settings?.same_day_cutoff_label ?? "3:00 PM EST"}`,
        shippingClass: hasFreightLtl ? "freight_ltl" : "parcel",
        rateCents: hasFreightLtl
          ? flatLtlRate
          : subtotalCents >= freeGroundThreshold
            ? 0
            : 1295,
        isPickup: false,
        estimatedDaysMin: hasFreightLtl ? 3 : 2,
        estimatedDaysMax: hasFreightLtl ? 6 : 4,
      });
    }
    if (willCallEnabled || hasLocalPickupOnly) {
      shippingMethods.push({
        id: "fallback-pickup",
        code: "local_pickup",
        name: "Local Counter Pickup (Will-Call)",
        description: `${addressLine} · Ready during operating hours`,
        shippingClass: "local_pickup_only",
        rateCents: 0,
        isPickup: true,
        estimatedDaysMin: 0,
        estimatedDaysMax: 1,
      });
    }
  }

  const selectedShippingMethod =
    shippingMethods.find((m) => m.code === shippingMethodCode) ??
    shippingMethods[0]!;

  const taxableCents = Math.max(0, subtotalCents - discountCents);
  const taxExemptApplied = Boolean(
    settings?.auto_tax_exempt_fleet && profileRes.data?.tax_exempt
  );
  const effectiveTaxBps = taxExemptApplied ? 0 : defaultTaxBps;
  const taxCents = Math.round((taxableCents * effectiveTaxBps) / 10000);
  const shippingCents = selectedShippingMethod.rateCents;
  const totalCents = taxableCents + shippingCents + taxCents;

  return {
    items: pricedItems,
    hasFreightLtl,
    hasLocalPickupOnly,
    shippingMethods,
    selectedShippingMethod,
    subtotalCents,
    couponId,
    couponCode: normalizedCouponCode,
    discountCents,
    shippingCents,
    taxRateBps: effectiveTaxBps,
    taxExemptApplied,
    taxCents,
    totalCents,
    currency: settings?.currency ?? "USD",
    moonpayConfig: parseMoonPayConfig(settings?.moonpay_config),
    storeName: settings?.store_name ?? "TurfCraft Power Equipment",
    supportEmail:
      settings?.support_email ?? "support@turfcraftpowerequipment.store",
    supportPhone: settings?.support_phone ?? "(419) 555-0184",
    addressLine,
  };
}
