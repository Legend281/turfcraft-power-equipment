-- =============================================================================
-- 002_identity_and_rbac.sql
-- Profiles, 5-Role RBAC Matrix, Audit Logs, and Server-Side Permission Helpers
-- =============================================================================

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  company_name TEXT,
  phone TEXT,
  segment public.customer_segment NOT NULL DEFAULT 'residential',
  tax_exempt BOOLEAN NOT NULL DEFAULT FALSE,
  tax_exempt_certificate_id TEXT,
  net30_limit_cents BIGINT NOT NULL DEFAULT 0 CHECK (net30_limit_cents >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  module TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.role_permissions (
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE public.user_roles (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed canonical 5 staff roles
INSERT INTO public.roles (slug, name, description) VALUES
  ('super_admin', 'Super Admin', 'Unrestricted access to all storefront, catalog, payment, and RBAC controls.'),
  ('store_manager', 'Store Manager', 'Full daily dealership operations across products, orders, inventory, customers, promotions, and content.'),
  ('inventory_manager', 'Inventory Manager', 'Manages products, OEM fitment models, categories, brands, stock levels, and CSV catalog imports.'),
  ('order_manager', 'Order Manager', 'Manages orders, LTL freight/PDI fulfillment, shipments, customer accounts, and payment reconciliation.'),
  ('content_manager', 'Content Manager', 'Manages storefront pages, maintenance guides, FAQs, media library, and review moderation.')
ON CONFLICT (slug) DO NOTHING;

-- Seed granular module permissions
INSERT INTO public.permissions (key, module, description) VALUES
  ('dashboard.read', 'dashboard', 'View admin dashboard analytics and operational KPIs'),
  ('products.read', 'products', 'View product catalog and pricing'),
  ('products.write', 'products', 'Create, edit, publish, delete, and bulk import products'),
  ('taxonomy.read', 'taxonomy', 'View brands, categories, and equipment fitment models'),
  ('taxonomy.write', 'taxonomy', 'Manage brands, categories, subcategories, and fitment models'),
  ('inventory.read', 'inventory', 'View warehouse stock and replenishment alerts'),
  ('inventory.write', 'inventory', 'Adjust stock quantities and record inventory movements'),
  ('orders.read', 'orders', 'View customer orders and shipments'),
  ('orders.write', 'orders', 'Update order statuses, add tracking/LTL BOL, and process cancellations'),
  ('customers.read', 'customers', 'View customer and commercial fleet accounts'),
  ('customers.write', 'customers', 'Manage customer profiles, fleet flags, and trade-in valuations'),
  ('coupons.read', 'coupons', 'View coupons and promotions'),
  ('coupons.write', 'coupons', 'Create, edit, and toggle coupons and promotions'),
  ('shipping.read', 'shipping', 'View shipping zones, methods, and freight rates'),
  ('shipping.write', 'shipping', 'Modify shipping zones, methods, and freight rates'),
  ('payments.read', 'payments', 'View payment settlements and provider rules'),
  ('payments.write', 'payments', 'Configure payment eligibility rules and initiate refunds'),
  ('content.read', 'content', 'View CMS pages, blog guides, FAQs, and media'),
  ('content.write', 'content', 'Create and edit CMS pages, blog guides, FAQs, and media'),
  ('reviews.moderate', 'reviews', 'Approve, reject, or remove customer product reviews'),
  ('settings.read', 'settings', 'View store settings'),
  ('settings.write', 'settings', 'Modify store settings and storefront announcement banner'),
  ('roles.manage', 'roles', 'Assign staff roles and permissions'),
  ('audit.read', 'audit', 'Inspect administrative audit logs')
ON CONFLICT (key) DO NOTHING;

-- Map permissions to roles
-- super_admin gets all permissions
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
CROSS JOIN public.permissions p
WHERE r.slug = 'super_admin'
ON CONFLICT DO NOTHING;

-- store_manager gets all except roles.manage
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.key <> 'roles.manage'
WHERE r.slug = 'store_manager'
ON CONFLICT DO NOTHING;

-- inventory_manager
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.key IN (
  'dashboard.read',
  'products.read', 'products.write',
  'taxonomy.read', 'taxonomy.write',
  'inventory.read', 'inventory.write'
)
WHERE r.slug = 'inventory_manager'
ON CONFLICT DO NOTHING;

-- order_manager
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.key IN (
  'dashboard.read',
  'orders.read', 'orders.write',
  'customers.read', 'customers.write',
  'shipping.read',
  'payments.read',
  'inventory.read'
)
WHERE r.slug = 'order_manager'
ON CONFLICT DO NOTHING;

-- content_manager
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.key IN (
  'dashboard.read',
  'content.read', 'content.write',
  'reviews.moderate',
  'products.read',
  'taxonomy.read'
)
WHERE r.slug = 'content_manager'
ON CONFLICT DO NOTHING;

-- Auto-create profile row when a new Supabase Auth user registers
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- RBAC helper functions used by both RLS policies and server code
CREATE OR REPLACE FUNCTION public.has_role(role_slug TEXT, uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = uid
      AND r.slug = role_slug
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin(uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = uid
  );
$$;

CREATE OR REPLACE FUNCTION public.has_permission(perm_key TEXT, uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    LEFT JOIN public.role_permissions rp ON rp.role_id = r.id
    LEFT JOIN public.permissions p ON p.id = rp.permission_id
    WHERE ur.user_id = uid
      AND (r.slug = 'super_admin' OR p.key = perm_key)
  );
$$;
