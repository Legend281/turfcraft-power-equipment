import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";

const adjustInventorySchema = z.object({
  productId: z.string().uuid(),
  delta: z.number().int().min(-10000).max(10000),
  movementType: z
    .enum(["manual_adjustment", "purchase_order", "order_cancel_restock"])
    .default("manual_adjustment"),
  reason: z
    .string()
    .trim()
    .min(2, "Reason is required.")
    .max(240)
    .default("Quick stock adjustment"),
  reorderPoint: z.number().int().min(0).optional(),
  warehouseBin: z.string().trim().max(80).optional().nullable(),
});

export async function POST(request: NextRequest) {
  try {
    const { session, db, hasServiceRole } = await requireAdminApi(
      "inventory.write"
    );
    const parsed = adjustInventorySchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid inventory update." },
        { status: 400 }
      );
    }

    const { productId, delta, movementType, reason, reorderPoint, warehouseBin } =
      parsed.data;

    let newQuantity: number;

    if (delta !== 0 && hasServiceRole) {
      const { data: rpcQty, error: rpcError } = await db.rpc(
        "adjust_inventory",
        {
          p_product_id: productId,
          p_delta: delta,
          p_movement_type: movementType,
          p_reason: reason,
          p_actor_id: session.userId,
        }
      );

      if (rpcError) {
        return NextResponse.json({ error: rpcError.message }, { status: 400 });
      }
      newQuantity = Number(rpcQty ?? 0);
    } else {
      const { data: current, error: fetchError } = await db
        .from("inventory")
        .select("quantity_on_hand, reorder_point")
        .eq("product_id", productId)
        .maybeSingle();

      if (fetchError) {
        return NextResponse.json({ error: fetchError.message }, { status: 400 });
      }

      const currentQty = current?.quantity_on_hand ?? 0;
      newQuantity = currentQty + delta;
      if (newQuantity < 0) {
        return NextResponse.json(
          {
            error: `Stock cannot drop below 0 (currently ${currentQty} on hand).`,
          },
          { status: 400 }
        );
      }

      const { error: upsertErr } = await db.from("inventory").upsert({
        product_id: productId,
        quantity_on_hand: newQuantity,
        ...(reorderPoint !== undefined ? { reorder_point: reorderPoint } : {}),
        ...(warehouseBin !== undefined ? { warehouse_bin: warehouseBin } : {}),
      });

      if (upsertErr) {
        return NextResponse.json({ error: upsertErr.message }, { status: 400 });
      }

      if (delta !== 0) {
        await db.from("inventory_movements").insert({
          product_id: productId,
          delta,
          quantity_after: newQuantity,
          movement_type: movementType,
          reason,
          actor_id: session.userId,
        });
      }
    }

    if (
      hasServiceRole &&
      (reorderPoint !== undefined || warehouseBin !== undefined)
    ) {
      await db
        .from("inventory")
        .update({
          ...(reorderPoint !== undefined ? { reorder_point: reorderPoint } : {}),
          ...(warehouseBin !== undefined ? { warehouse_bin: warehouseBin } : {}),
        })
        .eq("product_id", productId);
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "inventory.adjust",
      entityType: "inventory",
      entityId: productId,
      metadata: { delta, newQuantity, movementType, reason },
    });

    return NextResponse.json({
      productId,
      quantityOnHand: newQuantity,
      reorderPoint: reorderPoint ?? undefined,
      movement:
        delta !== 0
          ? {
              id: `live-${Date.now()}`,
              delta,
              quantityAfter: newQuantity,
              movementType,
              reason,
              createdAt: new Date().toISOString(),
            }
          : null,
    });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
