-- =============================================================================
-- 007_rls_policies.sql
-- Strict Row Level Security (RLS) for Storefront Public, Customers & Admin RBAC
-- =============================================================================

-- Enable RLS across every table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipment_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_compatibility ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_garage_equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trade_in_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- PROFILES & RBAC
-- -----------------------------------------------------------------------------
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (
    id = auth.uid() OR public.has_permission('customers.read') OR public.has_permission('roles.manage')
  );

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_admin_update" ON public.profiles
  FOR UPDATE USING (public.has_permission('customers.write'));

CREATE POLICY "roles_select_admin" ON public.roles
  FOR SELECT USING (public.is_admin());

CREATE POLICY "permissions_select_admin" ON public.permissions
  FOR SELECT USING (public.is_admin());

CREATE POLICY "role_permissions_select_admin" ON public.role_permissions
  FOR SELECT USING (public.is_admin());

CREATE POLICY "user_roles_select_own_or_admin" ON public.user_roles
  FOR SELECT USING (user_id = auth.uid() OR public.has_permission('roles.manage'));

CREATE POLICY "user_roles_manage_super_admin" ON public.user_roles
  FOR ALL USING (public.has_permission('roles.manage'))
  WITH CHECK (public.has_permission('roles.manage'));

CREATE POLICY "audit_logs_select_authorized" ON public.audit_logs
  FOR SELECT USING (public.has_permission('audit.read'));

CREATE POLICY "audit_logs_insert_admin" ON public.audit_logs
  FOR INSERT WITH CHECK (public.is_admin());

-- -----------------------------------------------------------------------------
-- CATALOG, TAXONOMY & OEM FITMENT (Public reads active/published; Admin writes)
-- -----------------------------------------------------------------------------
CREATE POLICY "brands_public_read" ON public.brands
  FOR SELECT USING (is_active = TRUE OR public.has_permission('taxonomy.read'));

CREATE POLICY "brands_admin_write" ON public.brands
  FOR ALL USING (public.has_permission('taxonomy.write'))
  WITH CHECK (public.has_permission('taxonomy.write'));

CREATE POLICY "categories_public_read" ON public.categories
  FOR SELECT USING (is_active = TRUE OR public.has_permission('taxonomy.read'));

CREATE POLICY "categories_admin_write" ON public.categories
  FOR ALL USING (public.has_permission('taxonomy.write'))
  WITH CHECK (public.has_permission('taxonomy.write'));

CREATE POLICY "products_public_read" ON public.products
  FOR SELECT USING (status = 'published' OR public.has_permission('products.read'));

CREATE POLICY "products_admin_write" ON public.products
  FOR ALL USING (public.has_permission('products.write'))
  WITH CHECK (public.has_permission('products.write'));

CREATE POLICY "product_images_public_read" ON public.product_images
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND (p.status = 'published' OR public.has_permission('products.read'))
    )
  );

CREATE POLICY "product_images_admin_write" ON public.product_images
  FOR ALL USING (public.has_permission('products.write'))
  WITH CHECK (public.has_permission('products.write'));

CREATE POLICY "inventory_public_read_for_published" ON public.inventory
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND p.status = 'published'
    ) OR public.has_permission('inventory.read')
  );

CREATE POLICY "inventory_admin_write" ON public.inventory
  FOR ALL USING (public.has_permission('inventory.write'))
  WITH CHECK (public.has_permission('inventory.write'));

CREATE POLICY "inventory_movements_admin_read" ON public.inventory_movements
  FOR SELECT USING (public.has_permission('inventory.read'));

CREATE POLICY "inventory_movements_admin_insert" ON public.inventory_movements
  FOR INSERT WITH CHECK (public.has_permission('inventory.write'));

CREATE POLICY "equipment_types_public_read" ON public.equipment_types
  FOR SELECT USING (is_active = TRUE OR public.has_permission('taxonomy.read'));

