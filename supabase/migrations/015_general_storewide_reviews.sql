-- =============================================================================
-- 015_general_storewide_reviews.sql
-- Allows general storewide customer reviews (product_id IS NULL) in addition to
-- any existing product-linked reviews.
-- =============================================================================

ALTER TABLE public.reviews
  ALTER COLUMN product_id DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_reviews_storewide_approved_created
  ON public.reviews (created_at DESC)
  WHERE status = 'approved';
