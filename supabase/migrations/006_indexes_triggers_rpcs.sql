-- =============================================================================
-- 006_indexes_triggers_rpcs.sql
-- Performance Indexes, Updated-At Triggers, Search Indexes & Atomic Stock RPCs
-- =============================================================================

-- 1. Universal updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles',
    'brands',
    'categories',
    'products',
    'inventory',
    'equipment_models',
    'addresses',
    'coupons',
    'carts',
    'cart_items',
    'shipping_zones',
    'shipping_methods',
    'orders',
    'payments',
    'shipments',
    'reviews',
    'blog_posts',
    'pages',
    'faqs',
    'trade_in_requests',
    'store_settings'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl,
      tbl
    );
  END LOOP;
END;
$$;

-- 2. Catalog, Fitment, Search & Operational Indexes
CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON public.categories (parent_id);
CREATE INDEX IF NOT EXISTS idx_products_brand_status ON public.products (brand_id, status);
CREATE INDEX IF NOT EXISTS idx_products_category_status ON public.products (category_id, status);
CREATE INDEX IF NOT EXISTS idx_products_condition_status ON public.products (condition, status);
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products (is_featured) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_products_bestseller ON public.products (is_bestseller) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_products_price_cents ON public.products (price_cents);
CREATE INDEX IF NOT EXISTS idx_products_mpn ON public.products (mpn);
CREATE INDEX IF NOT EXISTS idx_products_cross_ref_gin ON public.products USING GIN (cross_reference_mpns);

-- Trigram fuzzy search indexes (supports dash-insensitive & partial OEM part / model searches)
CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON public.products USING GIN (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_sku_trgm ON public.products USING GIN (sku gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_mpn_trgm ON public.products USING GIN (mpn gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_product_images_product_sort ON public.product_images (product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_inventory_low_stock ON public.inventory (quantity_on_hand, reorder_point) WHERE track_inventory = TRUE;
CREATE INDEX IF NOT EXISTS idx_inventory_movements_product_date ON public.inventory_movements (product_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_equipment_models_brand_type ON public.equipment_models (brand_id, equipment_type_id);
CREATE INDEX IF NOT EXISTS idx_equipment_models_number_trgm ON public.equipment_models USING GIN (model_number gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_equipment_models_name_trgm ON public.equipment_models USING GIN (model_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_product_compat_model ON public.product_compatibility (equipment_model_id);

CREATE INDEX IF NOT EXISTS idx_carts_user_id ON public.carts (user_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_created ON public.orders (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON public.orders (payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_fulfillment_status ON public.orders (fulfillment_status);
CREATE INDEX IF NOT EXISTS idx_orders_email ON public.orders (LOWER(customer_email));
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON public.payments (order_id);
CREATE INDEX IF NOT EXISTS idx_payments_provider_session ON public.payments (provider, provider_session_id);
CREATE INDEX IF NOT EXISTS idx_shipments_order_id ON public.shipments (order_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product_status ON public.reviews (product_id, status);
CREATE INDEX IF NOT EXISTS idx_blog_posts_status_pub ON public.blog_posts (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs (created_at DESC);

-- 3. Order Number Generator (e.g. TC-2026-10001)
CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  next_val BIGINT;
BEGIN
  next_val := nextval('public.order_number_seq');
  RETURN 'TC-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(next_val::TEXT, 5, '0');
END;
$$;

-- 4. Concurrency-Safe Stock Adjustment RPC (locks inventory row with FOR UPDATE)
CREATE OR REPLACE FUNCTION public.adjust_inventory(
  p_product_id UUID,
  p_delta INTEGER,
  p_movement_type public.inventory_movement_type,
  p_reason TEXT DEFAULT NULL,
  p_reference_id TEXT DEFAULT NULL,
  p_actor_id UUID DEFAULT auth.uid()
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current INTEGER;
  v_allow_backorder BOOLEAN;
  v_track BOOLEAN;
  v_new_qty INTEGER;
BEGIN
  SELECT quantity_on_hand, allow_backorder, track_inventory
  INTO v_current, v_allow_backorder, v_track
  FROM public.inventory
  WHERE product_id = p_product_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Inventory record not found for product %', p_product_id;
  END IF;

  IF NOT v_track THEN
    RETURN v_current;
  END IF;

  v_new_qty := v_current + p_delta;

  IF v_new_qty < 0 AND NOT v_allow_backorder THEN
    RAISE EXCEPTION 'Insufficient stock for product % (available: %, requested change: %)',
      p_product_id, v_current, p_delta;
  END IF;

  IF v_new_qty < 0 THEN
    v_new_qty := 0;
  END IF;

  UPDATE public.inventory
  SET quantity_on_hand = v_new_qty,
      updated_at = NOW()
  WHERE product_id = p_product_id;

  INSERT INTO public.inventory_movements (
    product_id,
    delta,
    quantity_after,
    movement_type,
    reference_id,
    reason,
    actor_id
  ) VALUES (
    p_product_id,
    p_delta,
    v_new_qty,
    p_movement_type,
    p_reference_id,
    p_reason,
    p_actor_id
  );

  RETURN v_new_qty;
END;
$$;

-- 5. Atomic Order Inventory Deduction RPC (called ONLY after server-verified payment)
CREATE OR REPLACE FUNCTION public.deduct_order_inventory(
  p_order_id UUID,
  p_actor_id UUID DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_already_deducted BOOLEAN;
  v_order_number TEXT;
  rec RECORD;
BEGIN
  SELECT inventory_deducted, order_number
  INTO v_already_deducted, v_order_number
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order % not found', p_order_id;
  END IF;

  -- Idempotent guard: never deduct twice for the same order
  IF v_already_deducted THEN
    RETURN FALSE;
  END IF;

  FOR rec IN
    SELECT product_id, quantity
    FROM public.order_items
    WHERE order_id = p_order_id
      AND product_id IS NOT NULL
    ORDER BY product_id
  LOOP
    PERFORM public.adjust_inventory(
      rec.product_id,
      -rec.quantity,
      'order_sale',
      'Order payment verified: ' || v_order_number,
      p_order_id::TEXT,
      p_actor_id
    );
  END LOOP;

  UPDATE public.orders
  SET inventory_deducted = TRUE,
      updated_at = NOW()
  WHERE id = p_order_id;

  RETURN TRUE;
END;
$$;

-- Lock down RPC execution from anonymous/public roles (server service-role or authorized staff only)
REVOKE ALL ON FUNCTION public.adjust_inventory(UUID, INTEGER, public.inventory_movement_type, TEXT, TEXT, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.deduct_order_inventory(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.adjust_inventory(UUID, INTEGER, public.inventory_movement_type, TEXT, TEXT, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.deduct_order_inventory(UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.generate_order_number() TO service_role;
