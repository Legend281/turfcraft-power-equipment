-- =============================================================================
-- DEVELOPMENT SEED DATA — TurfCraft Power Equipment
-- Clearly separated from production data. Run ONLY in local/staging dev environments.
-- =============================================================================

-- 1. Manufacturers / Brands (all 24 requested brands + OEM engine makers)
INSERT INTO public.brands (name, slug, description, is_featured, sort_order) VALUES
  ('John Deere', 'john-deere', 'Residential and commercial ZTrak mowers, lawn tractors, and genuine OEM parts.', TRUE, 1),
  ('Toro', 'toro', 'Commercial Z Master, TimeCutter, TimeMaster mowers, and OEM replacement parts.', TRUE, 2),
  ('Husqvarna', 'husqvarna', 'Commercial zero-turn mowers, garden tractors, and genuine factory replacement parts.', TRUE, 3),
  ('Cub Cadet', 'cub-cadet', 'Ultima ZT zero-turn mowers, Enduro lawn tractors, and authentic MTD/Cub Cadet parts.', TRUE, 4),
  ('Exmark', 'exmark', 'Lazer Z and Radius commercial turf mowers and genuine Exmark service parts.', TRUE, 5),
  ('Ferris', 'ferris', 'Commercial zero-turn mowers featuring patented suspension technology and OEM parts.', TRUE, 6),
  ('Kubota', 'kubota', 'Commercial diesel and gas zero-turn mowers, tractors, and genuine Kubota parts.', TRUE, 7),
  ('Gravely', 'gravely', 'Pro-Turn commercial zero-turn fleet mowers and heavy-duty deck components.', TRUE, 8),
  ('Scag', 'scag', 'Turf Tiger, Cheetah, and Tiger Cat commercial mowers and forged OEM blades.', TRUE, 9),
  ('Kohler Engines', 'kohler-engines', 'Command PRO and 7000 Series crate replacement engines and genuine tune-up kits.', TRUE, 10),
  ('Briggs & Stratton', 'briggs-stratton', 'Vanguard commercial V-twin engines, Intek engines, and OEM maintenance parts.', TRUE, 11),
  ('EGO', 'ego', 'EGO Power+ 56V commercial battery mowers, batteries, and replacement blades.', TRUE, 12),
  ('Craftsman', 'craftsman', 'Riding tractors, zero-turn mowers, walk-behind mowers, and replacement parts.', FALSE, 13),
  ('Hustler', 'hustler', 'Raptor, FasTrak, and Super Z zero-turn mowers and OEM deck parts.', FALSE, 14),
  ('Bad Boy Mowers', 'bad-boy-mowers', 'Maverick, ZT Elite, and Rogue heavy-gauge steel zero-turn mowers and parts.', FALSE, 15),
  ('Ariens', 'ariens', 'IKON and APEX zero-turn mowers and genuine factory replacement parts.', FALSE, 16),
  ('Troy-Bilt', 'troy-bilt', 'Mustang zero-turn mowers, Pony riding mowers, and OEM parts.', FALSE, 17),
  ('Snapper', 'snapper', 'Hi-Vac walk-behind mowers, rear-engine riders, and genuine Snapper parts.', FALSE, 18),
  ('Dixie Chopper', 'dixie-chopper', 'High-speed commercial zero-turn mowers and heavy-duty spindles and belts.', FALSE, 19),
  ('Grasshopper', 'grasshopper', 'FrontMount and MidMount commercial mowers and DuraMax deck parts.', FALSE, 20),
  ('Wright', 'wright', 'Stander commercial stand-on mowers and genuine replacement parts.', FALSE, 21),
  ('Spartan', 'spartan', 'RT, SRT, and KG commercial zero-turn mowers and OEM components.', FALSE, 22),
  ('Walker', 'walker', 'GHS collection commercial zero-turn mowers and genuine Walker parts.', FALSE, 23),
  ('Bobcat', 'bobcat', 'Commercial zero-turn and stand-on turf equipment and OEM parts.', FALSE, 24),
  ('Greenworks', 'greenworks', 'Commercial and residential battery lawn equipment and accessories.', FALSE, 25),
  ('Ryobi', 'ryobi', 'Cordless lawn mowers, batteries, chargers, and replacement blades.', FALSE, 26),
  ('Simplicity', 'simplicity', 'Broadmoor, Regent, Prestige, and Courier riding tractors, zero-turn mowers, and genuine OEM parts.', FALSE, 27),
  ('Bolens', 'bolens', 'Pony and classic riding lawn tractors, walk-behind mowers, and MTD/Bolens replacement parts.', FALSE, 28),
  ('Yard Machines', 'yard-machines', 'Residential riding mowers, lawn tractors, walk-behind mowers, and genuine OEM service parts.', FALSE, 29),
  ('Yard-Man', 'yard-man', 'Lawn and garden tractors, self-propelled walk-behind mowers, and authentic replacement parts.', FALSE, 30),
  ('Murray', 'murray', 'Riding lawn tractors, push and self-propelled mowers, and genuine OEM replacement parts.', FALSE, 31),
  ('Lawn-Boy', 'lawn-boy', 'Commercial and residential walk-behind mowers, classic 2-stroke/4-stroke mowers, and OEM parts.', FALSE, 32),
  ('YARDMAX', 'yardmax', 'Self-propelled and push gas lawn mowers, outdoor power equipment, and replacement parts.', FALSE, 33),
  ('Kawasaki Engines', 'kawasaki-engines', 'FX, FS, FR & FJ commercial and residential V-twin lawn mower engines and genuine OEM parts.', TRUE, 40),
  ('Vanguard', 'vanguard', 'V-Twin, Big Block & Oil Guard commercial-grade engines and heavy-duty replacement parts.', TRUE, 43),
  ('Honda Engines', 'honda-engines', 'GCV, GXV & GX Series residential and commercial walk-behind and turf equipment engines.', TRUE, 44),
  ('Kubota Engines', 'kubota-engines', 'Commercial gasoline and diesel turf engines, filters, and genuine replacement engine parts.', TRUE, 45),
  ('Yanmar', 'yanmar', 'Compact commercial diesel engines for turf mowers, tractors, and OEM service parts.', FALSE, 46),
  ('Yamaha Engines', 'yamaha-engines', 'Single-cylinder and V-twin commercial small engines and OEM maintenance components.', FALSE, 47),
  ('Subaru / Robin', 'subaru-robin', 'EX & EH legacy commercial small engine families and replacement service parts.', FALSE, 48),
  ('MTD / Powermore', 'mtd-powermore', 'Powermore OEM engine families and replacement carburetors, starters, and tune-up kits.', FALSE, 49),
  ('Loncin', 'loncin', 'G-series and OEM small engines powering residential and commercial lawn mowers.', FALSE, 50),
  ('Tecumseh', 'tecumseh', 'H, OH, OHH & TVT legacy small engine families and hard-to-find replacement parts.', FALSE, 51),
  ('Onan', 'onan', 'P-series and opposed-twin legacy commercial tractor and mower engine parts.', FALSE, 52),
  ('Predator', 'predator', '212cc, 301cc, 420cc and utility replacement crate engines and swap components.', FALSE, 53)
