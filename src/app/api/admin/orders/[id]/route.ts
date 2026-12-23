import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  handleAdminApiError,
  recordAuditLog,
  requireAdminApi,
} from "@/lib/admin/server";
import {
  buildOrderCancelledEmail,
  buildOrderDeliveredEmail,
  buildShippingNotificationEmail,
} from "@/lib/email/templates";
import { sendTransactionalEmail } from "@/lib/email/resend";
import type { Database } from "@/types/database";

const updateOrderSchema = z.object({
  fulfillmentStatus: z
    .enum([
      "pending",
      "processing",
      "pdi_pending",
      "ready_to_pack",
      "shipped",
      "delivered",
      "cancelled",
    ])
    .optional(),
  internalNotes: z.string().trim().max(2000).optional().nullable(),
  shipment: z
    .object({
      carrier: z.string().trim().max(120).optional().nullable(),
      serviceLevel: z.string().trim().max(120).optional().nullable(),
      trackingNumber: z.string().trim().max(160).optional().nullable(),
      trackingUrl: z.string().trim().max(500).optional().nullable(),
      bolNumber: z.string().trim().max(160).optional().nullable(),
      isLtlFreight: z.boolean().optional(),
      notes: z.string().trim().max(500).optional().nullable(),
    })
    .optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { session, db } = await requireAdminApi("orders.write");
    const { id } = await context.params;
    const parsed = updateOrderSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid order update." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const orderUpdate: Database["public"]["Tables"]["orders"]["Update"] = {};

    if (input.fulfillmentStatus !== undefined) {
      orderUpdate.fulfillment_status = input.fulfillmentStatus;
      if (input.fulfillmentStatus === "cancelled") {
        orderUpdate.cancelled_at = new Date().toISOString();
      }
    }
    if (input.internalNotes !== undefined) {
      orderUpdate.internal_notes = input.internalNotes;
    }

    if (Object.keys(orderUpdate).length > 0) {
      const { error } = await db.from("orders").update(orderUpdate).eq("id", id);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
    }

    if (input.shipment) {
      const { data: existingShipment } = await db
        .from("shipments")
        .select("id")
        .eq("order_id", id)
        .maybeSingle();

      const nowIso = new Date().toISOString();
      const shipmentFields = {
        carrier: input.shipment.carrier || null,
        service_level: input.shipment.serviceLevel || null,
        tracking_number: input.shipment.trackingNumber || null,
        tracking_url: input.shipment.trackingUrl || null,
        bol_number: input.shipment.bolNumber || null,
        is_ltl_freight: Boolean(input.shipment.isLtlFreight),
        notes: input.shipment.notes || null,
        shipped_at:
          input.fulfillmentStatus === "shipped" ? nowIso : undefined,
        delivered_at:
          input.fulfillmentStatus === "delivered" ? nowIso : undefined,
      };

      if (existingShipment) {
        await db
          .from("shipments")
          .update(shipmentFields)
          .eq("id", existingShipment.id);
      } else {
        await db.from("shipments").insert({
          order_id: id,
          ...shipmentFields,
        });
      }
    }

    await recordAuditLog({
      actorId: session.userId,
      action: "order.update",
      entityType: "order",
      entityId: id,
      metadata: {
        fulfillmentStatus: input.fulfillmentStatus,
        hasShipmentUpdate: Boolean(input.shipment),
      },
    });

    // Send customer fulfillment lifecycle email when Resend is configured
    let emailNotificationSent = false;
    if (
      input.fulfillmentStatus === "shipped" ||
      input.fulfillmentStatus === "delivered" ||
      input.fulfillmentStatus === "cancelled"
    ) {
      const { data: orderRow } = await db
        .from("orders")
        .select("order_number, customer_name, customer_email")
        .eq("id", id)
        .maybeSingle();

      if (orderRow) {
        const emailPayload =
          input.fulfillmentStatus === "shipped"
            ? buildShippingNotificationEmail({
                orderNumber: orderRow.order_number,
                customerName: orderRow.customer_name,
                carrier: input.shipment?.carrier || "Carrier",
                trackingNumber: input.shipment?.trackingNumber,
                trackingUrl: input.shipment?.trackingUrl,
                bolNumber: input.shipment?.bolNumber,
              })
            : input.fulfillmentStatus === "delivered"
              ? buildOrderDeliveredEmail({
                  orderNumber: orderRow.order_number,
                  customerName: orderRow.customer_name,
                })
              : buildOrderCancelledEmail({
                  orderNumber: orderRow.order_number,
                  customerName: orderRow.customer_name,
                  reason: input.internalNotes,
                });

        const emailRes = await sendTransactionalEmail({
          to: orderRow.customer_email,
          email: emailPayload,
        });
        emailNotificationSent = emailRes.sent;
      }
    }

    return NextResponse.json({ updated: true, id, emailNotificationSent });
  } catch (error) {
    return handleAdminApiError(error);
  }
}
