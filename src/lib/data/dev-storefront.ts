import type { ProductCondition, ShippingClass } from "@/types/database";

/**
 * DEVELOPMENT STOREFRONT DATA LAYER (Phase 3 UI)
 * Mirrors supabase/seed.sql cleanly so Phase 4 swaps these reads directly
 * to live Supabase PostgreSQL queries without changing UI component contracts.
 */

export interface StorefrontProduct {
  id: string;
  sku: string;
  mpn: string;
  crossReferenceMpns: string[];
  slug: string;
  name: string;
  brandSlug: string;
  brandName: string;
  categorySlug: string;
  subcategorySlug?: string;
  categoryName: string;
  partGroup?: "Deck & Blades" | "Engine & Tune-Up" | "Drivetrain & Tires";
  partSystem?: string | null;
  partType?: string | null;
  condition: ProductCondition;
  shortDescription: string;
  description: string;
  priceCents: number;
  salePriceCents?: number | null;
  stockQty: number;
  shippingClass: ShippingClass;
  shippingNote: string;
  rating: number;
  reviewCount: number;
  badgeText?: string;
  badgeTone?: "accent" | "primary" | "error";
  categoryHint: "mower" | "engine" | "part";
  imageUrl: string;
  galleryUrls?: string[];
  isFeatured?: boolean;
  isBestseller?: boolean;
  usedYear?: number;
  usedHours?: number;
  includedItems?: string[];
  specifications: Record<string, string>;
  compatibleModelSlugs: string[];
}

export interface StorefrontBrand {
  slug: string;
  name: string;
  tagline: string;
  letter: string;
  brandKind?: "mower" | "engine";
  isFeatured?: boolean;
  productCount: number;
  categories: string[];
}

export interface StorefrontEquipmentModel {
  slug: string;
  brandSlug: string;
  brandName: string;
  equipmentType: "Zero-Turn Mower" | "Riding Lawn Tractor" | "Walk-Behind Mower" | "Small Engine";
  modelNumber: string;
  modelName: string;
  deckSpec: string;
  engineSpec: string;
  transaxleSpec: string;
}

export interface StorefrontJunkyardUnit {
  id: string;
  yardStockNumber: string;
  year: number;
  brandSlug: string;
  brandName: string;
  model: string;
  equipmentType: "Zero-Turn Mower" | "Riding Lawn Tractor" | "Walk-Behind Mower";
  deckSize: string;
  engineInfo: string;
  donorReason: string;
  yardRow: string;
  dateArrived: string;
  goodParts: string[];
  wholeChassisPriceCents: number | null;
  imageUrl: string;
}

export const STORE_SETTINGS = {
  storeName: "TurfCraft Power Equipment",
  storeSubtitle: "Power Equipment",
  legalName: "TurfCraft Power Equipment",
  logoUrl: "/images/turfcraft-logo.png",
  faviconUrl: "/images/turfcraft-favicon.png",
  address: "3112 Rangeline St, Columbia, MO 65202",
  phone: "+1 (213) 852-6751",
  email: "support@turfcraftpowerequipment.store",
  hours: "Mon–Fri 8:00 AM – 5:00 PM EST · Sat 8:00 AM – 1:00 PM",
  announcementTag: "Mow More. Spend Less!",
  announcementMessage:
    "New & used mowers, tested OEM parts & salvage yard pulls · Free ground shipping on parts over $99",
  freeGroundThresholdCents: 9900,
  taxRateBps: 725,
};

export interface StorefrontCategory {
  slug: string;
  name: string;
  group: "mowers" | "parts" | "accessories";
  parentLabel: string;
  parentHref: string;
  tagline: string;
  description: string;
  bannerImage: string;
}

export const DEV_CATEGORIES: StorefrontCategory[] = [
  {
    slug: "zero-turn-mowers",
    name: "Zero-Turn Mowers",
    group: "mowers",
    parentLabel: "New Mowers",
    parentHref: "/new-mowers",
    tagline: "Fast, Tight-Turning Ride-On Mowers",
    description:
      "New and shop-certified zero-turn mowers built for fast cutting, tight turns around trees and landscaping, and heavy-duty home or crew use.",
    bannerImage: "/images/banners/mowers-hero-commercial-zt.jpg",
  },
  {
    slug: "riding-mowers",
    name: "Riding Mowers & Lawn Tractors",
    group: "mowers",
    parentLabel: "New Mowers",
    parentHref: "/new-mowers",
    tagline: "Steering-Wheel Sit-Down Lawn Tractors",
    description:
      "Comfortable steering-wheel riding lawn mowers and tractors built for 1 to 5+ acre yards, hilly lawns, and pulling yard carts or attachments.",
    bannerImage: "/images/banners/mowers-hero-riding-tractor.jpg",
  },
  {
    slug: "walk-behind-mowers",
    name: "Push & Walk-Behind Mowers",
    group: "mowers",
    parentLabel: "New Mowers",
    parentHref: "/new-mowers",
    tagline: "Self-Propelled & Commercial Walk-Behinds",
    description:
      "Easy-to-handle self-propelled and wide-cut walk-behind lawn mowers for smaller yards, fenced gates, slopes, and crisp lawn striping.",
    bannerImage: "/images/banners/mowers-hero-walk-behind.jpg",
  },
  {
    slug: "replacement-engines",
    name: "Replacement Crate Engines",
    group: "parts",
    parentLabel: "Parts & Engines",
    parentHref: "/categories/mower-engine-parts",
    tagline: "Factory V-Twin & Commercial Crate Motors",
    description:
      "Brand-new OEM Kohler and Briggs & Stratton Vanguard V-Twin crate engines with verified crankshaft dimensions and full factory warranties.",
    bannerImage: "/images/banners/parts-hero-vtwin-engine.jpg",
  },
  {
    slug: "blades-spindles",
    name: "Deck Kits, Blades & Spindles",
    group: "parts",
    parentLabel: "Parts & Engines",
    parentHref: "/categories/mower-engine-parts",
    tagline: "Forged Blades, Cast Spindles & Rebuild Kits",
    description:
      "Complete mower deck rebuild kits, cast-aluminum and cast-iron spindle assemblies, and factory-balanced high-lift steel blades.",
    bannerImage: "/images/banners/parts-hero-deck-rebuild.jpg",
  },
  {
    slug: "belts-pulleys",
    name: "Kevlar Belts & Pulleys",
    group: "parts",
    parentLabel: "Parts & Engines",
    parentHref: "/categories/mower-engine-parts",
    tagline: "Aramid-Cord Deck & Drive Belts",
    description:
      "OEM Kevlar aramid deck drive belts and steel idler pulleys engineered to resist commercial heat glazing, stretching, and rollover.",
    bannerImage: "/images/banners/parts-hero-deck-rebuild.jpg",
  },
  {
    slug: "filters-tune-up",
    name: "Filters & Tune-Up Kits",
    group: "parts",
    parentLabel: "Parts & Engines",
    parentHref: "/categories/mower-engine-parts",
    tagline: "Annual Service & Fluid Maintenance Kits",
    description:
      "Genuine OEM oil filters, air filters, fuel filters, spark plugs, and complete 100-hour V-Twin and diesel maintenance kits.",
    bannerImage: "/images/banners/parts-hero-hydro-service.jpg",
  },
  {
    slug: "drivetrain-transaxles",
    name: "Drivetrain & Hydro-Gear",
    group: "parts",
    parentLabel: "Parts & Engines",
    parentHref: "/categories/mower-engine-parts",
    tagline: "Hydrostatic Transaxles & Drive Assemblies",
    description:
      "Serviceable Hydro-Gear ZT-2800 / ZT-3100 transaxles, hydrostatic drive pumps, hydraulic filters, and drive hardware.",
    bannerImage: "/images/banners/parts-hero-hydro-service.jpg",
  },
  {
    slug: "tires-wheels",
    name: "Tires & Wheels",
    group: "accessories",
    parentLabel: "Accessories",
    parentHref: "/shop?category=accessories",
    tagline: "Commercial Turf Tires, Rims & Casters",
    description:
      "Heavy-duty 4-ply turf tire and steel rim assemblies, flat-free front caster wheels, and replacement wheel bearings.",
    bannerImage: "/images/products/turf-tire-wheel.jpg",
  },
  {
    slug: "batteries",
    name: "Batteries & Chargers",
    group: "accessories",
    parentLabel: "Accessories",
    parentHref: "/shop?category=accessories",
    tagline: "56V Lithium Packs, Chargers & AGM Starting Batteries",
    description:
      "Commercial-grade 56V ARC Lithium battery packs, rapid chargers, and high-CCA AGM mower starting batteries.",
    bannerImage: "/images/products/battery-charger-56v.jpg",
  },
  {
    slug: "attachments",
    name: "Attachments & Mulch Kits",
    group: "accessories",
    parentLabel: "Accessories",
    parentHref: "/shop?category=accessories",
    tagline: "OEM Mulch Baffles, Baggers & Deck Add-Ons",
    description:
      "Factory mulching baffle kits, discharge block-off plates, striping kits, and seasonal lawn tractor attachments.",
    bannerImage: "/images/products/mulch-kit-attachment.jpg",
  },
];

