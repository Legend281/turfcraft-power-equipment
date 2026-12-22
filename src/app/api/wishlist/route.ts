import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const toggleSchema = z.object({
  productId: z.string().min(1),
});

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ configured: false, productIds: [] });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ configured: true, authenticated: false, productIds: [] });
  }

  const { data: wishlist } = await supabase
    .from("wishlists")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!wishlist) {
    return NextResponse.json({ configured: true, authenticated: true, productIds: [] });
  }

  const { data: rows } = await supabase
    .from("wishlist_items")
    .select("product_id")
    .eq("wishlist_id", wishlist.id);

  return NextResponse.json({
    configured: true,
    authenticated: true,
    productIds: (rows ?? []).map((r) => r.product_id),
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid productId" }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ configured: false, ok: true });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !UUID_RE.test(parsed.data.productId)) {
    return NextResponse.json({ configured: true, ok: true, localOnly: true });
  }

  let { data: wishlist } = await supabase
    .from("wishlists")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!wishlist) {
    const { data: created } = await supabase
      .from("wishlists")
      .insert({ user_id: user.id })
      .select("id")
      .single();
    wishlist = created;
  }

  if (!wishlist) {
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  const { data: existing } = await supabase
    .from("wishlist_items")
    .select("id")
    .eq("wishlist_id", wishlist.id)
    .eq("product_id", parsed.data.productId)
    .maybeSingle();

  if (existing) {
    await supabase.from("wishlist_items").delete().eq("id", existing.id);
    return NextResponse.json({ ok: true, saved: false });
  }

  await supabase.from("wishlist_items").insert({
    wishlist_id: wishlist.id,
    product_id: parsed.data.productId,
  });

  return NextResponse.json({ ok: true, saved: true });
}
