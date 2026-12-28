-- =============================================================================
-- 011_reviews_trustpilot_moderation.sql
-- Adds moderation rejection_reason, experience_date, submitter_ip_hash,
-- body length constraint, and query indexes for public & admin review workflows.
-- =============================================================================

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
  ADD COLUMN IF NOT EXISTS experience_date DATE,
  ADD COLUMN IF NOT EXISTS submitter_ip_hash TEXT;

-- Enforce 4,000-character body ceiling at the database layer
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'reviews_body_max_length_chk'
      AND conrelid = 'public.reviews'::regclass
  ) THEN
    ALTER TABLE public.reviews
      ADD CONSTRAINT reviews_body_max_length_chk
      CHECK (char_length(body) <= 4000);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'reviews_rejection_reason_max_length_chk'
      AND conrelid = 'public.reviews'::regclass
  ) THEN
    ALTER TABLE public.reviews
      ADD CONSTRAINT reviews_rejection_reason_max_length_chk
      CHECK (rejection_reason IS NULL OR char_length(rejection_reason) <= 1000);
  END IF;
END;
$$;

-- Partial composite index for fast public storefront reads (approved reviews newest first)
CREATE INDEX IF NOT EXISTS idx_reviews_product_approved_created
  ON public.reviews (product_id, created_at DESC)
  WHERE status = 'approved';

-- Composite index for admin moderation queue filtering & pagination
CREATE INDEX IF NOT EXISTS idx_reviews_status_created
  ON public.reviews (status, created_at DESC);

-- Indexes for server-side duplicate-content spam checks by user or hashed IP
CREATE INDEX IF NOT EXISTS idx_reviews_user_created
  ON public.reviews (user_id, created_at DESC)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_reviews_ip_hash_created
  ON public.reviews (submitter_ip_hash, created_at DESC)
  WHERE submitter_ip_hash IS NOT NULL;