export const DEV_BRANDS: StorefrontBrand[] = [
  { slug: "john-deere", name: "John Deere", tagline: "Zero-Turns, Riding Tractors & OEM Parts", letter: "J", brandKind: "mower", isFeatured: true, productCount: 184, categories: ["Zero-Turn Mowers", "Riding Tractors", "Blades & Belts"] },
  { slug: "toro", name: "Toro", tagline: "TimeCutter, TimeMaster & Commercial Turf", letter: "T", brandKind: "mower", isFeatured: true, productCount: 162, categories: ["Walk-Behind", "Zero-Turn", "OEM Parts"] },
  { slug: "husqvarna", name: "Husqvarna", tagline: "Commercial Zero-Turns & Riding Tractors", letter: "H", brandKind: "mower", isFeatured: true, productCount: 148, categories: ["Commercial Zero-Turn", "Garden Tractors", "Deck Parts"] },
  { slug: "craftsman", name: "Craftsman", tagline: "Riding Lawn Tractors, Zero-Turns & Parts", letter: "C", brandKind: "mower", isFeatured: true, productCount: 120, categories: ["Riding Mowers", "Blades & Belts"] },
  { slug: "cub-cadet", name: "Cub Cadet", tagline: "Ultima ZT, Enduro Tractors & Deck Kits", letter: "C", brandKind: "mower", isFeatured: true, productCount: 210, categories: ["Zero-Turn", "Deck Rebuild Kits", "Spindles"] },
  { slug: "kubota", name: "Kubota", tagline: "Commercial Diesel & Gas Zero-Turn Fleet", letter: "K", brandKind: "mower", isFeatured: true, productCount: 96, categories: ["Diesel Zero-Turn", "Filters", "Blades"] },
  { slug: "ferris", name: "Ferris", tagline: "ISX Commercial Suspension Zero-Turns", letter: "F", brandKind: "mower", isFeatured: true, productCount: 88, categories: ["Commercial Zero-Turn", "Used Fleet", "Suspension Parts"] },
  { slug: "exmark", name: "Exmark", tagline: "Lazer Z, Radius & UltraCut Turf Parts", letter: "E", brandKind: "mower", isFeatured: true, productCount: 134, categories: ["Commercial Zero-Turn", "UltraCut Decks", "Pulleys"] },
  { slug: "hustler", name: "Hustler", tagline: "Raptor, FasTrak & Super Z Zero-Turns", letter: "H", brandKind: "mower", isFeatured: true, productCount: 94, categories: ["Zero-Turn", "Deck Kits"] },
  { slug: "bad-boy-mowers", name: "Bad Boy Mowers", tagline: "Maverick, ZT Elite & Outlaw Fleet", letter: "B", brandKind: "mower", isFeatured: true, productCount: 72, categories: ["Zero-Turn", "Deck Parts"] },
  { slug: "gravely", name: "Gravely", tagline: "Pro-Turn Commercial Mowers & OEM Belts", letter: "G", brandKind: "mower", isFeatured: true, productCount: 79, categories: ["Pro-Turn Mowers", "Belts", "Spindles"] },
  { slug: "ariens", name: "Ariens", tagline: "IKON, APEX & Edge Zero-Turn Mowers", letter: "A", brandKind: "mower", isFeatured: true, productCount: 64, categories: ["Zero-Turn", "OEM Parts"] },
  { slug: "troy-bilt", name: "Troy-Bilt", tagline: "Mustang Zero-Turns & Pony Lawn Tractors", letter: "T", brandKind: "mower", productCount: 83, categories: ["Riding Mowers", "Deck Kits"] },
  { slug: "snapper", name: "Snapper", tagline: "Hi-Vac Walk-Behinds & Rear-Engine Riders", letter: "S", brandKind: "mower", productCount: 49, categories: ["Walk-Behind", "OEM Parts"] },
  { slug: "scag", name: "Scag", tagline: "Turf Tiger, Cheetah & Marbain Blades", letter: "S", brandKind: "mower", isFeatured: true, productCount: 112, categories: ["Commercial Zero-Turn", "Forged Blades", "Belts"] },
  { slug: "dixie-chopper", name: "Dixie Chopper", tagline: "High-Speed Commercial Zero-Turns", letter: "D", brandKind: "mower", productCount: 58, categories: ["Spindles", "Belts"] },
  { slug: "grasshopper", name: "Grasshopper", tagline: "FrontMount & MidMount Commercial Mowers", letter: "G", brandKind: "mower", productCount: 52, categories: ["Commercial Mowers", "Deck Parts"] },
  { slug: "wright", name: "Wright", tagline: "Stander Commercial Stand-On Mowers", letter: "W", brandKind: "mower", productCount: 44, categories: ["Stand-On Mowers", "Blades"] },
  { slug: "spartan", name: "Spartan", tagline: "RZ, RT & SRT Commercial Zero-Turns", letter: "S", brandKind: "mower", productCount: 46, categories: ["Commercial Zero-Turn", "Parts"] },
  { slug: "walker", name: "Walker", tagline: "GHS Out-Front Collection Mowers", letter: "W", brandKind: "mower", productCount: 39, categories: ["Collection Mowers", "Parts"] },
  { slug: "bobcat", name: "Bobcat", tagline: "ZT Commercial Zero-Turn & Stand-On Fleet", letter: "B", brandKind: "mower", productCount: 41, categories: ["Zero-Turn", "Stand-On"] },
  { slug: "greenworks", name: "Greenworks", tagline: "Commercial & Residential Battery Mowers", letter: "G", brandKind: "mower", productCount: 37, categories: ["Battery Equipment", "Batteries"] },
  { slug: "ego", name: "EGO Power+", tagline: "56V Battery Zero-Turns & Walk-Behinds", letter: "E", brandKind: "mower", isFeatured: true, productCount: 54, categories: ["Battery Mowers", "56V Batteries", "Blades"] },
  { slug: "ryobi", name: "Ryobi", tagline: "Cordless Electric Riders & Walk-Behinds", letter: "R", brandKind: "mower", productCount: 33, categories: ["Walk-Behind", "Batteries"] },
  { slug: "simplicity", name: "Simplicity", tagline: "Broadmoor, Regent, Prestige & Courier Mowers", letter: "S", brandKind: "mower", productCount: 0, categories: ["Riding Tractors", "Zero-Turn", "OEM Parts"] },
  { slug: "bolens", name: "Bolens", tagline: "Riding Lawn Tractors, Walk-Behinds & OEM Parts", letter: "B", brandKind: "mower", productCount: 0, categories: ["Riding Tractors", "Walk-Behind", "OEM Parts"] },
  { slug: "yard-machines", name: "Yard Machines", tagline: "Residential Riding Tractors, Push Mowers & Parts", letter: "Y", brandKind: "mower", productCount: 0, categories: ["Riding Mowers", "Walk-Behind", "OEM Parts"] },
  { slug: "yard-man", name: "Yard-Man", tagline: "Lawn & Garden Tractors, Zero-Turns & Parts", letter: "Y", brandKind: "mower", productCount: 0, categories: ["Lawn Tractors", "Zero-Turn", "OEM Parts"] },
  { slug: "murray", name: "Murray", tagline: "Riding Lawn Tractors, Walk-Behinds & Parts", letter: "M", brandKind: "mower", productCount: 0, categories: ["Riding Mowers", "Walk-Behind", "OEM Parts"] },
  { slug: "lawn-boy", name: "Lawn-Boy", tagline: "Classic & Commercial Walk-Behind Mowers & Parts", letter: "L", brandKind: "mower", productCount: 0, categories: ["Walk-Behind", "Zero-Turn", "OEM Parts"] },
  { slug: "yardmax", name: "YARDMAX", tagline: "Self-Propelled & Push Gas Lawn Mowers & Parts", letter: "Y", brandKind: "mower", productCount: 0, categories: ["Walk-Behind", "OEM Parts"] },
  { slug: "kawasaki-engines", name: "Kawasaki Engines", tagline: "FX, FS, FR & FJ Commercial Turf Engines", letter: "K", brandKind: "engine", isFeatured: true, productCount: 0, categories: ["Crate Engines", "Tune-Up Kits", "OEM Filters"] },
  { slug: "kohler-engines", name: "Kohler Engines", tagline: "Command PRO, Confidant, 7000, Courage & XT", letter: "K", brandKind: "engine", isFeatured: true, productCount: 145, categories: ["Crate Engines", "Tune-Up Kits", "Starters"] },
  { slug: "briggs-stratton", name: "Briggs & Stratton", tagline: "Intek, Professional Series & EXi Engines", letter: "B", brandKind: "engine", isFeatured: true, productCount: 168, categories: ["Crate Engines", "Carburetors", "Filters"] },
  { slug: "vanguard", name: "Vanguard", tagline: "V-Twin, Big Block & Oil Guard Commercial", letter: "V", brandKind: "engine", isFeatured: true, productCount: 0, categories: ["Commercial V-Twin", "EFI Engines", "OEM Parts"] },
  { slug: "honda-engines", name: "Honda Engines", tagline: "GCV, GXV & GX Series Small Engines", letter: "H", brandKind: "engine", isFeatured: true, productCount: 0, categories: ["Walk-Behind Engines", "Commercial GX", "Tune-Up Kits"] },
  { slug: "kubota-engines", name: "Kubota Engines", tagline: "Commercial Gasoline & Diesel Turf Engines", letter: "K", brandKind: "engine", isFeatured: true, productCount: 0, categories: ["Diesel Engines", "Filters", "Fuel Systems"] },
  { slug: "yanmar", name: "Yanmar", tagline: "Compact Commercial Diesel Engines", letter: "Y", brandKind: "engine", productCount: 0, categories: ["Compact Diesel", "Filters", "Injectors"] },
  { slug: "yamaha-engines", name: "Yamaha Engines", tagline: "Single-Cylinder & V-Twin Turf Engines", letter: "Y", brandKind: "engine", productCount: 0, categories: ["V-Twin Engines", "Single-Cylinder", "OEM Parts"] },
  { slug: "subaru-robin", name: "Subaru / Robin", tagline: "EX & EH Legacy Engine Families", letter: "S", brandKind: "engine", productCount: 0, categories: ["EX / EH Series", "Carburetors", "Replacement Parts"] },
  { slug: "mtd-powermore", name: "MTD / Powermore", tagline: "Powermore Engine Families & OEM Parts", letter: "M", brandKind: "engine", productCount: 0, categories: ["Powermore Engines", "Carburetors", "Starters"] },
  { slug: "loncin", name: "Loncin", tagline: "G-Series & OEM Small Mower Engines", letter: "L", brandKind: "engine", productCount: 0, categories: ["G-Series Engines", "OEM Parts", "Filters"] },
  { slug: "tecumseh", name: "Tecumseh", tagline: "H, OH, OHH & TVT Legacy Engine Families", letter: "T", brandKind: "engine", productCount: 0, categories: ["Legacy Carburetors", "Ignition", "Tune-Up Parts"] },
  { slug: "onan", name: "Onan", tagline: "P-Series & Opposed-Twin Legacy Engines", letter: "O", brandKind: "engine", productCount: 0, categories: ["P-Series", "Opposed-Twin", "Hard-to-Find Parts"] },
  { slug: "predator", name: "Predator", tagline: "212cc, 301cc, 420cc & Replacement Engines", letter: "P", brandKind: "engine", productCount: 0, categories: ["Replacement Engines", "Carburetors", "Parts"] },
];

export const DEV_EQUIPMENT_MODELS: StorefrontEquipmentModel[] = [
  {
    slug: "cub-cadet-zt1-54",
    brandSlug: "cub-cadet",
    brandName: "Cub Cadet",
    equipmentType: "Zero-Turn Mower",
    modelNumber: "ZT1-54",
    modelName: "ZT1-54 Ultima (54-in Deck)",
    deckSpec: '54" 3-Blade Fabricated',
    engineSpec: "Kohler 7000 Series 24HP",
    transaxleSpec: "Hydro-Gear ZT-2800",
  },
  {
    slug: "cub-cadet-rzt-54",
    brandSlug: "cub-cadet",
    brandName: "Cub Cadet",
    equipmentType: "Zero-Turn Mower",
    modelNumber: "RZT-54",
    modelName: "RZT-54 (54-in Deck)",
    deckSpec: '54" 3-Blade Stamped',
    engineSpec: "Kohler 7000 Series 24HP",
    transaxleSpec: "Hydro-Gear EZT",
  },
  {
    slug: "john-deere-z335e",
    brandSlug: "john-deere",
    brandName: "John Deere",
    equipmentType: "Zero-Turn Mower",
    modelNumber: "Z335E",
    modelName: "Z335E ZTrak (42-in Deck)",
    deckSpec: '42" Accel Deep Deck',
    engineSpec: "Briggs & Stratton 20HP V-Twin",
    transaxleSpec: "Tuff Torq TZT7",
  },
  {
    slug: "husqvarna-mz61",
    brandSlug: "husqvarna",
    brandName: "Husqvarna",
    equipmentType: "Zero-Turn Mower",
    modelNumber: "MZ61",
    modelName: "MZ61 (967844901 · 61-in Deck)",
    deckSpec: '61" 11-Gauge Fabricated',
    engineSpec: "Briggs Endurance 27HP V-Twin",
    transaxleSpec: "Hydro-Gear ZT-3100",
  },
  {
    slug: "toro-timemaster-21199",
    brandSlug: "toro",
    brandName: "Toro",
    equipmentType: "Walk-Behind Mower",
    modelNumber: "21199",
    modelName: "TimeMaster 21199 (30-in)",
    deckSpec: '30" Dual-Force Deck',
    engineSpec: "Briggs & Stratton 223cc OHV",
    transaxleSpec: "Personal Pace Traction Drive",
  },
  {
    slug: "exmark-lazer-z-e-60",
    brandSlug: "exmark",
    brandName: "Exmark",
    equipmentType: "Zero-Turn Mower",
    modelNumber: "LZE751GKA604A1",
    modelName: "Lazer Z E-Series 60-Inch",
    deckSpec: '60" UltraCut Series 4',
    engineSpec: "Kawasaki FX751V 24.5HP",
    transaxleSpec: "Hydro-Gear ZT-3400",
  },
];

