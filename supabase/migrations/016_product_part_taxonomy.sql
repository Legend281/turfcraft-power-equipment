-- 016_product_part_taxonomy.sql
-- Adds explicit structured part taxonomy columns (`part_system`, `part_type`) to `products`
-- so New Parts and Used Parts lookups never guess from descriptions or spec tables.
-- Complete mowers, generators, attachments, and non-part equipment keep NULL values.

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS part_system TEXT,
  ADD COLUMN IF NOT EXISTS part_type TEXT;

COMMENT ON COLUMN public.products.part_system IS
  'Explicit mechanical system slug from MOWER_PART_SYSTEMS (e.g. engine-parts, deck-parts, transmission-drivetrain). NULL for complete mowers/attachments.';

COMMENT ON COLUMN public.products.part_type IS
  'Explicit component part slug from ALL_PART_TYPES (e.g. engine-parts__carburetor, deck-parts__deck-belt). NULL for complete mowers/attachments.';

-- Partial index keeps index footprint tiny (excludes complete mowers/attachments)
CREATE INDEX IF NOT EXISTS idx_products_part_taxonomy
  ON public.products (part_system, part_type)
  WHERE part_system IS NOT NULL;