CREATE POLICY "equipment_types_admin_write" ON public.equipment_types
  FOR ALL USING (public.has_permission('taxonomy.write'))
  WITH CHECK (public.has_permission('taxonomy.write'));

CREATE POLICY "equipment_models_public_read" ON public.equipment_models
  FOR SELECT USING (is_active = TRUE OR public.has_permission('taxonomy.read'));

CREATE POLICY "equipment_models_admin_write" ON public.equipment_models
  FOR ALL USING (public.has_permission('taxonomy.write'))
  WITH CHECK (public.has_permission('taxonomy.write'));

CREATE POLICY "product_compatibility_public_read" ON public.product_compatibility
  FOR SELECT USING (TRUE);

CREATE POLICY "product_compatibility_admin_write" ON public.product_compatibility
  FOR ALL USING (public.has_permission('products.write') OR public.has_permission('taxonomy.write'))
  WITH CHECK (public.has_permission('products.write') OR public.has_permission('taxonomy.write'));

-- -----------------------------------------------------------------------------
-- CUSTOMER PRIVATE DATA (Garage, Addresses, Carts, Wishlists)
-- -----------------------------------------------------------------------------
CREATE POLICY "garage_own_all" ON public.customer_garage_equipment
  FOR ALL USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "garage_admin_read" ON public.customer_garage_equipment
  FOR SELECT USING (public.has_permission('customers.read'));

CREATE POLICY "addresses_own_all" ON public.addresses
  FOR ALL USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "addresses_admin_read" ON public.addresses
  FOR SELECT USING (public.has_permission('customers.read'));

CREATE POLICY "carts_own_all" ON public.carts
  FOR ALL USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "cart_items_own_all" ON public.cart_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid())
  );

CREATE POLICY "wishlists_own_all" ON public.wishlists
  FOR ALL USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "wishlist_items_own_all" ON public.wishlist_items
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_id AND w.user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_id AND w.user_id = auth.uid())
  );

-- -----------------------------------------------------------------------------
-- COUPONS & SHIPPING CONFIGURATION
-- -----------------------------------------------------------------------------
CREATE POLICY "coupons_admin_all" ON public.coupons
  FOR ALL USING (public.has_permission('coupons.write'))
  WITH CHECK (public.has_permission('coupons.write'));

CREATE POLICY "coupons_admin_read" ON public.coupons
  FOR SELECT USING (public.has_permission('coupons.read'));

CREATE POLICY "shipping_zones_public_read" ON public.shipping_zones
  FOR SELECT USING (is_active = TRUE OR public.has_permission('shipping.read'));

CREATE POLICY "shipping_zones_admin_write" ON public.shipping_zones
  FOR ALL USING (public.has_permission('shipping.write'))
  WITH CHECK (public.has_permission('shipping.write'));

CREATE POLICY "shipping_methods_public_read" ON public.shipping_methods
  FOR SELECT USING (is_active = TRUE OR public.has_permission('shipping.read'));

CREATE POLICY "shipping_methods_admin_write" ON public.shipping_methods
  FOR ALL USING (public.has_permission('shipping.write'))
  WITH CHECK (public.has_permission('shipping.write'));

CREATE POLICY "shipping_rates_public_read" ON public.shipping_rates
  FOR SELECT USING (TRUE);

CREATE POLICY "shipping_rates_admin_write" ON public.shipping_rates
  FOR ALL USING (public.has_permission('shipping.write'))
  WITH CHECK (public.has_permission('shipping.write'));

-- -----------------------------------------------------------------------------
-- ORDERS, PAYMENTS & SHIPMENTS (Strict privacy: owner or authorized staff)
-- -----------------------------------------------------------------------------
CREATE POLICY "orders_select_own_or_admin" ON public.orders
  FOR SELECT USING (user_id = auth.uid() OR public.has_permission('orders.read'));

CREATE POLICY "orders_admin_update" ON public.orders
  FOR UPDATE USING (public.has_permission('orders.write'))
  WITH CHECK (public.has_permission('orders.write'));

CREATE POLICY "order_items_select_own_or_admin" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.has_permission('orders.read'))
    )
  );