export const DEV_PRODUCTS: StorefrontProduct[] = [
  {
    id: "prod-dk-5401",
    sku: "TC-DK-5401",
    mpn: "918-04822B-KIT",
    crossReferenceMpns: ["918-04822A", "618-04822", "942-05056A", "954-04329A"],
    slug: "cub-cadet-54-deck-rebuild-kit-918-04822b",
    name: "54-Inch Complete Mower Deck Rebuild Kit (3 Spindles, 3 High-Lift Blades & Kevlar Belt)",
    brandSlug: "cub-cadet",
    brandName: "Cub Cadet",
    categorySlug: "mower-engine-parts",
    subcategorySlug: "blades-spindles",
    categoryName: "Deck Rebuild Kits",
    partGroup: "Deck & Blades",
    condition: "new",
    shortDescription: "Includes 3 cast aluminum 6-point star spindles, 3 forged high-lift blades, and 1 Kevlar belt.",
    description:
      "Restore factory cut quality and spindle concentricity on 54-inch fabricated and stamped Cub Cadet / MTD mower decks. Every component is matched to OEM torque specs and balanced prior to dispatch from our parts center.",
    priceCents: 22995,
    salePriceCents: 18495,
    stockQty: 42,
    shippingClass: "parcel",
    shippingNote: "In Stock · Ships Today",
    rating: 4.9,
    reviewCount: 68,
    badgeText: "Exact Fit · Save $45",
    badgeTone: "primary",
    categoryHint: "part",
    imageUrl: "/images/products/deck-rebuild-kit.jpg",
    galleryUrls: [
      "/images/products/deck-rebuild-kit.jpg",
      "/images/products/spindle-assembly.jpg",
      "/images/products/high-lift-blades.jpg",
      "/images/products/kevlar-belt.jpg",
    ],
    isFeatured: true,
    isBestseller: true,
    includedItems: [
      "3× Cast Aluminum 6-Point Star Deck Spindle Assemblies (918-04822B)",
      "3× Forged 18.63\" High-Lift Mulching Blades (942-05056A)",
      "1× 5/8\" × 148.25\" Kevlar Aramid Deck Drive Belt (954-04329A)",
      "12× Grade-8 Self-Tapping Spindle Mounting Bolts",
    ],
    specifications: {
      "OEM Kit MPN": "918-04822B-KIT",
      "Deck Width": "54 Inches (3-Blade)",
      "Spindle Mount": "6-Point Star Center Hole",
      "Belt Dimensions": '5/8" × 148.25" Kevlar Aramid',
      "Shipping Weight": "18.4 lbs (Ground Parcel)",
      Warranty: "1-Year OEM Replacement Warranty",
    },
    compatibleModelSlugs: ["cub-cadet-zt1-54", "cub-cadet-rzt-54"],
  },
  {
    id: "prod-mz61",
    sku: "967844901",
    mpn: "967844901",
    crossReferenceMpns: ["MZ61"],
    slug: "husqvarna-mz61-61-inch-27hp-zero-turn",
    name: "MZ61 61-Inch 27HP Briggs Commercial Zero-Turn",
    brandSlug: "husqvarna",
    brandName: "Husqvarna",
    categorySlug: "zero-turn-riding",
    subcategorySlug: "zero-turn-mowers",
    categoryName: "Zero-Turn Mowers",
    condition: "new",
    shortDescription: "11-gauge fabricated 61\" cutting deck paired with 27HP Briggs Endurance V-Twin and Hydro-Gear ZT-3100.",
    description:
      "Built for commercial turf crews and large estate properties. Features a rugged steel tubular frame, serviceable Hydro-Gear ZT-3100 transmissions, ergonomic high-back seat with armrests, and a heavy-duty 61-inch fabricated cutting deck.",
    priceCents: 614900,
    salePriceCents: 579900,
    stockQty: 6,
    shippingClass: "freight_ltl",
    shippingNote: "In Stock · Free Freight",
    rating: 4.9,
    reviewCount: 84,
    badgeText: "Save $350",
    badgeTone: "accent",
    categoryHint: "mower",
    imageUrl: "/images/products/zero-turn-commercial.jpg",
    isFeatured: true,
    isBestseller: true,
    specifications: {
      "Cutting Width": "61 Inches (11-Gauge Fabricated)",
      Engine: "27 HP Briggs & Stratton Endurance V-Twin",
      Transmissions: "Hydro-Gear ZT-3100 Serviceable",
      "Ground Speed": "Up to 8.5 mph",
      "Fuel Capacity": "5.0 Gallons",
      Fulfillment: "Crated LTL Liftgate or Local Showroom Pickup",
    },
    compatibleModelSlugs: ["husqvarna-mz61"],
  },
  {
    id: "prod-z335e",
    sku: "BG21142",
    mpn: "BG21142",
    crossReferenceMpns: ["Z335E"],
    slug: "john-deere-z335e-42-inch-ztrak-mower",
    name: "Z335E 42-Inch 20HP V-Twin ZTrak Mower",
    brandSlug: "john-deere",
    brandName: "John Deere",
    categorySlug: "zero-turn-riding",
    subcategorySlug: "zero-turn-mowers",
    categoryName: "Zero-Turn Mowers",
    condition: "new",
    shortDescription: "42-inch Accel Deep stamped deck, 20HP V-Twin OHV engine, and intuitive twin-lever steering.",
    description:
      "Dealer-inspected residential zero-turn delivering crisp cut quality up to 7 mph. Arrives leveled, blade-balanced, and ready for 1–3 acre residential lots.",
    priceCents: 339900,
    salePriceCents: null,
    stockQty: 9,
    shippingClass: "freight_ltl",
    shippingNote: "In Stock · Local & Freight",
    rating: 4.8,
    reviewCount: 142,
    badgeText: "Best Seller",
    badgeTone: "primary",
    categoryHint: "mower",
    imageUrl: "/images/products/zero-turn-estate.jpg",
    isFeatured: true,
    isBestseller: true,
    specifications: {
      "Cutting Width": "42 Inches (Accel Deep)",
      Engine: "20 HP V-Twin OHV",
      Transmission: "Dual Hydrostatic Tuff Torq",
      "Ground Speed": "Up to 7.0 mph",
      "Recommended Acreage": "1–3 Acres",
    },
    compatibleModelSlugs: ["john-deere-z335e"],
  },
  {
    id: "prod-tm21199",
    sku: "21199",
    mpn: "21199",
    crossReferenceMpns: ["TIMEMASTER-30"],
    slug: "toro-timemaster-30-inch-walk-behind",
    name: "TimeMaster 30-Inch Dual-Force Personal Pace",
    brandSlug: "toro",
    brandName: "Toro",
    categorySlug: "zero-turn-riding",
    subcategorySlug: "walk-behind-mowers",
    categoryName: "Walk-Behind Mowers",
    condition: "new",
    shortDescription: "Wide 30-inch dual-blade cutting path cuts mowing time by 40% with Personal Pace self-propel.",
    description:
      "Powered by a 223cc Briggs & Stratton OHV engine with Quick Stow storage handle and Dual-Force twin blades for fine mulching on residential and commercial detail trim work.",
    priceCents: 154900,
    salePriceCents: null,
    stockQty: 14,
    shippingClass: "parcel",
    shippingNote: "In Stock · Ships Today",
    rating: 4.7,
    reviewCount: 63,
    categoryHint: "mower",
    imageUrl: "/images/products/walk-behind-mower.jpg",
    isFeatured: true,
    specifications: {
      "Cutting Width": "30 Inches (Dual-Blade)",
      Engine: "223cc Briggs & Stratton OHV",
      Drive: "Personal Pace Rear-Wheel Drive",
      "Blade Stop": "Spin-Stop Blade Brake Clutch",
    },
    compatibleModelSlugs: ["toro-timemaster-21199"],
  },
  {
    id: "prod-kt735",
    sku: "TC-ENG-7350",
    mpn: "KT735-3031",
    crossReferenceMpns: ["KT735", "PA-KT735-3031"],
    slug: "kohler-7000-series-24hp-vertical-shaft-engine",
    name: '7000 Series 24HP Vertical Shaft Engine (1"×3.16")',
    brandSlug: "kohler-engines",
    brandName: "Kohler Engines",
    categorySlug: "mower-engine-parts",
    subcategorySlug: "replacement-engines",
    categoryName: "Replacement Engines",
    partGroup: "Engine & Tune-Up",
    condition: "new",
    shortDescription: 'Factory crate 725cc V-Twin vertical shaft engine with 1" × 3.16" crank and Smart-Choke.',
    description:
      "Brand-new OEM Kohler 7000 Series 24HP vertical shaft crate engine. Features pressurized oil lubrication, cast-iron cylinder liners, dual-element cyclonic air filtration, and 15-amp regulated charging.",
    priceCents: 129900,
    salePriceCents: 118900,
    stockQty: 2,
    shippingClass: "freight_ltl",
    shippingNote: "In Stock · OEM Crate",
    rating: 5.0,
    reviewCount: 31,
    badgeText: "Only 2 Left",
    badgeTone: "error",
    categoryHint: "engine",
    imageUrl: "/images/products/vtwin-crate-engine.jpg",
    isFeatured: true,
    isBestseller: true,
    specifications: {
      Horsepower: "24 HP (725cc V-Twin)",
      Crankshaft: '1" Diameter × 3.16" Length (Vertical)',
      "Charging System": "15 Amp Regulated",
      Lubrication: "Full-Pressure w/ Spin-On Oil Filter",
      "Crate Weight": "98 lbs (LTL Freight)",
    },
    compatibleModelSlugs: ["cub-cadet-zt1-54", "cub-cadet-rzt-54"],
  },
  {
    id: "prod-spindle",
    sku: "TC-SP-4822",
    mpn: "918-04822B",
    crossReferenceMpns: ["918-04822A", "618-04822"],
    slug: "cast-aluminum-6-point-star-deck-spindle-918-04822b",
    name: "Cast Aluminum 6-Point Star Deck Spindle Assembly",
    brandSlug: "cub-cadet",
    brandName: "Cub Cadet",
    categorySlug: "mower-engine-parts",
    subcategorySlug: "blades-spindles",
    categoryName: "Spindles & Pulleys",
    partGroup: "Deck & Blades",
    condition: "new",
    shortDescription: 'Pre-greased OEM spindle with grease zerk fitting for 54" Ultima & RZT mower decks.',
    description:
      "Direct factory replacement cast aluminum spindle housing with sealed precision ball bearings and 6-point star blade mount.",
    priceCents: 4495,
    salePriceCents: null,
    stockQty: 4,
    shippingClass: "parcel",
    shippingNote: "In Stock · Ships Today",
    rating: 4.8,
    reviewCount: 54,
    badgeText: "Exact Fit",
    badgeTone: "primary",
    categoryHint: "part",
    imageUrl: "/images/products/spindle-assembly.jpg",
    specifications: {
      "OEM MPN": "918-04822B",
      Housing: "Die-Cast Aluminum",
      "Blade Interface": "6-Point Star",
      "Pulley OD": "6.25 in",
    },
    compatibleModelSlugs: ["cub-cadet-zt1-54", "cub-cadet-rzt-54"],
  },
  {
    id: "prod-belt",
    sku: "TC-BLT-4329",
    mpn: "954-04329A",
    crossReferenceMpns: ["754-04329", "954-04329"],
    slug: "54-inch-kevlar-deck-drive-belt-954-04329a",
    name: '54-Inch Kevlar Aramid Deck Drive Belt (5/8"×148.25")',
    brandSlug: "cub-cadet",
    brandName: "Cub Cadet",
    categorySlug: "mower-engine-parts",
    subcategorySlug: "belts-pulleys",
    categoryName: "Belts",
    partGroup: "Deck & Blades",
    condition: "new",
    shortDescription: "High-tensile Kevlar aramid cord drive belt engineered for commercial deck heat.",
    description:
      "OEM-specification wrapped aramid deck drive belt designed to resist stretching, heat glazing, and pulley rollover.",
    priceCents: 4250,
    salePriceCents: null,
    stockQty: 6,
    shippingClass: "parcel",
    shippingNote: "In Stock · Ships Today",
    rating: 4.9,
    reviewCount: 41,
    badgeText: "Exact Fit",
    badgeTone: "primary",
    categoryHint: "part",
    imageUrl: "/images/products/kevlar-belt.jpg",
    specifications: {
      "OEM MPN": "954-04329A",
      Width: "5/8 in",
      Length: "148.25 in",
      Cord: "Kevlar Aramid",
    },
    compatibleModelSlugs: ["cub-cadet-zt1-54", "cub-cadet-rzt-54"],
  },
  {
    id: "prod-blades",
    sku: "TC-BLD-5056",
    mpn: "942-05056A",
    crossReferenceMpns: ["742-05056", "942-05056"],
    slug: "54-inch-high-lift-blade-3-pack-942-05056a",
    name: "54-Inch High-Lift Blade 3-Pack (Spare Set)",
    brandSlug: "cub-cadet",
    brandName: "Cub Cadet",
    categorySlug: "mower-engine-parts",
    subcategorySlug: "blades-spindles",
    categoryName: "Blades",
    partGroup: "Deck & Blades",
    condition: "new",
    shortDescription: "Matched 3-pack of forged high-lift OEM blades for clean bagging and side discharge.",
    description:
      "Factory-balanced set of 3 heavy-duty high-lift steel blades for 54-inch 6-point star spindle decks.",
    priceCents: 5800,
    salePriceCents: null,
    stockQty: 27,
    shippingClass: "parcel",
    shippingNote: "In Stock · Ships Today",
    rating: 4.9,
    reviewCount: 77,
    badgeText: "Exact Fit",
    badgeTone: "primary",
    categoryHint: "part",
    imageUrl: "/images/products/high-lift-blades.jpg",
    specifications: {
      "OEM MPN": "942-05056A",
      Length: "18.63 in",
      "Center Hole": "6-Point Star",
      "Pack Quantity": "3 Blades",
    },
    compatibleModelSlugs: ["cub-cadet-zt1-54", "cub-cadet-rzt-54"],
  },
  {
    id: "prod-tuneup",
    sku: "TC-TUN-7890",
    mpn: "32-789-02-S",
    crossReferenceMpns: ["32-789-01-S"],
    slug: "kohler-7000-series-tune-up-kit-32-789-02-s",
    name: "7000 Series Complete Engine Tune-Up & Oil Kit",
    brandSlug: "kohler-engines",
    brandName: "Kohler Engines",
    categorySlug: "mower-engine-parts",
    subcategorySlug: "filters-tune-up",
    categoryName: "Filters & Tune-Up Kits",
    partGroup: "Engine & Tune-Up",
    condition: "new",
    shortDescription: "OEM air filter, oil filter, fuel filter, 2 spark plugs, and 2 quarts 10W-30 Kohler oil.",
    description:
      "Complete 100-hour annual maintenance kit for Kohler KT715–KT745 7000 Series V-Twin engines.",
    priceCents: 4695,
    salePriceCents: null,
    stockQty: 19,
    shippingClass: "parcel",
    shippingNote: "In Stock · Ships Today",
    rating: 4.9,
    reviewCount: 92,
    badgeText: "OEM Kit",
    badgeTone: "primary",
    categoryHint: "part",
    imageUrl: "/images/banners/guide-oil-service.jpg",
    specifications: {
      "OEM MPN": "32-789-02-S",
      "Engine Series": "Kohler 7000 (KT715–KT745)",
      "Oil Included": "2 Quarts 10W-30",
    },
    compatibleModelSlugs: ["cub-cadet-zt1-54", "cub-cadet-rzt-54"],
  },
  {
    id: "prod-transaxle",
    sku: "TC-TRN-2800",
    mpn: "ZC-AUBB-3D1A-1PPX",
    crossReferenceMpns: ["ZT-2800-RH"],
    slug: "hydro-gear-zt-2800-transaxle-rh",
    name: "ZT-2800 Hydrostatic Transaxle Assembly (RH)",
    brandSlug: "cub-cadet",
    brandName: "Hydro-Gear / OEM",
    categorySlug: "mower-engine-parts",
    subcategorySlug: "drivetrain-transaxles",
    categoryName: "Drivetrain & Transaxles",
    partGroup: "Drivetrain & Tires",
    condition: "new",
    shortDescription: "Serviceable right-hand commercial-residential hydrostatic transaxle with spin-on filter.",
    description:
      "Genuine Hydro-Gear ZT-2800 right-hand transaxle unit featuring charge pump, shock valves, and spin-on fluid filtration.",
    priceCents: 68900,
    salePriceCents: null,
    stockQty: 5,
    shippingClass: "parcel",
    shippingNote: "In Stock · Ships Today",
    rating: 4.8,
    reviewCount: 19,
    badgeText: "Exact Fit",
    badgeTone: "primary",
    categoryHint: "part",
    imageUrl: "/images/products/hydro-transaxle.jpg",
    specifications: {
      Series: "Hydro-Gear ZT-2800",
      Side: "Right Hand (RH)",
      "Max Torque": "300 ft-lbs",
    },
    compatibleModelSlugs: ["cub-cadet-zt1-54"],
  },
  {
    id: "prod-exmark-60",
    sku: "LZE751GKA604A1",
    mpn: "LZE751GKA604A1",
    crossReferenceMpns: ["LAZER-Z-60"],
    slug: "exmark-lazer-z-e-series-60-kawasaki",
    name: "Lazer Z E-Series 60-Inch Kawasaki FX751V",
    brandSlug: "exmark",
    brandName: "Exmark",
    categorySlug: "zero-turn-riding",
    subcategorySlug: "zero-turn-mowers",
    categoryName: "Zero-Turn Mowers",
    condition: "new",
    shortDescription: 'Commercial 60" UltraCut Series 4 deck, Kawasaki FX751V 24.5HP, 10 mph ground speed.',
    description:
      "Commercial contractor benchmark zero-turn mower built for 1,000+ hour annual mowing duty with full-floating UltraCut 60\" deck.",
    priceCents: 1249900,
    salePriceCents: null,
    stockQty: 3,
    shippingClass: "freight_ltl",
    shippingNote: "In Stock · LTL / Pickup",
    rating: 5.0,
    reviewCount: 47,
    badgeText: "Commercial Flagship",
    badgeTone: "primary",
    categoryHint: "mower",
    imageUrl: "/images/products/zero-turn-commercial.jpg",
    specifications: {
      "Cutting Width": "60 Inches (UltraCut Series 4)",
      Engine: "Kawasaki FX751V 24.5HP",
      "Fuel Capacity": "12 Gallons",
      "Ground Speed": "10.0 mph",
    },
    compatibleModelSlugs: ["exmark-lazer-z-e-60"],
  },
  {
    id: "prod-used-ferris",
    sku: "TC-USD-8001",
    mpn: "ISX800-USED-412",
    crossReferenceMpns: ["ISX800"],
    slug: "2024-certified-used-ferris-isx800-52-zero-turn",
    name: '2024 Certified Used Ferris ISX800 52" Vanguard Oil Guard (184 Hrs)',
    brandSlug: "ferris",
    brandName: "Ferris",
    categorySlug: "used-equipment",
    subcategorySlug: "zero-turn-mowers",
    categoryName: "Used Equipment",
    condition: "used",
    shortDescription: "4-point shop certified commercial trade-in with ForeFront suspension and fresh deck spindles.",
    description:
      "Single-owner commercial trade-in inspected by TurfCraft Power Equipment master technicians: compression & leak-down passed, hydrostatic pressure tested, fresh OEM fluids/filters, and rebuilt deck spindles. Includes 90-day dealership powertrain guarantee.",
    priceCents: 899900,
    salePriceCents: 725000,
    stockQty: 1,
    shippingClass: "freight_ltl",
    shippingNote: "1 Unit Available · Shop Certified",
    rating: 5.0,
    reviewCount: 12,
    badgeText: "184 Hrs · Save $1,749",
    badgeTone: "accent",
    categoryHint: "mower",
    imageUrl: "/images/products/zero-turn-commercial.jpg",
    usedYear: 2024,
    usedHours: 184,
    specifications: {
      "Model Year": "2024",
      "Verified Hours": "184 Hours",
      Deck: '52" iCD Commercial Cutting System',
      Engine: "Briggs Vanguard 27HP Oil Guard",
      Inspection: "42-Point Shop Certified (90-Day Guarantee)",
    },
    compatibleModelSlugs: [],
  },
  {
    id: "prod-used-exmark",
    sku: "TC-USD-6023",
    mpn: "LZE801-USED-23",
    crossReferenceMpns: ["LAZER-Z-USED"],
    slug: "2023-certified-used-exmark-lazer-z-60",
    name: '2023 Certified Used Exmark Lazer Z E-Series 60" (Kawasaki FX801V · 312 Hrs)',
    brandSlug: "exmark",
    brandName: "Exmark",
    categorySlug: "used-equipment",
    subcategorySlug: "zero-turn-mowers",
    categoryName: "Used Equipment",
    condition: "used",
    shortDescription: "Fresh hydrostatic oil change, new forged blades, and verified 175 PSI cold compression.",
    description:
      "Well-maintained commercial fleet return serviced end-to-end in our shop. Ready to go straight onto your trailer.",
    priceCents: 1120000,
    salePriceCents: 889000,
    stockQty: 1,
    shippingClass: "freight_ltl",
    shippingNote: "1 Unit Available · LTL / Pickup",
    rating: 4.9,
    reviewCount: 8,
    badgeText: "312 Hrs · Fleet Trade-In",
    badgeTone: "accent",
    categoryHint: "mower",
    imageUrl: "/images/banners/hero-zero-turn.jpg",
    usedYear: 2023,
    usedHours: 312,
    specifications: {
      "Model Year": "2023",
      "Verified Hours": "312 Hours",
      Deck: '60" UltraCut Series 4',
      Engine: "Kawasaki FX801V",
    },
    compatibleModelSlugs: ["exmark-lazer-z-e-60"],
  },
  {
    id: "prod-refurb-xt1",
    sku: "TC-RFB-4622",
    mpn: "XT1-LT46-RFB",
    crossReferenceMpns: ["XT1-LT46"],
    slug: "2022-refurbished-cub-cadet-xt1-lt46-tractor",
    name: '2022 Certified Used Cub Cadet XT1 LT46 Enduro Riding Tractor (22HP Kohler · 64 Hrs)',
    brandSlug: "cub-cadet",
    brandName: "Cub Cadet",
    categorySlug: "used-equipment",
    subcategorySlug: "riding-mowers",
    categoryName: "Used Equipment",
    condition: "refurbished",
    shortDescription: "Dealer-reconditioned 46-inch lawn tractor with brand-new OEM drive belt and battery.",
    description:
      "Low-hour residential trade-in fully reconditioned with new AGM battery, balanced blades, fresh Kohler 10W-30 oil, and leveled 46-inch stamped deck.",
    priceCents: 249900,
    salePriceCents: 179500,
    stockQty: 1,
    shippingClass: "freight_ltl",
    shippingNote: "1 Unit Available · Ready Today",
    rating: 4.8,
    reviewCount: 15,
    badgeText: "64 Hrs · Reconditioned",
    badgeTone: "primary",
    categoryHint: "mower",
    imageUrl: "/images/products/zero-turn-estate.jpg",
    usedYear: 2022,
    usedHours: 64,
    specifications: {
      "Model Year": "2022",
      "Verified Hours": "64 Hours",
      Deck: '46" Twin-Blade AeroForce',
      Engine: "Kohler 7000 Series 22HP",
    },
    compatibleModelSlugs: [],
  },
  {
    id: "prod-vanguard-23",
    sku: "TC-ENG-3864",
    mpn: "386447-3079-G1",
    crossReferenceMpns: ["386447", "VANGUARD-23HP"],
    slug: "briggs-stratton-vanguard-23hp-vtwin-crate-engine",
    name: 'Vanguard 23HP Commercial V-Twin Crate Engine (627cc · 1" Shaft)',
    brandSlug: "briggs-stratton",
    brandName: "Briggs & Stratton",
    categorySlug: "mower-engine-parts",
    subcategorySlug: "replacement-engines",
    categoryName: "Replacement Engines",
    partGroup: "Engine & Tune-Up",
    condition: "new",
    shortDescription: "Commercial 627cc OHV V-Twin crate engine with Dura-Bore cast-iron cylinder sleeves and 16A alternator.",
    description:
      "Factory-fresh Briggs & Stratton Vanguard 23HP commercial replacement V-Twin engine. Engineered for zero-turn mowers, stump grinders, and commercial turf equipment with full-pressure lubrication and spin-on oil filtration.",
    priceCents: 184900,
    salePriceCents: 169900,
    stockQty: 3,
    shippingClass: "freight_ltl",
    shippingNote: "In Stock · OEM Crate",
    rating: 4.9,
    reviewCount: 28,
    badgeText: "Save $150",
    badgeTone: "accent",
    categoryHint: "engine",
    imageUrl: "/images/products/vtwin-crate-engine.jpg",
    specifications: {
      Horsepower: "23 HP (627cc V-Twin)",
      "Charging System": "16 Amp Regulated",
      "Cylinder Liners": "Dura-Bore Cast Iron",
      Warranty: "3-Year Commercial Limited Warranty",
    },
    compatibleModelSlugs: [],
  },
  {
    id: "prod-ego-56v-kit",
    sku: "TC-BAT-1005",
    mpn: "BA5600T-CH5500",
    crossReferenceMpns: ["BA5600T", "CH5500"],
    slug: "ego-power-56v-10ah-arc-lithium-battery-charger-kit",
    name: "56V 10.0Ah ARC Lithium Battery & 550W Rapid Charger Kit",
    brandSlug: "ego",
    brandName: "EGO Power+",
    categorySlug: "accessories",
    subcategorySlug: "batteries",
    categoryName: "Batteries & Chargers",
    condition: "new",
    shortDescription: "Keep-Cool phase-change 56V 10.0Ah lithium pack paired with fan-cooled 550W rapid charger.",
    description:
      "Genuine EGO Power+ commercial-grade 56V ARC Lithium battery pack and rapid charger bundle. Compatible with all EGO Power+ Z6 zero-turn mowers, Select Cut walk-behinds, and handheld turf equipment.",
    priceCents: 54900,
    salePriceCents: 49900,
    stockQty: 11,
    shippingClass: "parcel",
    shippingNote: "In Stock · Ships Today",
    rating: 4.9,
    reviewCount: 74,
    badgeText: "Save $50",
    badgeTone: "accent",
    categoryHint: "part",
    imageUrl: "/images/products/battery-charger-56v.jpg",
    specifications: {
      Voltage: "56V ARC Lithium",
      Capacity: "10.0 Ah (560 Wh)",
      Charger: "550W Rapid Fan-Cooled",
      "Full Charge Time": "70 Minutes",
    },
    compatibleModelSlugs: [],
  },
  {
    id: "prod-gravely-belt",
    sku: "TC-BLT-0720",
    mpn: "07200804",
    crossReferenceMpns: ["07200524", "PRO-TURN-60-BELT"],
    slug: "gravely-pro-turn-60-kevlar-deck-belt-07200804",
    name: 'Pro-Turn 60-Inch Heavy-Duty Kevlar Deck Drive Belt (OEM 07200804)',
    brandSlug: "gravely",
    brandName: "Gravely",
    categorySlug: "mower-engine-parts",
    subcategorySlug: "belts-pulleys",
    categoryName: "Belts",
    partGroup: "Deck & Blades",
    condition: "new",
    shortDescription: "Factory wrapped aramid-cord belt built for high-torque Gravely Pro-Turn 60\" X-Factor decks.",
    description:
      "Genuine OEM Gravely deck drive belt engineered for commercial Pro-Turn 200 and 400 series 60-inch cutting decks. Resists heat glazing and shock loads during heavy spring mowing.",
    priceCents: 6495,
    salePriceCents: null,
    stockQty: 16,
    shippingClass: "parcel",
    shippingNote: "In Stock · Ships Today",
    rating: 4.8,
    reviewCount: 33,
    badgeText: "OEM Spec",
    badgeTone: "primary",
    categoryHint: "part",
    imageUrl: "/images/products/kevlar-belt.jpg",
    specifications: {
      "OEM MPN": "07200804",
      "Deck Fit": '60" X-Factor Fabricated Deck',
      Reinforcement: "Wrapped Kevlar Aramid Cord",
    },
    compatibleModelSlugs: [],
  },
  {
    id: "prod-scag-blades",
    sku: "TC-BLD-4828",
    mpn: "482879",
    crossReferenceMpns: ["482881", "481708"],
    slug: "scag-turf-tiger-61-marbain-blade-3-pack-482879",
    name: 'Turf Tiger 61-Inch Forged Marbain Blade 3-Pack (21" OEM 482879)',
    brandSlug: "scag",
    brandName: "Scag",
    categorySlug: "mower-engine-parts",
    subcategorySlug: "blades-spindles",
    categoryName: "Blades",
    partGroup: "Deck & Blades",
    condition: "new",
    shortDescription: "Set of 3 genuine Scag 21-inch Marbain steel high-lift blades for 61\" Velocity Plus decks.",
    description:
      "Factory-balanced 3-pack of Scag OEM Marbain steel blades delivering extended edge retention and commercial-grade turf lift on 61-inch Turf Tiger, Cheetah, and Tiger Cat decks.",
    priceCents: 7850,
    salePriceCents: null,
    stockQty: 22,
    shippingClass: "parcel",
    shippingNote: "In Stock · Ships Today",
    rating: 5.0,
    reviewCount: 51,
    badgeText: "Commercial 3-Pack",
    badgeTone: "primary",
    categoryHint: "part",
    imageUrl: "/images/products/high-lift-blades.jpg",
    specifications: {
      "OEM MPN": "482879",
      Length: "21.0 in (3 Blades for 61\" Deck)",
      "Center Hole": "5/8 in",
      Steel: "Heat-Treated Marbain",
    },
    compatibleModelSlugs: [],
  },
  {
    id: "prod-kubota-filter-kit",
    sku: "TC-FLT-K700",
    mpn: "HH150-32430-KIT",
    crossReferenceMpns: ["HH150-32430", "K1211-82320"],
    slug: "kubota-z400-z700-oem-engine-hydraulic-filter-kit",
    name: "Z400 & Z700 Series OEM Engine & Hydraulic Filter Service Kit",
    brandSlug: "kubota",
    brandName: "Kubota",
    categorySlug: "mower-engine-parts",
    subcategorySlug: "filters-tune-up",
    categoryName: "Filters & Tune-Up Kits",
    partGroup: "Engine & Tune-Up",
    condition: "new",
    shortDescription: "Complete Kubota OEM oil, dual-stage air, fuel, and twin spin-on hydrostatic transmission filters.",
    description:
      "Keep your Kubota commercial zero-turn running at factory spec with this matched OEM maintenance filter pack covering both engine oil/air/fuel and twin hydrostatic transmission filtration.",
    priceCents: 8995,
    salePriceCents: null,
    stockQty: 14,
    shippingClass: "parcel",
    shippingNote: "In Stock · Ships Today",
    rating: 4.9,
    reviewCount: 29,
    badgeText: "OEM Kit",
    badgeTone: "primary",
    categoryHint: "part",
    imageUrl: "/images/banners/guide-oil-service.jpg",
    specifications: {
      "OEM Kit MPN": "HH150-32430-KIT",
      Contents: "Oil, Air, Fuel & 2× Hydro Filters",
      Series: "Kubota Z400 / Z700 Commercial",
    },
    compatibleModelSlugs: [],
  },
  {
    id: "prod-craftsman-t240",
    sku: "TC-MOW-T240",
    mpn: "CMXGRAM201304",
    crossReferenceMpns: ["T240", "T240-46"],
    slug: "craftsman-t240-46-inch-22hp-vtwin-riding-tractor",
    name: "T240 46-Inch 22HP Kohler V-Twin Riding Lawn Tractor",
    brandSlug: "craftsman",
    brandName: "Craftsman",
    categorySlug: "zero-turn-riding",
    subcategorySlug: "riding-mowers",
    categoryName: "Riding Lawn Mowers",
    condition: "new",
    shortDescription: "46-inch reinforced deck, 22HP Kohler 7000 V-Twin, foot-pedal hydrostatic drive, and cast-iron front axle.",
    description:
      "Dealer-assembled and PDI-inspected estate riding lawn tractor built for 1 to 3 acre residential yards. Features Turn Tight 5-inch turning radius, cruise control, and heavy-duty cast-iron front axle.",
    priceCents: 269900,
    salePriceCents: 249900,
    stockQty: 4,
    shippingClass: "freight_ltl",
    shippingNote: "In Stock · LTL / Pickup",
    rating: 4.7,
    reviewCount: 38,
    badgeText: "Save $200",
    badgeTone: "accent",
    categoryHint: "mower",
    imageUrl: "/images/products/zero-turn-estate.jpg",
    specifications: {
      "Cutting Width": "46 Inches (Twin-Blade)",
      Engine: "22 HP Kohler 7000 Series V-Twin",
      Transmission: "Foot-Pedal Hydrostatic",
      "Turning Radius": "5 Inches (Turn Tight)",
    },
    compatibleModelSlugs: [],
  },
  {
    id: "prod-badboy-spindle",
    sku: "TC-SPN-6015",
    mpn: "037-6015-50",
    crossReferenceMpns: ["037-6015-00"],
    slug: "bad-boy-maverick-54-cast-spindle-assembly-037-6015-50",
    name: 'Maverick & ZT Elite Heavy-Duty Deck Spindle Assembly (OEM 037-6015-50)',
    brandSlug: "bad-boy-mowers",
    brandName: "Bad Boy Mowers",
    categorySlug: "mower-engine-parts",
    subcategorySlug: "blades-spindles",
    categoryName: "Spindles & Pulleys",
    partGroup: "Deck & Blades",
    condition: "new",
    shortDescription: "Direct OEM replacement spindle housing with sealed precision bearings for 48\", 54\" & 60\" Bad Boy decks.",
    description:
      "Genuine Bad Boy Mowers spindle assembly designed for ZT Elite, Maverick, and Outlaw decks. Pre-assembled with heavy-duty bearings and mounting bolt hardware for quick shop replacement.",
    priceCents: 8450,
    salePriceCents: null,
    stockQty: 9,
    shippingClass: "parcel",
    shippingNote: "In Stock · Ships Today",
    rating: 4.9,
    reviewCount: 44,
    badgeText: "OEM Spec",
    badgeTone: "primary",
    categoryHint: "part",
    imageUrl: "/images/products/spindle-assembly.jpg",
    specifications: {
      "OEM MPN": "037-6015-50",
      "Deck Compatibility": '48", 54" & 60" Fabricated Decks',
      Bearings: "Sealed Heavy-Duty Ball Bearings",
    },
    compatibleModelSlugs: [],
  },
  {
    id: "prod-ariens-mulch-kit",
    sku: "TC-ATT-9152",
    mpn: "71514900",
    crossReferenceMpns: ["IKON-52-MULCH"],
    slug: "ariens-ikon-52-zero-turn-mulching-kit-71514900",
    name: 'IKON 52-Inch Commercial Mulching Baffle & Blade Kit (OEM 71514900)',
    brandSlug: "ariens",
    brandName: "Ariens",
    categorySlug: "accessories",
    subcategorySlug: "attachments",
    categoryName: "Attachments & Mulch Kits",
    condition: "new",
    shortDescription: "Heavy-gauge steel mulching baffles, chute cover, 3 curved mulching blades, and mounting hardware.",
    description:
      "Convert your Ariens IKON 52-inch zero-turn into a fine-clipping mulcher. Includes powder-coated steel internal deck baffles, discharge block-off plate, and 3 OEM curved mulching blades.",
    priceCents: 19900,
    salePriceCents: null,
    stockQty: 7,
    shippingClass: "parcel",
    shippingNote: "In Stock · Ships Today",
    rating: 4.8,
    reviewCount: 22,
    badgeText: "OEM Attachment",
    badgeTone: "primary",
    categoryHint: "part",
    imageUrl: "/images/products/mulch-kit-attachment.jpg",
    specifications: {
      "OEM MPN": "71514900",
      "Deck Size": "52 Inches",
      Included: "Steel Baffle, Chute Cover, 3 Mulch Blades & Hardware",
    },
    compatibleModelSlugs: [],
  },
  {
    id: "prod-turf-tire-20x10",
    sku: "TC-TIR-2010",
    mpn: "TM-201000-8-4B",
    crossReferenceMpns: ["20X10.00-8", "20X10-8-TURF"],
    slug: "heavy-duty-20x10-8-4ply-turf-tire-steel-wheel-assembly",
    name: '20×10.00-8 Heavy-Duty 4-Ply Turf Tire & 4-Bolt Steel Rim Assembly',
    brandSlug: "toro",
    brandName: "Toro",
    categorySlug: "accessories",
    subcategorySlug: "tires-wheels",
    categoryName: "Tires & Wheels",
    condition: "new",
    shortDescription: "Pre-mounted 4-ply commercial chevron turf tire on powder-coated 4-lug steel wheel rim.",
    description:
      "Ready-to-bolt-on rear drive wheel and 4-ply tubeless turf tire assembly engineered for zero-turn mowers and heavy riding tractors. Wide shoulder lugs protect damp turf while maximizing hillside traction.",
    priceCents: 12995,
    salePriceCents: 11495,
    stockQty: 18,
    shippingClass: "parcel",
    shippingNote: "In Stock · Ships Today",
    rating: 4.8,
    reviewCount: 36,
    badgeText: "Save $15",
    badgeTone: "accent",
    categoryHint: "part",
    imageUrl: "/images/products/turf-tire-wheel.jpg",
    specifications: {
      "Tire Size": "20×10.00-8 (4-Ply Tubeless)",
      "Bolt Pattern": '4-Lug on 4" Bolt Circle',
      "Max Load": "1,190 lbs @ 22 PSI",
      Rim: "Powder-Coated Heavy Steel",
    },
    compatibleModelSlugs: [],
  },
  {
    id: "prod-jd-mulch-control",
    sku: "TC-ATT-BUC10",
    mpn: "BUC10705",
    crossReferenceMpns: ["BM21816", "JD-42-MULCH"],
    slug: "john-deere-42-inch-accel-deep-mulchcontrol-kit-buc10705",
    name: '42-Inch Accel Deep MulchControl Baffle & Blade Kit (OEM BUC10705)',
    brandSlug: "john-deere",
    brandName: "John Deere",
    categorySlug: "accessories",
    subcategorySlug: "attachments",
    categoryName: "Attachments & Mulch Kits",
    condition: "new",
    shortDescription: "Switch between side-discharge and full mulching in seconds on 42\" Accel Deep ZTrak & X300 decks.",
    description:
      "Genuine John Deere MulchControl attachment kit featuring lever-actuated baffle door, sealed deck dividers, and matched mulching blades for 42-inch Accel Deep decks.",
    priceCents: 21900,
    salePriceCents: null,
    stockQty: 8,
    shippingClass: "parcel",
    shippingNote: "In Stock · Ships Today",
    rating: 4.9,
    reviewCount: 47,
    badgeText: "OEM Attachment",
    badgeTone: "primary",
    categoryHint: "part",
    imageUrl: "/images/products/mulch-kit-attachment.jpg",
    specifications: {
      "OEM MPN": "BUC10705",
      "Deck Fit": '42" Accel Deep (Z335E, X330, X350)',
      Actuation: "One-Touch Lever Baffle",
    },
    compatibleModelSlugs: ["john-deere-z335e"],
  },
  // --- TESTED USED OEM PARTS (/used-parts) ---
  {
    id: "prod-used-zt3100",
    sku: "TC-UP-3100RH",
    mpn: "ZJ-GCEE-3L7B-2PPX",
    crossReferenceMpns: ["ZT-3100-RH", "5104008", "116-4391"],
    slug: "used-tested-hydro-gear-zt-3100-transaxle-rh",
    name: "Shop-Tested Used Hydro-Gear ZT-3100 Transaxle Assembly (RH · 210 Hrs)",
    brandSlug: "ferris",
    brandName: "Hydro-Gear / Ferris",
    categorySlug: "used-parts",
    subcategorySlug: "drivetrain-transaxles",
    categoryName: "Used OEM Parts",
    partGroup: "Drivetrain & Tires",
    condition: "used",
    shortDescription:
      "Pulled from a low-hour 2022 commercial fleet donor. Bench-tested for forward/reverse charge pressure with zero housing leaks.",
    description:
      "Genuine OEM Hydro-Gear ZT-3100 right-hand commercial hydrostatic transaxle pulled from a frame-damaged 210-hour unit. Pressure-tested on our hydraulic bench, spline shaft checked true, and drained for safe parcel shipment. Backed by our 30-day fitment & function guarantee.",
    priceCents: 98500,
    salePriceCents: 49500,
    stockQty: 1,
    shippingClass: "parcel",
    shippingNote: "1 Pulled Unit · Bench Tested",
    rating: 4.9,
    reviewCount: 14,
    badgeText: "Save $490 · Tested",
    badgeTone: "accent",
    categoryHint: "part",
    imageUrl: "/images/products/hydro-transaxle.jpg",
    usedYear: 2022,
    usedHours: 210,
    specifications: {
      "OEM MPN": "ZJ-GCEE-3L7B-2PPX",
      Condition: "Shop-Tested Used OEM (Pulled @ 210 Hrs)",
      "Pressure Test": "Passed Forward & Reverse Bench Load Test",
      Warranty: "30-Day TurfCraft Used Parts Guarantee",
    },
    compatibleModelSlugs: ["husqvarna-mz61"],
  },
  {
    id: "prod-used-kohler-25",
    sku: "TC-UP-CH730",
    mpn: "CH730-3105-USED",
    crossReferenceMpns: ["CH730", "COMMAND-25HP"],
    slug: "used-running-kohler-command-pro-25hp-vtwin-engine",
    name: 'Tested Running Used Kohler Command Pro 25HP V-Twin Engine (165 PSI · 1" Shaft)',
    brandSlug: "kohler-engines",
    brandName: "Kohler Engines",
    categorySlug: "used-parts",
    subcategorySlug: "replacement-engines",
    categoryName: "Used OEM Parts",
    partGroup: "Engine & Tune-Up",
    condition: "used",
    shortDescription:
      "Test-run in shop with 165 PSI cold compression on both cylinders, clean oil, and verified charging stator output.",
    description:
      "Pulled running from a rusted-deck commercial mower. Compression verified at 165 PSI (Cyl #1) and 162 PSI (Cyl #2), steady idle and WOT throttle response, zero crankcase smoke, and clean 1-inch PTO shaft.",
    priceCents: 219500,
    salePriceCents: 99500,
    stockQty: 1,
    shippingClass: "freight_ltl",
    shippingNote: "1 Engine · Compression Verified",
    rating: 5.0,
    reviewCount: 11,
    badgeText: "165 PSI · Save 55%",
    badgeTone: "accent",
    categoryHint: "engine",
    imageUrl: "/images/products/vtwin-crate-engine.jpg",
    usedYear: 2021,
    usedHours: 340,
    specifications: {
      "Engine Model": "Kohler Command Pro CH730 (25HP)",
      Compression: "165 PSI / 162 PSI Verified",
      "Crankshaft Spec": '1" Diameter × 3.16" Length',
      Warranty: "30-Day Start-Up & Fitment Guarantee",
    },
    compatibleModelSlugs: [],
  },
  {
    id: "prod-used-exmark-pto",
    sku: "TC-UP-1161620",
    mpn: "116-1620-USED",
    crossReferenceMpns: ["116-1620", "109-9282", "GT3.5-MC07"],
    slug: "used-tested-exmark-toro-ogura-electric-pto-clutch-116-1620",
    name: "Shop-Tested Used Exmark / Toro Ogura Electric PTO Clutch (OEM 116-1620)",
    brandSlug: "exmark",
    brandName: "Exmark",
    categorySlug: "used-parts",
    subcategorySlug: "belts-pulleys",
    categoryName: "Used OEM Parts",
    partGroup: "Engine & Tune-Up",
    condition: "used",
    shortDescription:
      "Verified 3.2 Ohm coil resistance, strong magnetic engagement, and smooth bearing rotation. Fits Lazer Z & Z Master.",
    description:
      "Genuine Ogura OEM electric PTO clutch pulled from an Exmark Lazer Z E-Series donor. Coil tested to spec (3.2 Ohms), air gap inspected, pulley groove clean and true, and wiring pigtail intact.",
    priceCents: 38900,
    salePriceCents: 16500,
    stockQty: 2,
    shippingClass: "parcel",
    shippingNote: "In Stock · Bench Tested",
    rating: 4.8,
    reviewCount: 19,
    badgeText: "Save $224 · Tested",
    badgeTone: "primary",
    categoryHint: "part",
    imageUrl: "/images/products/spindle-assembly.jpg",
    specifications: {
      "OEM MPN": "116-1620 (Ogura GT3.5-MC07)",
      "Coil Test": "3.2 Ohms · Strong Snap Engagement",
      "Bore Size": '1.125" Crankshaft Bore',
      Warranty: "30-Day Electrical & Fitment Guarantee",
    },
    compatibleModelSlugs: ["exmark-lazer-z-e-60"],
  },
  {
    id: "prod-used-scag-deck",
    sku: "TC-UP-SCG61DK",
    mpn: "462155-USED",
    crossReferenceMpns: ["462155", "SCAG-61-DECK"],
    slug: "used-straight-scag-61-velocity-plus-fabricated-deck-shell",
    name: 'Straight Used Scag 61" Velocity Plus Fabricated Mower Deck Shell (Bare)',
    brandSlug: "scag",
    brandName: "Scag",
    categorySlug: "used-parts",
    subcategorySlug: "blades-spindles",
    categoryName: "Used OEM Parts",
    partGroup: "Deck & Blades",
    condition: "used",
    shortDescription:
      "Solid 7-gauge tri-plate steel commercial deck shell with zero structural welds, cracks, or rust-through.",
    description:
      "Hard-to-find straight commercial 61-inch Scag Velocity Plus bare deck shell pulled from a Turf Tiger donor. Original powder coat shows normal cosmetic wear, all spindle mounting rings are flat, and front baffle plate is straight.",
    priceCents: 165000,
    salePriceCents: 69500,
    stockQty: 1,
    shippingClass: "freight_ltl",
    shippingNote: "1 Deck Shell · Freight or Pickup",
    rating: 4.9,
    reviewCount: 7,
    badgeText: "No Welds · Save 58%",
    badgeTone: "accent",
    categoryHint: "part",
    imageUrl: "/images/products/deck-rebuild-kit.jpg",
    specifications: {
      "Deck Width": "61 Inches (Velocity Plus)",
      "Steel Gauge": "Tri-Plate Heavy Commercial Steel",
      Condition: "Structurally Straight · Zero Cracks or Patches",
      Fulfillment: "Palletized LTL Freight or Local Yard Pickup",
    },
    compatibleModelSlugs: [],
  },
  {
    id: "prod-used-jd-spindle",
    sku: "TC-UP-AM144608",
    mpn: "AM144608-USED",
    crossReferenceMpns: ["AM144608", "AM137097"],
    slug: "used-oem-john-deere-cast-aluminum-spindle-pulley-am144608",
    name: "Inspected Used OEM John Deere Spindle & Pulley Assembly (AM144608)",
    brandSlug: "john-deere",
    brandName: "John Deere",
    categorySlug: "used-parts",
    subcategorySlug: "blades-spindles",
    categoryName: "Used OEM Parts",
    partGroup: "Deck & Blades",
    condition: "used",
    shortDescription:
      "Tight, quiet bearings with straight OEM top pulley and clean mounting threads. Fits Z335E, X300 & S240 decks.",
    description:
      "Genuine John Deere OEM spindle housing pulled from a low-hour residential mower. Bearings spin silently with zero vertical play, keyway is crisp, and bolt threads have been chased clean.",
    priceCents: 10995,
    salePriceCents: 4850,
    stockQty: 4,
    shippingClass: "parcel",
    shippingNote: "In Stock · Ships Today",
    rating: 4.8,
    reviewCount: 23,
    badgeText: "Save 56% · OEM Pull",
    badgeTone: "primary",
    categoryHint: "part",
    imageUrl: "/images/products/spindle-assembly.jpg",
    specifications: {
      "OEM MPN": "AM144608",
      "Bearing Check": "Zero Runout · Quiet Spin Verified",
      "Fits Decks": '42" & 48" Accel Deep / Edge Decks',
      Warranty: "30-Day Fitment Guarantee",
    },
    compatibleModelSlugs: ["john-deere-z335e"],
  },
  {
    id: "prod-used-rear-wheels",
    sku: "TC-UP-WHL2210",
    mpn: "539113038-PAIR-USED",
    crossReferenceMpns: ["539113038", "22X10-10-USED"],
    slug: "used-matched-pair-husqvarna-22x10-10-rear-turf-wheels",
    name: 'Used Matched Pair Husqvarna / Gravely 22×10-10 Rear Turf Tires & Rims (80% Tread)',
    brandSlug: "husqvarna",
    brandName: "Husqvarna",
    categorySlug: "used-parts",
    subcategorySlug: "tires-wheels",
    categoryName: "Used OEM Parts",
    partGroup: "Drivetrain & Tires",
    condition: "used",
    shortDescription:
      "Matched left & right 4-bolt commercial rear wheel assemblies holding full 20 PSI with ~80% remaining chevron tread.",
    description:
      "Clean pulled rear tire and steel wheel pair with no dry-rot cracking, no bent bead lips, and tight lug holes. Pressure-checked for 72 hours at 20 PSI before listing.",
    priceCents: 31900,
    salePriceCents: 14900,
    stockQty: 1,
    shippingClass: "parcel",
    shippingNote: "1 Matched Pair · Ships Today",
    rating: 4.9,
    reviewCount: 9,
    badgeText: "80% Tread · Pair",
    badgeTone: "accent",
    categoryHint: "part",
    imageUrl: "/images/products/turf-tire-wheel.jpg",
    specifications: {
      "Tire Size": "22×10.00-10 (Matched Pair)",
      "Bolt Pattern": '4-Lug on 4" Bolt Circle',
      "Tread Remaining": "~80% Even Wear · No Plugs",
    },
    compatibleModelSlugs: ["husqvarna-mz61"],
  },
  {
    id: "prod-jd-x350",
    sku: "TC-JD-X350",
    mpn: "M0X350-48",
    crossReferenceMpns: ["X350-48", "X350"],
    slug: "john-deere-x350-48-inch-select-series-riding-tractor",
    name: 'X350 48-Inch 21.5HP Kawasaki V-Twin Select Series Riding Tractor',
    brandSlug: "john-deere",
    brandName: "John Deere",
    categorySlug: "zero-turn-riding",
    subcategorySlug: "riding-mowers",
    categoryName: "Riding Mowers & Lawn Tractors",
    condition: "new",
    shortDescription: '48-inch Accel Deep mower deck, 21.5HP Kawasaki V-Twin, Twin Touch hydrostatic pedals, and 4-year warranty.',
    description:
      "Dealer-prepped John Deere Select Series X350 riding lawn tractor with Twin Touch foot controls, cast-iron front axle, and 48-inch Accel Deep deck ready for 1–4 acre lawns.",
    priceCents: 419900,
    salePriceCents: null,
    stockQty: 5,
    shippingClass: "freight_ltl",
    shippingNote: "In Stock · LTL / Pickup",
    rating: 4.9,
    reviewCount: 64,
    badgeText: "Select Series",
    badgeTone: "primary",
    categoryHint: "mower",
    imageUrl: "/images/banners/mowers-hero-riding-tractor.jpg",
    specifications: {
      "Cutting Width": "48 Inches (Accel Deep)",
      Engine: "21.5 HP Kawasaki V-Twin",
      Transmission: "K46 Twin Touch Hydrostatic",
      "Recommended Acreage": "1–4 Acres",
    },
    compatibleModelSlugs: [],
  },
  {
    id: "prod-cub-zt1-54-new",
    sku: "TC-CC-ZT154",
    mpn: "17AREACN010",
    crossReferenceMpns: ["ZT1-54", "ULTIMA-ZT1-54"],
    slug: "cub-cadet-ultima-zt1-54-24hp-kohler-zero-turn",
    name: 'Ultima ZT1-54 54-Inch 24HP Kohler 7000 Series Zero-Turn Mower',
    brandSlug: "cub-cadet",
    brandName: "Cub Cadet",
    categorySlug: "zero-turn-riding",
    subcategorySlug: "zero-turn-mowers",
    categoryName: "Zero-Turn Mowers",
    condition: "new",
    shortDescription: '54-inch fabricated AeroForce deck, 24HP Kohler 7000 V-Twin, and dual Hydro-Gear ZT-2800 drives.',
    description:
      "Heavy-duty residential and estate zero-turn mower built on a continuous 2-inch tubular steel frame with a fabricated 54-inch AeroForce deck and high-back suspension seat.",
    priceCents: 429900,
    salePriceCents: 399900,
    stockQty: 4,
    shippingClass: "freight_ltl",
    shippingNote: "In Stock · LTL / Pickup",
    rating: 4.8,
    reviewCount: 79,
    badgeText: "Save $300",
    badgeTone: "accent",
    categoryHint: "mower",
    imageUrl: "/images/products/zero-turn-estate.jpg",
    specifications: {
      "Cutting Width": "54 Inches (Fabricated AeroForce)",
      Engine: "24 HP Kohler 7000 Series V-Twin",
      Transmission: "Dual Hydro-Gear ZT-2800",
      "Ground Speed": "Up to 7.5 mph",
    },
    compatibleModelSlugs: ["cub-cadet-zt1-54"],
  },
  {
    id: "prod-used-toro-50",
    sku: "TC-USD-TC5022",
    mpn: "75750-USED-118",
    crossReferenceMpns: ["TIMECUTTER-50"],
    slug: "2022-certified-used-toro-timecutter-50-myride-zero-turn",
    name: '2022 Certified Used Toro TimeCutter 50" MyRIDE Zero-Turn (118 Hrs)',
    brandSlug: "toro",
    brandName: "Toro",
    categorySlug: "used-equipment",
    subcategorySlug: "zero-turn-mowers",
    categoryName: "Used Equipment",
    condition: "used",
    shortDescription: "Low-hour 50-inch IronForged fabricated deck with MyRIDE suspended operator platform and fresh tune-up.",
    description:
      "Clean single-owner trade-in with 118 verified hours. Passed our 42-point inspection with fresh OEM blades, engine oil/filter, air filter, and verified hydrostatic drive pressure.",
    priceCents: 419900,
    salePriceCents: 315000,
    stockQty: 1,
    shippingClass: "freight_ltl",
    shippingNote: "1 Unit Available · Shop Certified",
    rating: 4.9,
    reviewCount: 16,
    badgeText: "118 Hrs · Save $1,049",
    badgeTone: "accent",
    categoryHint: "mower",
    imageUrl: "/images/products/zero-turn-commercial.jpg",
    usedYear: 2022,
    usedHours: 118,
    specifications: {
      "Model Year": "2022",
      "Verified Hours": "118 Hours",
      Deck: '50" IronForged Fabricated',
      Engine: "23 HP Kawasaki FR691V",
      Inspection: "42-Point Shop Certified (90-Day Guarantee)",
    },
    compatibleModelSlugs: [],
  },
];

