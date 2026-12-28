-- =============================================================================
-- 014_engine_brands.sql
-- Populates the 14 US lawn mower & commercial turf engine manufacturer brands.
-- Note: Engine brands intentionally use distinct slugs where a mower brand shares
-- the manufacturer name (e.g. 'kubota-engines' vs 'kubota' mower brand).
-- =============================================================================

INSERT INTO public.brands (name, slug, description, is_featured, is_active, sort_order) VALUES
  ('Kawasaki Engines', 'kawasaki-engines', 'FX, FS, FR & FJ commercial and residential V-twin lawn mower engines and genuine OEM parts.', TRUE, TRUE, 40),
  ('Kohler Engines', 'kohler-engines', 'Command PRO, Confidant, 7000 Series, Courage & XT Series crate engines and genuine tune-up kits.', TRUE, TRUE, 41),
  ('Briggs & Stratton', 'briggs-stratton', 'Intek, Professional Series & EXi residential and commercial small engines and OEM parts.', TRUE, TRUE, 42),
  ('Vanguard', 'vanguard', 'V-Twin, Big Block & Oil Guard commercial-grade engines and heavy-duty replacement parts.', TRUE, TRUE, 43),
  ('Honda Engines', 'honda-engines', 'GCV, GXV & GX Series residential and commercial walk-behind and turf equipment engines.', TRUE, TRUE, 44),
  ('Kubota Engines', 'kubota-engines', 'Commercial gasoline and diesel turf engines, filters, and genuine replacement engine parts.', TRUE, TRUE, 45),
  ('Yanmar', 'yanmar', 'Compact commercial diesel engines for turf mowers, tractors, and OEM service parts.', FALSE, TRUE, 46),
  ('Yamaha Engines', 'yamaha-engines', 'Single-cylinder and V-twin commercial small engines and OEM maintenance components.', FALSE, TRUE, 47),
  ('Subaru / Robin', 'subaru-robin', 'EX & EH legacy commercial small engine families and replacement service parts.', FALSE, TRUE, 48),
  ('MTD / Powermore', 'mtd-powermore', 'Powermore OEM engine families and replacement carburetors, starters, and tune-up kits.', FALSE, TRUE, 49),
  ('Loncin', 'loncin', 'G-series and OEM small engines powering residential and commercial lawn mowers.', FALSE, TRUE, 50),
  ('Tecumseh', 'tecumseh', 'H, OH, OHH & TVT legacy small engine families and hard-to-find replacement parts.', FALSE, TRUE, 51),
  ('Onan', 'onan', 'P-series and opposed-twin legacy commercial tractor and mower engine parts.', FALSE, TRUE, 52),
  ('Predator', 'predator', '212cc, 301cc, 420cc and utility replacement crate engines and swap components.', FALSE, TRUE, 53)
ON CONFLICT (slug) DO UPDATE SET
  description = EXCLUDED.description,
  is_active = TRUE;
