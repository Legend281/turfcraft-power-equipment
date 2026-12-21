-- =============================================================================
-- 003_catalog_and_fitment.sql
-- Brands, Categories, Products, Media, Inventory & Many-to-Many OEM Fitment
-- =============================================================================

CREATE TABLE public.brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  logo_url TEXT,
  description TEXT,
  website_url TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  seo_title TEXT,
  seo_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  image_url TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  seo_title TEXT,
  seo_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT NOT NULL UNIQUE,
  mpn TEXT,
  cross_reference_mpns TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  brand_id UUID REFERENCES public.brands(id) ON DELETE SET NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  condition public.product_condition NOT NULL DEFAULT 'new',
  status public.product_status NOT NULL DEFAULT 'draft',
  short_description TEXT,
  description TEXT,
  specifications JSONB NOT NULL DEFAULT '{}'::JSONB,
  price_cents BIGINT NOT NULL CHECK (price_cents >= 0),
  sale_price_cents BIGINT CHECK (sale_price_cents IS NULL OR sale_price_cents >= 0),
  cost_cents BIGINT CHECK (cost_cents IS NULL OR cost_cents >= 0),
  shipping_class public.shipping_class NOT NULL DEFAULT 'parcel',
  weight_lbs NUMERIC(8,2) CHECK (weight_lbs IS NULL OR weight_lbs >= 0),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_bestseller BOOLEAN NOT NULL DEFAULT FALSE,
  moonpay_eligible BOOLEAN NOT NULL DEFAULT TRUE,
  -- Optional metadata for Used / Refurbished fleet listings
  used_year INTEGER CHECK (used_year IS NULL OR (used_year >= 1970 AND used_year <= 2100)),
  used_hours INTEGER CHECK (used_hours IS NULL OR used_hours >= 0),
  used_inspection_notes TEXT,
  -- SEO
  seo_title TEXT,
  seo_description TEXT,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_sale_price_le_price CHECK (
    sale_price_cents IS NULL OR sale_price_cents <= price_cents
  )
);

CREATE TABLE public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  alt_text TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.inventory (
  product_id UUID PRIMARY KEY REFERENCES public.products(id) ON DELETE CASCADE,
  quantity_on_hand INTEGER NOT NULL DEFAULT 0 CHECK (quantity_on_hand >= 0),
  quantity_reserved INTEGER NOT NULL DEFAULT 0 CHECK (quantity_reserved >= 0),
  reorder_point INTEGER NOT NULL DEFAULT 5 CHECK (reorder_point >= 0),
  warehouse_bin TEXT,
  track_inventory BOOLEAN NOT NULL DEFAULT TRUE,
  allow_backorder BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  delta INTEGER NOT NULL,
  quantity_after INTEGER NOT NULL CHECK (quantity_after >= 0),
  movement_type public.inventory_movement_type NOT NULL,
  reference_id TEXT,
  reason TEXT,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- OEM Parts Finder Relational Fitment Model
CREATE TABLE public.equipment_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.equipment_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  equipment_type_id UUID NOT NULL REFERENCES public.equipment_types(id) ON DELETE RESTRICT,
  model_number TEXT NOT NULL,
  model_name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  year_start INTEGER,
  year_end INTEGER,
  deck_size_inches NUMERIC(4,1),
  engine_spec TEXT,
  transaxle_spec TEXT,
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (brand_id, model_number)
);

-- Many-to-many join between replacement parts (products) and mower/equipment models
CREATE TABLE public.product_compatibility (
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  equipment_model_id UUID NOT NULL REFERENCES public.equipment_models(id) ON DELETE CASCADE,
  fitment_notes TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (product_id, equipment_model_id)
);

-- Customer "My Garage" saved equipment (from Stitch customer_account screen)
CREATE TABLE public.customer_garage_equipment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  equipment_model_id UUID NOT NULL REFERENCES public.equipment_models(id) ON DELETE CASCADE,
  nickname TEXT,
  serial_number TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, equipment_model_id)
);