export const DEV_JUNKYARD_UNITS: StorefrontJunkyardUnit[] = [
  {
    id: "jy-exmark-60",
    yardStockNumber: "JY-2041",
    year: 2019,
    brandSlug: "exmark",
    brandName: "Exmark",
    model: 'Lazer Z E-Series 60" (LZE751GKA604A1)',
    equipmentType: "Zero-Turn Mower",
    deckSize: '60" UltraCut Series 4',
    engineInfo: "Kawasaki FX751V (Blown Crank — Parts Engine)",
    donorReason: "Engine rod knock; clean commercial chassis & straight deck",
    yardRow: "Row A · Commercial ZT",
    dateArrived: "In Yard Now",
    goodParts: [
      'Straight 60" Deck Shell',
      "Hydro-Gear ZT-3400 (LH & RH)",
      "Ogura PTO Clutch",
      "Suspension Seat & ROPS",
      "Fuel Tanks & Console",
    ],
    wholeChassisPriceCents: 145000,
    imageUrl: "/images/banners/used-fleet-hero-lot.jpg",
  },
  {
    id: "jy-jd-z355e",
    yardStockNumber: "JY-2038",
    year: 2020,
    brandSlug: "john-deere",
    brandName: "John Deere",
    model: 'Z355E ZTrak 48" Accel Deep',
    equipmentType: "Zero-Turn Mower",
    deckSize: '48" Accel Deep',
    engineInfo: "Briggs & Stratton 22HP V-Twin (Good Carb & Starter)",
    donorReason: "Bent rear frame tab; low-hour deck & drive assemblies intact",
    yardRow: "Row B · Residential ZT",
    dateArrived: "In Yard Now",
    goodParts: [
      '48" Accel Deep Deck',
      "Tuff Torq TZT7 Transaxles",
      "3× OEM Cast Spindles",
      "Steering Levers & Linkages",
      "Rear Tires & Rims",
    ],
    wholeChassisPriceCents: 65000,
    imageUrl: "/images/products/zero-turn-estate.jpg",
  },
  {
    id: "jy-cub-rzt54",
    yardStockNumber: "JY-2034",
    year: 2018,
    brandSlug: "cub-cadet",
    brandName: "Cub Cadet",
    model: 'RZT-54 Zero-Turn (54" Deck)',
    equipmentType: "Zero-Turn Mower",
    deckSize: '54" 3-Blade Stamped',
    engineInfo: "Kohler 7000 Series 24HP (Good Heads, Stator & Carb)",
    donorReason: "Left EZT drive failed; full deck, right drive & front casters good",
    yardRow: "Row B · Residential ZT",
    dateArrived: "In Yard Now",
    goodParts: [
      "Right-Hand Hydro-Gear EZT",
      "Kohler KT735 Top End & Starter",
      "54\" Deck Lift Linkage",
      "Electric PTO Clutch",
      "Front Caster Yokes",
    ],
    wholeChassisPriceCents: 42500,
    imageUrl: "/images/banners/mowers-hero-riding-tractor.jpg",
  },
  {
    id: "jy-ferris-is700z",
    yardStockNumber: "JY-2029",
    year: 2021,
    brandSlug: "ferris",
    brandName: "Ferris",
    model: 'IS700Z 52" Commercial Zero-Turn',
    equipmentType: "Zero-Turn Mower",
    deckSize: '52" iCD Fabricated',
    engineInfo: "Briggs Vanguard 23HP (Good Runner — Sold Separately)",
    donorReason: "Front right caster fork bent in trailer incident",
    yardRow: "Row A · Commercial ZT",
    dateArrived: "In Yard Now",
    goodParts: [
      "Coil-Over Suspension Shocks",
      "Hydro-Gear ZT-3200 Pair",
      '52" iCD Deck & Spindles',
      "Rear Drive Wheels",
      "Wire Harness & Key Switch",
    ],
    wholeChassisPriceCents: 129500,
    imageUrl: "/images/products/zero-turn-commercial.jpg",
  },
  {
    id: "jy-scag-tt61",
    yardStockNumber: "JY-2022",
    year: 2017,
    brandSlug: "scag",
    brandName: "Scag",
    model: 'Turf Tiger II 61" Commercial',
    equipmentType: "Zero-Turn Mower",
    deckSize: '61" Velocity Plus',
    engineInfo: "Kohler Command 29HP (Parts Motor)",
    donorReason: "High-hour municipal retirement; cast-iron spindles & pumps solid",
    yardRow: "Row A · Commercial ZT",
    dateArrived: "In Yard Now",
    goodParts: [
      "Cast-Iron Scag Spindles",
      "Hydraulic Wheel Motors",
      "Heavy Duty Gearbox & Driveshaft",
      "Aluminum Fuel Tank",
      "Front Flat-Free Casters",
    ],
    wholeChassisPriceCents: 115000,
    imageUrl: "/images/banners/used-fleet-hero-inspection.jpg",
  },
  {
    id: "jy-toro-tm30",
    yardStockNumber: "JY-2019",
    year: 2020,
    brandSlug: "toro",
    brandName: "Toro",
    model: 'TimeMaster 21199 30" Walk-Behind',
    equipmentType: "Walk-Behind Mower",
    deckSize: '30" Dual-Force',
    engineInfo: "Briggs 223cc (Low Compression — Carb & Recoil Good)",
    donorReason: "Ran low on oil; transmission, dual-blade pulleys & Personal Pace intact",
    yardRow: "Row C · Walk-Behinds & Tractors",
    dateArrived: "In Yard Now",
    goodParts: [
      "30\" Dual-Blade Deck & Belt Guard",
      "Traction Transmission",
      "Personal Pace Handle Assembly",
      "Spin-Stop Blade Brake Clutch",
      "Bagger Frame & Rear Chute",
    ],
    wholeChassisPriceCents: 27500,
    imageUrl: "/images/products/walk-behind-mower.jpg",
  },
];

