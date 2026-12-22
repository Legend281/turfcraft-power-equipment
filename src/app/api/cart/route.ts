import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const CART_COOKIE = "tc_cart_token";
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const cartMutationSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add"),
    productId: z.string().min(1),
    quantity: z.number().int().min(1).max(99).default(1),
  }),
  z.object({
    action: z.literal("update"),
    productId: z.string().min(1),
    quantity: z.number().int().min(0).max(99),
  }),
  z.object({
    action: z.literal("remove"),
    productId: z.string().min(1),
  }),
  z.object({
    action: z.literal("clear"),
  }),
  z.object({
    action: z.literal("merge"),
  }),
]);

async function getActiveCartId(createIfMissing: boolean): Promise<{
  cartId: string | null;
  newGuestToken: string | null;
  configured: boolean;
}> {
  const admin = createAdminSupabaseClient();
  const supabase = await createServerSupabaseClient();
  if (!admin || !supabase) {
    return { cartId: null, newGuestToken: null, configured: false };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const cookieStore = await cookies();
  let guestToken = cookieStore.get(CART_COOKIE)?.value ?? null;
  let newGuestToken: string | null = null;

  if (user) {
    const { data: existing } = await admin
      .from("carts")
      .select("id")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existing) {
      return { cartId: existing.id, newGuestToken: null, configured: true };
    }
    if (!createIfMissing) {
      return { cartId: null, newGuestToken: null, configured: true };
    }
    const { data: created } = await admin
      .from("carts")
      .insert({ user_id: user.id })
      .select("id")
      .single();
    return { cartId: created?.id ?? null, newGuestToken: null, configured: true };
  }

  if (guestToken) {
    const { data: existing } = await admin
      .from("carts")
      .select("id")
      .eq("session_token", guestToken)
      .is("user_id", null)
      .limit(1)
      .maybeSingle();

    if (existing) {
      return { cartId: existing.id, newGuestToken: null, configured: true };
    }
  }

  if (!createIfMissing) {
    return { cartId: null, newGuestToken: null, configured: true };
  }

  guestToken = crypto.randomBytes(24).toString("hex");
  newGuestToken = guestToken;
  const { data: created } = await admin
    .from("carts")
    .insert({ session_token: guestToken })
    .select("id")
    .single();

  return { cartId: created?.id ?? null, newGuestToken, configured: true };
}

function attachGuestCookie(res: NextResponse, token: string | null) {
  if (!token) return res;
  res.cookies.set(CART_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}

export async function GET() {
  const admin = createAdminSupabaseClient();
  const { cartId, configured } = await getActiveCartId(false);
  if (!configured || !admin) {
    return NextResponse.json({ configured: false, items: [] });
  }
  if (!cartId) {
    return NextResponse.json({ configured: true, items: [] });
  }

  const { data: items } = await admin
    .from("cart_items")
    .select("product_id, quantity")
    .eq("cart_id", cartId);

  return NextResponse.json({
    configured: true,
    items: (items ?? []).map((i) => ({
      productId: i.product_id,
      quantity: i.quantity,
    })),
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = cartMutationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid cart request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  const supabase = await createServerSupabaseClient();
  if (!admin || !supabase) {
    return NextResponse.json({ configured: false, ok: true });
  }

  const payload = parsed.data;

  // Merge guest cart into authenticated user cart on login
  if (payload.action === "merge") {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const cookieStore = await cookies();
    const guestToken = cookieStore.get(CART_COOKIE)?.value;
    if (!user || !guestToken) {
      return NextResponse.json({ configured: true, ok: true });
    }

    const { data: guestCart } = await admin
      .from("carts")
      .select("id")
      .eq("session_token", guestToken)
      .is("user_id", null)
      .maybeSingle();

    if (!guestCart) {
      return NextResponse.json({ configured: true, ok: true });
    }

    const { cartId: userCartId } = await getActiveCartId(true);
    if (userCartId) {
      const { data: guestItems } = await admin
        .from("cart_items")
        .select("product_id, quantity")
        .eq("cart_id", guestCart.id);

      for (const gi of guestItems ?? []) {
        const { data: existing } = await admin
          .from("cart_items")
          .select("id, quantity")
          .eq("cart_id", userCartId)
          .eq("product_id", gi.product_id)
          .maybeSingle();

        if (existing) {
          await admin
            .from("cart_items")
            .update({ quantity: existing.quantity + gi.quantity })
            .eq("id", existing.id);
        } else {
          await admin.from("cart_items").insert({
            cart_id: userCartId,
            product_id: gi.product_id,
            quantity: gi.quantity,
          });
        }
      }
      await admin.from("carts").delete().eq("id", guestCart.id);
    }

    const res = NextResponse.json({ configured: true, ok: true });
    res.cookies.delete(CART_COOKIE);
    return res;
  }

  const { cartId, newGuestToken } = await getActiveCartId(true);
  if (!cartId) {
    return NextResponse.json({ configured: true, ok: false }, { status: 500 });
  }

  if (payload.action === "clear") {
    await admin.from("cart_items").delete().eq("cart_id", cartId);
    return attachGuestCookie(
      NextResponse.json({ configured: true, ok: true }),
      newGuestToken
    );
  }

  // Only persist genuine PostgreSQL UUID product IDs
  if (!UUID_RE.test(payload.productId)) {
    return attachGuestCookie(
      NextResponse.json({ configured: true, ok: true, localOnly: true }),
      newGuestToken
    );
  }

  if (payload.action === "remove") {
    await admin
      .from("cart_items")
      .delete()
      .eq("cart_id", cartId)
      .eq("product_id", payload.productId);
  } else if (payload.action === "update") {
    if (payload.quantity <= 0) {
      await admin
        .from("cart_items")
        .delete()
        .eq("cart_id", cartId)
        .eq("product_id", payload.productId);
    } else {
      await admin
        .from("cart_items")
        .upsert(
          {
            cart_id: cartId,
            product_id: payload.productId,
            quantity: payload.quantity,
          },
          { onConflict: "cart_id,product_id" }
        );
    }
  } else if (payload.action === "add") {
    const { data: existing } = await admin
      .from("cart_items")
      .select("id, quantity")
      .eq("cart_id", cartId)
      .eq("product_id", payload.productId)
      .maybeSingle();

    if (existing) {
      await admin
        .from("cart_items")
        .update({ quantity: existing.quantity + payload.quantity })
        .eq("id", existing.id);
    } else {
      await admin.from("cart_items").insert({
        cart_id: cartId,
        product_id: payload.productId,
        quantity: payload.quantity,
      });
    }
  }

  return attachGuestCookie(
    NextResponse.json({ configured: true, ok: true }),
    newGuestToken
  );
}