ON CONFLICT (slug) DO NOTHING;

-- 2. Categories & Subcategories
INSERT INTO public.categories (name, slug, description, is_featured, sort_order) VALUES
  ('Lawn Mowers', 'lawn-mowers', 'Commercial and residential whole-good lawn mowers ready for delivery or pickup.', TRUE, 1),
  ('Mower & Engine Parts', 'mower-engine-parts', 'Genuine OEM replacement parts, rebuild kits, and crate small engines.', TRUE, 2),
  ('Attachments', 'attachments', 'Mulch kits, baggers, tow-behind spreaders, and commercial deck attachments.', TRUE, 3),
  ('Accessories', 'accessories', 'OEM engine oils, blade sharpeners, ramps, and maintenance tools.', FALSE, 4),
  ('Used Equipment', 'used-equipment', '4-point technician-inspected used commercial fleet and dealer demo units.', TRUE, 5)
ON CONFLICT (slug) DO NOTHING;

-- Subcategories under Lawn Mowers
INSERT INTO public.categories (parent_id, name, slug, description, is_featured, sort_order)
SELECT c.id, v.name, v.slug, v.description, v.is_featured, v.sort_order
FROM public.categories c
CROSS JOIN (VALUES
  ('Zero-Turn Mowers', 'zero-turn-mowers', 'Commercial and residential zero-turn radius mowers.', TRUE, 1),
  ('Riding Lawn Mowers', 'riding-lawn-mowers', 'Lawn and garden tractors for large residential properties.', TRUE, 2),
  ('Walk-Behind Mowers', 'walk-behind-mowers', 'Commercial wide-area and residential walk-behind mowers.', FALSE, 3)
) AS v(name, slug, description, is_featured, sort_order)
WHERE c.slug = 'lawn-mowers'
ON CONFLICT (slug) DO NOTHING;

