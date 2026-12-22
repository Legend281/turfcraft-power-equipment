# Supabase Database Migrations & Seed Guide

## Migration Order

Apply migrations in strict filename order (`001` through `008`):

1. `migrations/001_extensions_and_enums.sql` — PostgreSQL extensions (`pgcrypto`, `pg_trgm`, `unaccent`) and domain enums.
2. `migrations/002_identity_and_rbac.sql` — `profiles`, 5 staff `roles`, 24 `permissions`, `role_permissions`, `user_roles`, `audit_logs`, auth signup trigger, and `is_admin` / `has_role` / `has_permission` helpers.
3. `migrations/003_catalog_and_fitment.sql` — `brands`, `categories`, `products`, `product_images`, `inventory`, `inventory_movements`, `equipment_types`, `equipment_models`, `product_compatibility`, `customer_garage_equipment`.
4. `migrations/004_commerce_and_fulfillment.sql` — `addresses`, `coupons`, `carts`, `cart_items`, `wishlists`, `wishlist_items`, `shipping_zones`, `shipping_methods`, `shipping_rates`, `orders`, `order_items`, `coupon_redemptions`, `payments`, `shipments`.
5. `migrations/005_content_and_settings.sql` — `reviews`, `blog_posts`, `pages`, `faqs`, `media`, `trade_in_requests`, `newsletter_subscribers`, `store_settings`.
6. `migrations/006_indexes_triggers_rpcs.sql` — `updated_at` triggers, trigram/GIN search indexes, `generate_order_number()`, atomic `adjust_inventory()`, and idempotent `deduct_order_inventory()`.
7. `migrations/007_rls_policies.sql` — Enables and enforces Row Level Security on all 38 core tables.
8. `migrations/008_junkyard_and_inquiries.sql` — `junkyard_units`, `junkyard_pull_requests`, `contact_inquiries`, updated store defaults, and RLS policies (41 total tables).

## Applying to Your Supabase Project

### Option A: Supabase CLI
```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

### Option B: Supabase SQL Editor
Run each file in `supabase/migrations/` in numeric order (`001` → `008`).

## Development Seed Data (Non-Production Only)

Run `supabase/seed.sql` ONLY in local or staging environments to populate the 26 initial brands, categories, sample mower models, sample products, OEM compatibility links, shipping methods, FAQs, and policy pages.

## Bootstrapping Your First Super Admin

After registering your admin account through Supabase Auth, promote that user in the SQL Editor:

```sql
INSERT INTO public.user_roles (user_id, role_id)
SELECT p.id, r.id
FROM public.profiles p
JOIN public.roles r ON r.slug = 'super_admin'
WHERE p.email = 'your-admin@example.com'
ON CONFLICT DO NOTHING;
```
