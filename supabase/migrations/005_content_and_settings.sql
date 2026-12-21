-- =============================================================================
-- 005_content_and_settings.sql
-- Reviews, Maintenance Guides Blog, CMS Pages, FAQs, Media, Trade-Ins & Settings
-- =============================================================================

CREATE TABLE public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  rating SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title TEXT,
  body TEXT NOT NULL,
  is_verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,
  status public.review_status NOT NULL DEFAULT 'pending',
  moderated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  moderated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.blog_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT,
  content_md TEXT NOT NULL,
  cover_image_url TEXT,
  category TEXT NOT NULL DEFAULT 'Maintenance Guides',
  author_name TEXT NOT NULL DEFAULT 'TurfCraft Service Team',
  status public.content_status NOT NULL DEFAULT 'draft',
  seo_title TEXT,
  seo_description TEXT,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  content_md TEXT NOT NULL,
  status public.content_status NOT NULL DEFAULT 'published',
  seo_title TEXT,
  seo_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL DEFAULT 'General',
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket TEXT NOT NULL DEFAULT 'product-media',
  storage_path TEXT NOT NULL UNIQUE,
  public_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes >= 0),
  alt_text TEXT,
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Used Fleet Trade-In Valuation Queue (from Stitch used_fleet_deals + admin_used_fleet_deals)
CREATE TABLE public.trade_in_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT,
  brand_name TEXT NOT NULL,
  model_number TEXT NOT NULL,
  equipment_year INTEGER,
  estimated_hours INTEGER,
  condition_summary TEXT,
  notes TEXT,
  status public.trade_in_status NOT NULL DEFAULT 'new',
  quoted_cents BIGINT CHECK (quoted_cents IS NULL OR quoted_cents >= 0),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  source TEXT NOT NULL DEFAULT 'homepage',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Single-Row Store Configuration (drives Storefront branding, shipping defaults, MoonPay rules)
CREATE TABLE public.store_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  store_name TEXT NOT NULL DEFAULT 'TurfCraft Power Equipment',
  tagline TEXT NOT NULL DEFAULT 'Commercial Mowers, OEM Parts & Engines',
  logo_url TEXT DEFAULT '/images/logo.png',
  support_email TEXT NOT NULL DEFAULT 'support@turfcraftequipment.com',
  support_phone TEXT NOT NULL DEFAULT '(419) 555-0184',
  address_line TEXT NOT NULL DEFAULT '66 North Kniffin Street, Greenwich, OH 44837',
  operating_hours TEXT NOT NULL DEFAULT 'Mon–Fri 8:00 AM – 5:00 PM EST · Sat 8:00 AM – 1:00 PM',
  currency TEXT NOT NULL DEFAULT 'USD',
  default_tax_rate_bps INTEGER NOT NULL DEFAULT 725 CHECK (default_tax_rate_bps >= 0 AND default_tax_rate_bps <= 3000),
  announcement_tag TEXT NOT NULL DEFAULT 'Spring Fleet Event',
  announcement_message TEXT NOT NULL DEFAULT 'Free ground shipping on OEM replacement parts over $99 · Same-day dispatch before 3 PM EST',
  announcement_active BOOLEAN NOT NULL DEFAULT TRUE,
  free_ground_threshold_cents BIGINT NOT NULL DEFAULT 9900 CHECK (free_ground_threshold_cents >= 0),
  flat_ltl_rate_cents BIGINT NOT NULL DEFAULT 14500 CHECK (flat_ltl_rate_cents >= 0),
  same_day_cutoff_label TEXT NOT NULL DEFAULT '3:00 PM EST',
  will_call_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  auto_tax_exempt_fleet BOOLEAN NOT NULL DEFAULT TRUE,
  moonpay_config JSONB NOT NULL DEFAULT '{
    "enabled": false,
    "mode": "sandbox",
    "min_order_cents": 15000,
    "max_order_cents": 500000,
    "enabled_regions": ["OH", "IN", "MI", "PA", "TX"],
    "restricted_regions": ["NY", "HI"],
    "settlement_mode": "pending_merchant_approval"
  }'::JSONB,
  social_links JSONB NOT NULL DEFAULT '{}'::JSONB,
  email_settings JSONB NOT NULL DEFAULT '{
    "send_order_confirmation": true,
    "send_shipping_updates": true,
    "notify_admin_new_order": true
  }'::JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.store_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