-- Subcategories under Mower & Engine Parts
INSERT INTO public.categories (parent_id, name, slug, description, is_featured, sort_order)
SELECT c.id, v.name, v.slug, v.description, v.is_featured, v.sort_order
FROM public.categories c
CROSS JOIN (VALUES
  ('Deck Rebuild Kits', 'deck-rebuild-kits', 'Complete matched spindle, blade, and Kevlar belt deck kits.', TRUE, 1),
  ('Replacement Engines', 'replacement-engines', 'New crate V-twin and vertical-shaft small engines.', TRUE, 2),
  ('Blades', 'blades', 'OEM high-lift, mulching, and Gator replacement mower blades.', TRUE, 3),
  ('Belts', 'belts', 'Kevlar aramid deck drive and hydro transmission belts.', TRUE, 4),
  ('Spindles & Pulleys', 'spindles-pulleys', 'Cast aluminum and commercial ductile iron spindle assemblies.', FALSE, 5),
  ('Filters & Tune-Up Kits', 'filters-tune-up', 'Air, oil, fuel filters, spark plugs, and OEM oil kits.', FALSE, 6),
  ('Batteries', 'batteries', '12V AGM mower starting batteries and 56V lithium packs.', FALSE, 7),
  ('Tires & Wheels', 'tires-wheels', 'Turf saver rear tires, flat-free front casters, and wheel assemblies.', FALSE, 8),
  ('Drivetrain & Transaxles', 'drivetrain-transaxles', 'Hydro-Gear transaxles, PTO clutches, and wheel motors.', FALSE, 9)
) AS v(name, slug, description, is_featured, sort_order)
WHERE c.slug = 'mower-engine-parts'
ON CONFLICT (slug) DO NOTHING;

-- 3. Equipment Types for Parts Finder
INSERT INTO public.equipment_types (name, slug, sort_order) VALUES
  ('Zero-Turn Mower', 'zero-turn-mower', 1),
  ('Riding Lawn Tractor', 'riding-lawn-tractor', 2),
  ('Walk-Behind Mower', 'walk-behind-mower', 3),
  ('Small Engine', 'small-engine', 4)
ON CONFLICT (slug) DO NOTHING;

-- 4. Equipment Models
INSERT INTO public.equipment_models (brand_id, equipment_type_id, model_number, model_name, slug, deck_size_inches, engine_spec, transaxle_spec)
SELECT b.id, et.id, v.model_number, v.model_name, v.slug, v.deck_size, v.engine_spec, v.transaxle_spec
FROM (VALUES
  ('cub-cadet', 'zero-turn-mower', 'ZT1-54', 'ZT1-54 Ultima (54-in Deck)', 'cub-cadet-zt1-54', 54.0, 'Kohler 7000 Series 24HP V-Twin', 'Hydro-Gear ZT-2800'),
  ('cub-cadet', 'zero-turn-mower', 'RZT-54', 'RZT-54 Commercial Residential (54-in Deck)', 'cub-cadet-rzt-54', 54.0, 'Kohler 7000 Series 24HP V-Twin', 'Hydro-Gear EZT'),
  ('cub-cadet', 'riding-lawn-tractor', 'XT1-LT46', 'XT1 Enduro LT46 (46-in Deck)', 'cub-cadet-xt1-lt46', 46.0, 'Kohler 7000 Series 22HP', 'Tuff Torq Hydrostatic'),
  ('john-deere', 'zero-turn-mower', 'Z335E', 'Z335E ZTrak (42-in Deck)', 'john-deere-z335e', 42.0, 'Briggs & Stratton 20HP V-Twin', 'Tuff Torq TZT7'),
  ('husqvarna', 'zero-turn-mower', 'MZ61', 'MZ61 Commercial (967844901 · 61-in)', 'husqvarna-mz61', 61.0, 'Briggs & Stratton Endurance 27HP', 'Hydro-Gear ZT-3100'),
  ('toro', 'walk-behind-mower', '21199', 'TimeMaster 21199 (30-in Dual-Blade)', 'toro-timemaster-21199', 30.0, 'Briggs & Stratton 223cc OHV', 'Personal Pace Traction Drive'),
  ('exmark', 'zero-turn-mower', 'LZE751GKA604A1', 'Lazer Z E-Series 60-Inch', 'exmark-lazer-z-e-60', 60.0, 'Kawasaki FX751V 24.5HP', 'Hydro-Gear ZT-3400'),
  ('ferris', 'zero-turn-mower', 'ISX800-52', 'ISX800 52-Inch Vanguard', 'ferris-isx800-52', 52.0, 'Briggs & Stratton Vanguard 27HP Oil Guard', 'Hydro-Gear ZT-3400')
) AS v(brand_slug, type_slug, model_number, model_name, slug, deck_size, engine_spec, transaxle_spec)
JOIN public.brands b ON b.slug = v.brand_slug
JOIN public.equipment_types et ON et.slug = v.type_slug
ON CONFLICT (slug) DO NOTHING;

