-- =============================================================================
-- 008_junkyard_and_inquiries.sql
-- Mower Junkyard Donor Units, Custom Part Pull Requests & Contact Inquiries
-- =============================================================================

CREATE TYPE public.junkyard_unit_status AS ENUM ('active', 'sold', 'archived');
CREATE TYPE public.pull_request_status AS ENUM ('new', 'reviewing', 'quoted', 'pulled', 'closed');
CREATE TYPE public.inquiry_status AS ENUM ('new', 'replied', 'closed');

-- Salvage / Donor Mower Units in the Junkyard
CREATE TABLE public.junkyard_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  yard_stock_number TEXT NOT NULL UNIQUE,
  year INTEGER NOT NULL CHECK (year >= 1970 AND year <= 2100),
  brand_id UUID REFERENCES public.brands(id) ON DELETE SET NULL,
  brand_name_snapshot TEXT NOT NULL,
  brand_slug_snapshot TEXT NOT NULL,
  model TEXT NOT NULL,
  equipment_type TEXT NOT NULL DEFAULT 'Zero-Turn Mower',
  deck_size TEXT NOT NULL,
  engine_info TEXT NOT NULL,
  donor_reason TEXT NOT NULL,
  yard_row TEXT NOT NULL DEFAULT 'Row A · Commercial ZT',
  good_parts TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  whole_chassis_price_cents BIGINT CHECK (whole_chassis_price_cents IS NULL OR whole_chassis_price_cents >= 0),
  image_url TEXT NOT NULL DEFAULT '/images/banners/junkyard-hero-yard.jpg',
  status public.junkyard_unit_status NOT NULL DEFAULT 'active',
  arrived_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_junkyard_units_status ON public.junkyard_units(status);
CREATE INDEX idx_junkyard_units_brand_slug ON public.junkyard_units(brand_slug_snapshot);

-- Customer Junkyard Part Pull Requests
CREATE TABLE public.junkyard_pull_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  junkyard_unit_id UUID REFERENCES public.junkyard_units(id) ON DELETE SET NULL,
  requester_name TEXT NOT NULL,
  requester_contact TEXT NOT NULL,
  mower_brand TEXT,
  mower_model TEXT,
  donor_stock_number TEXT,
  part_needed TEXT NOT NULL,
  status public.pull_request_status NOT NULL DEFAULT 'new',
  quoted_cents BIGINT CHECK (quoted_cents IS NULL OR quoted_cents >= 0),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_junkyard_pull_requests_status ON public.junkyard_pull_requests(status);
CREATE INDEX idx_junkyard_pull_requests_created ON public.junkyard_pull_requests(created_at DESC);

-- Contact Counter Inquiries
CREATE TABLE public.contact_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  topic TEXT NOT NULL DEFAULT 'General Dealership Question',
  equipment_brand TEXT,
  model_or_mpn TEXT,
  message TEXT NOT NULL,
  status public.inquiry_status NOT NULL DEFAULT 'new',
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_contact_inquiries_status ON public.contact_inquiries(status);
CREATE INDEX idx_contact_inquiries_created ON public.contact_inquiries(created_at DESC);

-- Updated-at triggers
CREATE TRIGGER trg_junkyard_units_updated
  BEFORE UPDATE ON public.junkyard_units
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_junkyard_pull_requests_updated
  BEFORE UPDATE ON public.junkyard_pull_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_contact_inquiries_updated
  BEFORE UPDATE ON public.contact_inquiries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Update default store settings logo & tagline to current official branding
UPDATE public.store_settings
SET
  logo_url = '/images/turfcraft-logo.png',
  announcement_tag = 'Mow More. Spend Less!',
  announcement_message = 'New & used mowers, tested OEM parts & salvage yard pulls · Free ground shipping on parts over $99'
WHERE id = 1;

-- =============================================================================
-- ROW LEVEL SECURITY POLICIES
-- =============================================================================

ALTER TABLE public.junkyard_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.junkyard_pull_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_inquiries ENABLE ROW LEVEL SECURITY;

-- Junkyard Units: public can view active units; staff can manage all
CREATE POLICY "Public can view active junkyard units"
  ON public.junkyard_units FOR SELECT
  USING (status = 'active' OR public.has_permission('products.read'));

CREATE POLICY "Staff can manage junkyard units"
  ON public.junkyard_units FOR ALL
  USING (public.has_permission('products.write'))
  WITH CHECK (public.has_permission('products.write'));

-- Junkyard Pull Requests: anyone can submit; users view own; staff manage all
CREATE POLICY "Anyone can submit junkyard pull requests"
  ON public.junkyard_pull_requests FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can view own pull requests"
  ON public.junkyard_pull_requests FOR SELECT
  USING (
    (auth.uid() IS NOT NULL AND user_id = auth.uid())
    OR public.has_permission('orders.read')
  );

CREATE POLICY "Staff can update junkyard pull requests"
  ON public.junkyard_pull_requests FOR UPDATE
  USING (public.has_permission('orders.write'))
  WITH CHECK (public.has_permission('orders.write'));

-- Contact Inquiries: anyone can submit; users view own; staff manage all
CREATE POLICY "Anyone can submit contact inquiries"
  ON public.contact_inquiries FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can view own contact inquiries"
  ON public.contact_inquiries FOR SELECT
  USING (
    (auth.uid() IS NOT NULL AND user_id = auth.uid())
    OR public.has_permission('customers.read')
  );

CREATE POLICY "Staff can update contact inquiries"
  ON public.contact_inquiries FOR UPDATE
  USING (public.has_permission('customers.write'))
  WITH CHECK (public.has_permission('customers.write'));
