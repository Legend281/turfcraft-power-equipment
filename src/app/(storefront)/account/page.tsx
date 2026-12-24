import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { fetchStorefrontProducts } from "@/lib/data/catalog-repository";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  AccountPortalClient,
  type AccountAddressRecord,
  type AccountOrderSummary,
  type AccountProfileData,
} from "@/components/storefront/account-portal-client";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  title: "My Account & Order History",
  description:
    "Manage your TurfCraft Power Equipment profile, saved shipping addresses, order history, and wishlist.",
  path: "/account",
  noIndex: true,
});

export default async function CustomerAccountPage() {
  const supabase = await createServerSupabaseClient();
  const catalogProducts = await fetchStorefrontProducts();

  // Live Supabase Auth + RLS mode
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      redirect("/login?redirect=/account");
    }

    const [{ data: profile }, { data: orders }, { data: addresses }, { data: roleRows }] =
      await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("orders")
          .select(
            "id, order_number, created_at, payment_status, fulfillment_status, total_cents"
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(25),
        supabase
          .from("addresses")
          .select("*")
          .eq("user_id", user.id)
          .order("is_default_shipping", { ascending: false })
          .order("created_at", { ascending: false }),
        supabase
          .from("user_roles")
          .select("role_id")
          .eq("user_id", user.id)
          .limit(1),
      ]);

    const isAdmin = (roleRows?.length ?? 0) > 0;

    const initialProfile: AccountProfileData = {
      id: user.id,
      email: user.email ?? "",
      fullName:
        profile?.full_name ??
        (user.user_metadata?.full_name as string | undefined) ??
        "",
      companyName: profile?.company_name ?? "",
      phone: profile?.phone ?? "",
      segment: profile?.segment ?? "residential",
      taxExempt: Boolean(profile?.tax_exempt),
    };

    const initialOrders: AccountOrderSummary[] = (orders ?? []).map((o) => ({
      id: o.id,
      orderNumber: o.order_number,
      createdAt: new Date(o.created_at).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
      paymentStatus: o.payment_status,
      fulfillmentStatus: o.fulfillment_status,
      totalCents: Number(o.total_cents),
      summary: `Order ${o.order_number}`,
    }));

    const initialAddresses: AccountAddressRecord[] = (addresses ?? []).map(
      (a) => ({
        id: a.id,
        label: a.label ?? "Primary",
        full_name: a.full_name,
        company: a.company,
        line1: a.line1,
        line2: a.line2,
        city: a.city,
        state: a.state,
        postal_code: a.postal_code,
        phone: a.phone,
        is_default_shipping: a.is_default_shipping,
      })
    );

    return (
      <AccountPortalClient
        isLiveSupabase
        isAdmin={isAdmin}
        initialProfile={initialProfile}
        initialOrders={initialOrders}
        initialAddresses={initialAddresses}
        catalogProducts={catalogProducts}
      />
    );
  }

  // Graceful preview mode when Supabase credentials are not configured yet
  return (
    <AccountPortalClient
      isLiveSupabase={false}
      initialProfile={{
        id: "preview",
        email: "customer@turfcraftpowerequipment.store",
        fullName: "Preview Account",
        companyName: "",
        phone: "",
        segment: "residential",
        taxExempt: false,
      }}
      initialOrders={[]}
      initialAddresses={[]}
      catalogProducts={catalogProducts}
    />
  );
}