-- 5. Sample Products (DEV SEED)
INSERT INTO public.products (
  sku, mpn, cross_reference_mpns, name, slug, brand_id, category_id,
  condition, status, short_description, description, specifications,
  price_cents, sale_price_cents, cost_cents, shipping_class, weight_lbs,
  is_featured, is_bestseller, moonpay_eligible, used_year, used_hours, published_at
)
SELECT
  v.sku, v.mpn, v.xref, v.name, v.slug, b.id, c.id,
  v.cond::public.product_condition, 'published'::public.product_status,
  v.short_desc, v.long_desc, v.specs::JSONB,
  v.price_cents, v.sale_price_cents, v.cost_cents, v.ship_class::public.shipping_class, v.weight_lbs,
  v.featured, v.bestseller, TRUE, v.used_year, v.used_hours, NOW()
FROM (VALUES
  (
    'TC-DK-5401', '918-04822B-KIT', ARRAY['918-04822A', '618-04822', '942-05056A', '954-04329A'],
    '54-Inch Complete Mower Deck Rebuild Kit (3 Spindles, 3 High-Lift Blades & Kevlar Belt)',
    'cub-cadet-54-deck-rebuild-kit-918-04822b', 'cub-cadet', 'deck-rebuild-kits',
    'new', 'Complete OEM-spec 54" deck overhaul kit with 3 cast spindles, 3 high-lift blades, and Kevlar belt.',
    'Restore factory cut quality and spindle concentricity on 54-inch fabricated and stamped Cub Cadet / MTD mower decks. Includes three pre-greased 6-point star spindle assemblies, three forged high-lift blades, and one high-tensile aramid cord drive belt.',
    '{"Deck Size":"54 inch","Spindle Mount":"6-Point Star","Belt Spec":"5/8 in x 148.25 in Kevlar","Hardware Included":"Yes"}' ,
    22995, 18495, 11840, 'parcel', 18.4, TRUE, TRUE, NULL, NULL
  ),
  (
    'TC-SP-4822', '918-04822B', ARRAY['918-04822A', '918-04822', '618-04822A'],
    'Cast Aluminum 6-Point Star Deck Spindle Assembly',
    'cast-aluminum-6-point-star-deck-spindle-918-04822b', 'cub-cadet', 'spindles-pulleys',
    'new', 'Pre-greased OEM spindle assembly with grease zerk fitting for 54" Ultima and RZT decks.',
    'Direct OEM replacement cast aluminum spindle housing with sealed precision ball bearings and 6-point star blade interface.',
    '{"Housing":"Cast Aluminum","Pulley OD":"6.25 in","Blade Mount":"6-Point Star"}',
    4495, NULL, 2450, 'parcel', 4.6, FALSE, TRUE, NULL, NULL
  ),
  (
    'TC-BLT-4329', '954-04329A', ARRAY['754-04329', '954-04329'],
    '54-Inch Kevlar Aramid Deck Drive Belt (5/8" x 148.25")',
    '54-inch-kevlar-deck-drive-belt-954-04329a', 'cub-cadet', 'belts',
    'new', 'High-tensile aramid cord deck drive belt built for heavy commercial mowing heat.',
    'Genuine-spec Kevlar-wrapped V-belt resists stretching, rollover, and dry cracking under continuous commercial deck load.',
    '{"Width":"5/8 inch","Length":"148.25 inch","Cord Material":"Aramid / Kevlar"}',
    4250, NULL, 2100, 'parcel', 1.4, FALSE, FALSE, NULL, NULL
  ),
  (
    'TC-BLD-5056', '942-05056A', ARRAY['742-05056', '942-05056'],
    '54-Inch High-Lift Blade 3-Pack (6-Point Star)',
    '54-inch-high-lift-blade-3-pack-942-05056a', 'cub-cadet', 'blades',
    'new', 'Matched set of 3 forged high-lift steel blades for clean bagging and side discharge.',
    'Precision balanced OEM high-lift blade 3-pack engineered for 54-inch 3-blade cutting decks.',
    '{"Length":"18.63 inch","Center Hole":"6-Point Star","Quantity":"Set of 3"}',
    5800, NULL, 3100, 'parcel', 6.8, FALSE, TRUE, NULL, NULL
  ),
  (
    'TC-ENG-7350', 'KT735-3031', ARRAY['KT735', 'PA-KT735-3031'],
    'Kohler 7000 Series 24HP Vertical Shaft V-Twin Crate Engine (1" x 3.16")',
    'kohler-7000-series-24hp-vertical-shaft-engine-kt735-3031', 'kohler-engines', 'replacement-engines',
    'new', 'Brand-new factory crate 725cc V-Twin engine with electric start and Smart-Choke.',
    'Genuine Kohler 7000 Series 24HP vertical shaft engine with 1" x 3.16" crankshaft, pressurized oil lubrication, and dual-element cyclonic air cleaner.',
    '{"Horsepower":"24 HP","Displacement":"725 cc","Crankshaft":"1 in x 3.16 in Vertical","Charging":"15 Amp"}',
    129900, 118900, 89500, 'freight_ltl', 98.0, TRUE, TRUE, NULL, NULL
  ),
  (
    'TC-TUN-7890', '32-789-02-S', ARRAY['32-789-01-S'],
    'Kohler 7000 Series Complete Engine Tune-Up & Oil Maintenance Kit',
    'kohler-7000-series-tune-up-kit-32-789-02-s', 'kohler-engines', 'filters-tune-up',
    'new', 'OEM air filter, pre-cleaner, oil filter, fuel filter, 2 spark plugs, and 2 qts 10W-30 oil.',
    'Everything required for an annual 100-hour Kohler 7000 Series V-Twin service in one genuine factory kit.',
    '{"Fits":"KT715 - KT745","Oil Included":"2 Quarts 10W-30","Spark Plugs":"2x OEM"}',
    4695, NULL, 2600, 'parcel', 5.2, FALSE, FALSE, NULL, NULL
  ),
  (
    'TC-MOW-6001', 'LZE751GKA604A1', ARRAY['LZE75160'],
    'Exmark Lazer Z E-Series 60-Inch Commercial Zero-Turn (Kawasaki FX751V)',
    'exmark-lazer-z-e-series-60-kawasaki-fx751v', 'exmark', 'zero-turn-mowers',
    'new', 'UltraCut Series 4 60" fabricated deck paired with commercial Kawasaki FX751V engine.',
    'Flagship commercial landscaping zero-turn mower featuring full-floating UltraCut 60" deck, commercial Hydro-Gear ZT-3400 pumps, and tool-free belt access. Ships fully crated via LTL liftgate or ready for Greenwich OH will-call pickup.',
    '{"Deck":"60 in UltraCut Series 4","Engine":"Kawasaki FX751V 24.5HP","Ground Speed":"Up to 10 mph","Fuel Capacity":"12 Gal"}',
    1249900, NULL, 985000, 'freight_ltl', 1140.0, TRUE, TRUE, NULL, NULL
  ),
  (
    'TC-MOW-6102', '967844901', ARRAY['MZ61'],
    'Husqvarna MZ61 61-Inch 27HP Briggs Commercial Zero-Turn',
    'husqvarna-mz61-61-inch-27hp-zero-turn', 'husqvarna', 'zero-turn-mowers',
    'new', 'Heavy-duty 11-gauge fabricated 61" cutting deck with 27HP Briggs Endurance V-Twin.',
    'Built for estate owners and commercial crews demanding high acreage productivity with Hydro-Gear ZT-3100 serviceable transmissions.',
    '{"Deck":"61 in 11-Gauge Fabricated","Engine":"27HP Briggs Endurance V-Twin","Transmission":"Hydro-Gear ZT-3100"}',
    559900, 529900, 428000, 'freight_ltl', 770.0, TRUE, TRUE, NULL, NULL
  ),
  (
    'TC-USD-8001', 'ISX800-USED-412', ARRAY['ISX800'],
    '2024 Certified Used Ferris ISX800 52-Inch Commercial Zero-Turn (184 Hrs)',
    '2024-certified-used-ferris-isx800-52-zero-turn', 'ferris', 'used-equipment',
    'used', '4-point shop certified commercial trade-in with fresh spindle rebuild and Vanguard Oil Guard.',
    'Single-owner commercial trade-in inspected by TurfCraft Power Equipment master technicians: compression tested, hydrostatic pressure verified, fresh OEM fluids/filters, and rebuilt deck spindles. Backed by 90-day dealership powertrain guarantee.',
    '{"Model Year":"2024","Engine Hours":"184 hrs","Deck":"52 in iCD Commercial","Suspension":"ForeFront Independent"}',
    789000, 725000, 560000, 'freight_ltl', 980.0, TRUE, FALSE, 2024, 184
  )
) AS v(
  sku, mpn, xref, name, slug, brand_slug, cat_slug, cond, short_desc, long_desc,
  specs, price_cents, sale_price_cents, cost_cents, ship_class, weight_lbs,
  featured, bestseller, used_year, used_hours
)
JOIN public.brands b ON b.slug = v.brand_slug
JOIN public.categories c ON c.slug = v.cat_slug
ON CONFLICT (sku) DO NOTHING;