CREATE POLICY "coupon_redemptions_admin_read" ON public.coupon_redemptions
  FOR SELECT USING (public.has_permission('coupons.read') OR public.has_permission('orders.read'));

CREATE POLICY "payments_select_own_or_admin" ON public.payments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.has_permission('payments.read') OR public.has_permission('orders.read'))
    )
  );

CREATE POLICY "payments_admin_write" ON public.payments
  FOR UPDATE USING (public.has_permission('payments.write'));

CREATE POLICY "shipments_select_own_or_admin" ON public.shipments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.has_permission('orders.read'))
    )
  );

CREATE POLICY "shipments_admin_write" ON public.shipments
  FOR ALL USING (public.has_permission('orders.write'))
  WITH CHECK (public.has_permission('orders.write'));

-- -----------------------------------------------------------------------------
-- CONTENT, REVIEWS, TRADE-INS, NEWSLETTER & STORE SETTINGS
-- -----------------------------------------------------------------------------
CREATE POLICY "reviews_public_approved" ON public.reviews
  FOR SELECT USING (
    status = 'approved' OR user_id = auth.uid() OR public.has_permission('reviews.moderate')
  );

CREATE POLICY "reviews_auth_insert" ON public.reviews
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid() AND status = 'pending');

CREATE POLICY "reviews_admin_moderate" ON public.reviews
  FOR UPDATE USING (public.has_permission('reviews.moderate'))
  WITH CHECK (public.has_permission('reviews.moderate'));

CREATE POLICY "reviews_admin_delete" ON public.reviews
  FOR DELETE USING (public.has_permission('reviews.moderate'));

CREATE POLICY "blog_posts_public_read" ON public.blog_posts
  FOR SELECT USING (status = 'published' OR public.has_permission('content.read'));

CREATE POLICY "blog_posts_admin_write" ON public.blog_posts
  FOR ALL USING (public.has_permission('content.write'))
  WITH CHECK (public.has_permission('content.write'));

CREATE POLICY "pages_public_read" ON public.pages
  FOR SELECT USING (status = 'published' OR public.has_permission('content.read'));

CREATE POLICY "pages_admin_write" ON public.pages
  FOR ALL USING (public.has_permission('content.write'))
  WITH CHECK (public.has_permission('content.write'));

CREATE POLICY "faqs_public_read" ON public.faqs
  FOR SELECT USING (is_active = TRUE OR public.has_permission('content.read'));

CREATE POLICY "faqs_admin_write" ON public.faqs
  FOR ALL USING (public.has_permission('content.write'))
  WITH CHECK (public.has_permission('content.write'));

CREATE POLICY "media_public_read" ON public.media
  FOR SELECT USING (TRUE);

CREATE POLICY "media_admin_write" ON public.media
  FOR ALL USING (public.has_permission('content.write') OR public.has_permission('products.write'))
  WITH CHECK (public.has_permission('content.write') OR public.has_permission('products.write'));

CREATE POLICY "trade_in_public_insert" ON public.trade_in_requests
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "trade_in_select_own_or_admin" ON public.trade_in_requests
  FOR SELECT USING (user_id = auth.uid() OR public.has_permission('customers.read'));

CREATE POLICY "trade_in_admin_update" ON public.trade_in_requests
  FOR UPDATE USING (public.has_permission('customers.write'));

CREATE POLICY "newsletter_public_insert" ON public.newsletter_subscribers
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "newsletter_admin_read" ON public.newsletter_subscribers
  FOR SELECT USING (public.has_permission('customers.read') OR public.has_permission('content.read'));

CREATE POLICY "store_settings_public_read" ON public.store_settings
  FOR SELECT USING (TRUE);

CREATE POLICY "store_settings_admin_write" ON public.store_settings
  FOR UPDATE USING (public.has_permission('settings.write') OR public.has_permission('payments.write'))
  WITH CHECK (public.has_permission('settings.write') OR public.has_permission('payments.write'));