export function getProductBySlug(slug: string): StorefrontProduct | undefined {
  return DEV_PRODUCTS.find((p) => p.slug === slug);
}

export function getCategoryBySlug(
  slug: string
): StorefrontCategory | undefined {
  return DEV_CATEGORIES.find((c) => c.slug === slug);
}

export function getProductsByCategorySlug(slug: string): StorefrontProduct[] {
  return DEV_PRODUCTS.filter(
    (p) => p.subcategorySlug === slug || p.categorySlug === slug
  );
}

export function getBrandBySlug(slug: string): StorefrontBrand | undefined {
  return DEV_BRANDS.find((b) => b.slug === slug);
}

export function getProductsByBrandSlug(slug: string): StorefrontProduct[] {
  return DEV_PRODUCTS.filter((p) => p.brandSlug === slug);
}

export function getEffectivePriceCents(product: StorefrontProduct): number {
  return product.salePriceCents ?? product.priceCents;
}

export type StorefrontDepartmentKey =
  | "new-mowers"
  | "used-mowers"
  | "new-parts"
  | "used-parts";

export interface StorefrontDepartmentConfig {
  key: StorefrontDepartmentKey;
  label: string;
  shortLabel: string;
  basePath: string;
  eyebrow: string;
  heading: string;
  subcopy: string;
  brandGridHeading: string;
  brandGridSubcopy: string;
  includeEngineBrands: boolean;
  bannerImage: string;
}