-- 6. Seed Inventory rows for all seeded products
INSERT INTO public.inventory (product_id, quantity_on_hand, reorder_point, warehouse_bin)
SELECT
  p.id,
  CASE
    WHEN p.sku = 'TC-SP-4822' THEN 4
    WHEN p.sku = 'TC-ENG-7350' THEN 2
    WHEN p.sku = 'TC-BLT-4329' THEN 6
    WHEN p.sku = 'TC-USD-8001' THEN 1
    WHEN p.shipping_class = 'freight_ltl' THEN 5
    ELSE 38
  END,
  CASE
    WHEN p.sku = 'TC-SP-4822' THEN 15
    WHEN p.sku = 'TC-ENG-7350' THEN 5
    WHEN p.sku = 'TC-BLT-4329' THEN 12
    WHEN p.shipping_class = 'freight_ltl' THEN 2
    ELSE 10
  END,
  CASE
    WHEN p.shipping_class = 'freight_ltl' THEN 'Bay A · Showroom Floor'
    ELSE 'Bay B-14 · Greenwich'
  END
FROM public.products p
ON CONFLICT (product_id) DO NOTHING;

-- 7. Seed Many-to-Many Product Compatibility (Parts Finder)
INSERT INTO public.product_compatibility (product_id, equipment_model_id, fitment_notes, is_verified)
SELECT p.id, em.id, v.notes, TRUE
FROM (VALUES
  ('TC-DK-5401', 'cub-cadet-zt1-54', 'Direct OEM 54-in fabricated deck fitment'),
  ('TC-DK-5401', 'cub-cadet-rzt-54', 'Fits 2015+ 54-in 6-point star spindle decks'),
  ('TC-SP-4822', 'cub-cadet-zt1-54', 'Requires 3 per 54-in deck'),
  ('TC-SP-4822', 'cub-cadet-rzt-54', 'Requires 3 per 54-in deck'),
  ('TC-BLT-4329', 'cub-cadet-zt1-54', 'Primary 54-in deck drive belt'),
  ('TC-BLT-4329', 'cub-cadet-rzt-54', 'Primary 54-in deck drive belt'),
  ('TC-BLD-5056', 'cub-cadet-zt1-54', 'Complete 3-blade set for 54-in deck'),
  ('TC-BLD-5056', 'cub-cadet-rzt-54', 'Complete 3-blade set for 54-in deck'),
  ('TC-ENG-7350', 'cub-cadet-zt1-54', 'Direct bolt-in Kohler 24HP replacement (verify 1"x3.16" crank)'),
  ('TC-TUN-7890', 'cub-cadet-zt1-54', 'Annual 100-hour Kohler 7000 Series service kit'),
  ('TC-TUN-7890', 'cub-cadet-xt1-lt46', 'Fits Kohler 7000 Series 22HP engine equipped models')
) AS v(sku, model_slug, notes)
JOIN public.products p ON p.sku = v.sku
JOIN public.equipment_models em ON em.slug = v.model_slug
ON CONFLICT DO NOTHING;

-- 8. Seed Shipping Zones & Methods
INSERT INTO public.shipping_zones (name, countries, is_default, is_active)
VALUES ('Contiguous United States', ARRAY['US'], TRUE, TRUE)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.shipping_methods (zone_id, code, name, description, shipping_class, base_rate_cents, free_over_cents, estimated_days_min, estimated_days_max, is_pickup, sort_order)
SELECT z.id, v.code, v.name, v.description, v.ship_class::public.shipping_class, v.base_rate, v.free_over, v.dmin, v.dmax, v.is_pickup, v.sort_order
FROM public.shipping_zones z
CROSS JOIN (VALUES
  ('ground_parcel', 'Standard Ground Shipping', 'Estimated 2–4 business days from Greenwich, OH', 'parcel', 1295, 9900, 2, 4, FALSE, 1),
  ('express_2day', 'Express 2-Day Air (Parts & Small Parcels)', 'Guaranteed 2-business-day delivery for OEM parts', 'parcel', 2495, NULL, 2, 2, FALSE, 2),
  ('ltl_freight', 'LTL Liftgate Freight Delivery', 'Insured crated freight with residential/commercial liftgate', 'freight_ltl', 14500, NULL, 4, 7, FALSE, 3),
  ('local_pickup', 'Local Counter Pickup — Greenwich, OH', '66 N Kniffin St · Ready in 2 hours during open hours', 'local_pickup_only', 0, 0, 0, 1, TRUE, 4)
) AS v(code, name, description, ship_class, base_rate, free_over, dmin, dmax, is_pickup, sort_order)
WHERE z.name = 'Contiguous United States'
ON CONFLICT (zone_id, code) DO NOTHING;