export const STOREFRONT_DEPARTMENTS: Record<
  StorefrontDepartmentKey,
  StorefrontDepartmentConfig
> = {
  "new-mowers": {
    key: "new-mowers",
    label: "New Mowers",
    shortLabel: "New Mowers",
    basePath: "/new-mowers",
    eyebrow: "Brand-New Lawn Mowers by Manufacturer",
    heading: "Select a Brand to Browse New Mowers.",
    subcopy:
      "Choose your preferred mower brand below to view available brand-new zero-turn mowers, riding tractors, and walk-behind models.",
    brandGridHeading: "Choose a Mower Brand",
    brandGridSubcopy:
      "Click any manufacturer below to view only brand-new lawn mower models for that brand.",
    includeEngineBrands: false,
    bannerImage: "/images/banners/mowers-hero-commercial-zt.jpg",
  },
  "used-mowers": {
    key: "used-mowers",
    label: "Used Mowers",
    shortLabel: "Used Mowers",
    basePath: "/used-mowers",
    eyebrow: "Shop-Certified Used Mowers by Manufacturer",
    heading: "Select a Brand to Browse Used Mowers.",
    subcopy:
      "Pick a manufacturer below to inspect 42-point shop-certified used and reconditioned mower models backed by our 90-day powertrain guarantee.",
    brandGridHeading: "Choose a Brand for Used Mowers",
    brandGridSubcopy:
      "Click any brand below to see pre-owned and reconditioned models currently certified on our lot.",
    includeEngineBrands: false,
    bannerImage: "/images/banners/used-fleet-hero-lot.jpg",
  },
  "new-parts": {
    key: "new-parts",
    label: "New Parts",
    shortLabel: "New Parts",
    basePath: "/new-parts",
    eyebrow: "Genuine New OEM Parts & Engines by Brand",
    heading: "Select a Brand to Shop New Parts.",
    subcopy:
      "Pick your mower or engine manufacturer below to shop factory-new blades, spindles, Kevlar belts, tune-up kits, transaxles, and crate engines.",
    brandGridHeading: "Choose a Mower or Engine Brand",
    brandGridSubcopy:
      "Click any manufacturer below to view only brand-new OEM replacement parts, engines, and accessories for that brand.",
    includeEngineBrands: true,
    bannerImage: "/images/banners/parts-hero-deck-rebuild.jpg",
  },
  "used-parts": {
    key: "used-parts",
    label: "Used Parts",
    shortLabel: "Used Parts",
    basePath: "/used-parts",
    eyebrow: "Bench-Tested Used OEM Parts by Brand",
    heading: "Select a Brand to Shop Used Parts.",
    subcopy:
      "Save 40%–65% vs. new retail. Choose your brand below to browse shop-tested pulled transaxles, running engines, PTO clutches, decks, and spindles.",
    brandGridHeading: "Choose a Brand for Used OEM Parts",
    brandGridSubcopy:
      "Click any brand below to view tested used parts currently pulled and ready to ship—or request a pull from our Junkyard.",
    includeEngineBrands: true,
    bannerImage: "/images/banners/used-parts-hero-bench.jpg",
  },
};

export function getBrandsForDepartment(
  dept: StorefrontDepartmentKey
): StorefrontBrand[] {
  const cfg = STOREFRONT_DEPARTMENTS[dept];
  if (cfg.includeEngineBrands) return DEV_BRANDS;
  return DEV_BRANDS.filter((b) => b.brandKind !== "engine");
}

export function getProductsForDepartment(
  dept: StorefrontDepartmentKey
): StorefrontProduct[] {
  if (dept === "new-mowers") {
    return DEV_PRODUCTS.filter(
      (p) => p.categoryHint === "mower" && p.condition === "new"
    );
  }
  if (dept === "used-mowers") {
    return DEV_PRODUCTS.filter(
      (p) =>
        p.categoryHint === "mower" &&
        (p.condition === "used" || p.condition === "refurbished")
    );
  }
  if (dept === "new-parts") {
    return DEV_PRODUCTS.filter(
      (p) => p.categoryHint !== "mower" && p.condition === "new"
    );
  }
  return DEV_PRODUCTS.filter(
    (p) =>
      p.categoryHint !== "mower" &&
      (p.condition === "used" || p.condition === "refurbished")
  );
}

export function getProductsForDepartmentAndBrand(
  dept: StorefrontDepartmentKey,
  brandSlug: string
): StorefrontProduct[] {
  return getProductsForDepartment(dept).filter(
    (p) => p.brandSlug === brandSlug
  );
}