-- 9. Sample Dev Coupon
INSERT INTO public.coupons (code, description, discount_type, discount_value, min_order_cents, is_active)
VALUES ('SPRING10', '10% off OEM replacement parts orders over $100', 'percentage', 10, 10000, TRUE)
ON CONFLICT (code) DO NOTHING;

-- 10. Sample FAQs & Policy Pages
INSERT INTO public.faqs (category, question, answer, sort_order) VALUES
  ('Parts & Fitment', 'Where do I find my lawn mower model and serial number?', 'Check under the operator seat pan, along the rear hitch plate, or on the frame rail behind the right rear tire. Always match the full model plate number when ordering blades, belts, or spindles.', 1),
  ('Shipping & Freight', 'How are whole-good zero-turn mowers and crate engines shipped?', 'Complete mowers and crate engines ship crated via insured LTL liftgate freight (4–7 business days) or can be picked up assembled at our Greenwich, OH showroom.', 2),
  ('Payments', 'Which payment methods are accepted at checkout?', 'Supported payment options depend on your configured payment provider and billing jurisdiction. MoonPay Commerce availability and settlement methods depend on customer eligibility and regional regulations.', 3)
ON CONFLICT DO NOTHING;

INSERT INTO public.pages (title, slug, content_md, status) VALUES
  ('About TurfCraft Power Equipment', 'about', 'TurfCraft Power Equipment supplies commercial landscaping crews, municipal parks, and homeowners with genuine OEM lawn mower parts, crate replacement engines, and inspected whole-good mowers.', 'published'),
  ('Shipping & Freight Policy', 'shipping', 'In-stock OEM parts ordered before 3:00 PM EST ship same business day. Orders over $99 qualify for free ground parcel shipping within the contiguous US. Whole-good mowers and crate engines ship via insured LTL liftgate freight or local showroom will-call.', 'published'),
  ('Returns & Refunds Policy', 'returns', 'Unused OEM parts in original packaging may be returned within 30 days of delivery. Electrical components and installed parts are non-returnable unless defective under manufacturer warranty.', 'published'),
  ('Warranty Information', 'warranty', 'All new whole-good equipment and crate engines carry full factory manufacturer warranty. Certified used fleet units include our 90-day dealership powertrain guarantee.', 'published'),
  ('Privacy Policy', 'privacy', 'We collect only the information required to verify equipment fitment, process orders, coordinate freight deliveries, and support customer accounts. We never sell customer data.', 'published'),
  ('Terms & Conditions', 'terms', 'By placing an order through TurfCraft Power Equipment, you agree to verify model compatibility before installation and review freight delivery inspection instructions upon arrival.', 'published')
ON CONFLICT (slug) DO NOTHING;
