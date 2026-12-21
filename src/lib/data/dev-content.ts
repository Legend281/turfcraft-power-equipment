export interface StorefrontGuide {
  slug: string;
  title: string;
  category: string;
  readTime: string;
  publishedAt: string;
  excerpt: string;
  imageUrl: string;
  authorName: string;
  relatedCategoryHref: string;
  relatedCategoryLabel: string;
  sections: {
    heading: string;
    body: string;
    bullets?: string[];
  }[];
}

export interface StorefrontFaq {
  id: string;
  group: "Parts & Fitment" | "Mowers & Freight" | "Used Fleet & Warranty" | "Orders & Returns";
  question: string;
  answer: string;
}

export const DEV_GUIDES: StorefrontGuide[] = [
  {
    slug: "how-to-measure-replacement-mower-engine-crankshaft",
    title: "How to Measure a Replacement Mower Engine Crankshaft Before Ordering",
    category: "Engine Replacement",
    readTime: "4 min read",
    publishedAt: "2026-03-14",
    excerpt:
      "Confirm shaft orientation, diameter, length from oil seal to tip, and charging plug specs so your new Kohler or Vanguard crate V-Twin bolts straight on.",
    imageUrl: "/images/banners/parts-hero-vtwin-engine.jpg",
    authorName: "TurfCraft Service Team",
    relatedCategoryHref: "/categories/replacement-engines",
    relatedCategoryLabel: "Shop Replacement Crate Engines",
    sections: [
      {
        heading: "1. Verify Shaft Orientation (Vertical vs. Horizontal)",
        body: "Virtually all riding lawn tractors and zero-turn mowers use a Vertical Shaft engine where the crankshaft exits downward through the frame toward the PTO clutch and deck drive pulley. Commercial walk-behinds, log splitters, and chippers typically use a Horizontal Shaft engine.",
      },
      {
        heading: "2. Measure Crankshaft Diameter & Exact Length",
        body: "Use calipers or an open-end wrench to verify shaft diameter—most V-Twin mower engines are 1 inch or 1-1/8 inch. Measure shaft length strictly from the bottom of the crankcase oil seal (mounting flange) to the tip of the crankshaft.",
        bullets: [
          'Most Cub Cadet / MTD Kohler 7000 Series engines use 1" × 3.16" vertical shafts.',
          'Heavy commercial zero-turns frequently use 1" × 3.5" or 1-1/8" × 4.0" shafts.',
          "Verify whether the shaft tip is tapped for a 7/16-20 mounting bolt and has a full 1/4-inch keyway.",
        ],
      },
      {
        heading: "3. Check Charging Output & Muffler Alignment",
        body: "Electric PTO clutches require at least a 15-amp or 20-amp regulated charging system. Also note which side your exhaust exits so your existing muffler and heat shield clear the mower frame.",
      },
    ],
  },
  {
    slug: "complete-54-inch-mower-deck-rebuild-checklist",
    title: "Complete 54-Inch Mower Deck Rebuild Guide: Spindles, Blades & Kevlar Belts",
    category: "Deck Maintenance",
    readTime: "5 min read",
    publishedAt: "2026-03-22",
    excerpt:
      "Stop deck vibration and uneven scalping in one afternoon by replacing worn spindle bearings, forged high-lift blades, and glazed drive belts together.",
    imageUrl: "/images/banners/parts-hero-deck-rebuild.jpg",
    authorName: "TurfCraft Service Team",
    relatedCategoryHref: "/categories/blades-spindles",
    relatedCategoryLabel: "Shop Deck Kits, Blades & Spindles",
    sections: [
      {
        heading: "Signs Your Mower Deck Needs a Full Rebuild",
        body: "Loud roaring noise when engaging the PTO, visible grass ridges between blade paths, or shredded deck belts usually point to seized spindle bearings or bent blade shafts rather than just dull blades.",
        bullets: [
          "Grab each blade tip (spark plug wire disconnected) and rock it vertically—any play indicates worn spindle bearings.",
          "Inspect the deck belt ribs for shiny glazing, cracks, or frayed Kevlar cords.",
          "Verify idler pulleys spin silently with zero side-to-side wobble.",
        ],
      },
      {
        heading: "Why Replacing Spindles, Blades & Belt Together Saves Money",
        body: "Installing a brand-new belt over a wobbling spindle pulley ruins the new belt within hours. Matched OEM deck rebuild kits include all 3 spindles, 3 factory-balanced high-lift blades, a Kevlar aramid belt, and fresh Grade-8 mounting bolts.",
      },
      {
        heading: "Final Deck Leveling & Torque Specs",
        body: "Always set tire pressure evenly first (typically 10–12 PSI rear, 14 PSI front), torque blade spindle nuts to manufacturer spec (usually 70–90 ft-lbs), and pitch the front of the deck 1/8 inch to 1/4 inch lower than the rear for clean discharge.",
      },
    ],
  },
  {
    slug: "hydrostatic-transaxle-oil-and-filter-service-interval",
    title: "Hydro-Gear Transaxle Oil & Filter Service Intervals for Commercial Zero-Turns",
    category: "Drivetrain & Hydro",
    readTime: "4 min read",
    publishedAt: "2026-04-02",
    excerpt:
      "Protect your ZT-2800, ZT-3100, and ZT-3400 hydrostatic drives with the right 20W-50 synthetic oil change schedule and proper air-purge procedure.",
    imageUrl: "/images/banners/parts-hero-hydro-service.jpg",
    authorName: "TurfCraft Service Team",
    relatedCategoryHref: "/categories/drivetrain-transaxles",
    relatedCategoryLabel: "Shop Drivetrain & Hydro-Gear Parts",
    sections: [
      {
        heading: "Never Skip the First 75–100 Hour Break-In Change",
        body: "Serviceable Hydro-Gear transaxles (ZT-2800, ZT-3100, ZT-3400, and ZT-5400) break in during their first season. Changing the fluid and spin-on filters after the first 75–100 hours flushes microscopic break-in particles before they score the pump pistons.",
      },
      {
        heading: "Use Full-Synthetic 20W-50 Motor Oil (Unless Spec'd Otherwise)",
        body: "Most commercial Hydro-Gear transaxles specify 20W-50 full-synthetic engine oil (SL/SM/SN rated) rather than standard hydraulic tractor fluid. Always check your exact model manual and replace both spin-on OEM hydro filters together.",
      },
      {
        heading: "Purge Trapped Air Before Driving Under Load",
        body: "With rear drive wheels safely lifted off the shop floor, disengage the bypass levers, start the engine at half throttle, and slowly cycle the lap bars forward and reverse 5–6 times. Re-engage bypass levers, repeat, and top off the expansion tank to the Cold Full line.",
      },
    ],
  },
  {
    slug: "choosing-the-right-zero-turn-deck-size-for-your-acreage",
    title: "Zero-Turn Deck Size & Acreage Buying Guide: 42\", 54\", or 61\"?",
    category: "Mower Buying Guide",
    readTime: "4 min read",
    publishedAt: "2026-04-10",
    excerpt:
      "Balance cut speed, gate clearance, and terrain contour so you invest in the exact mower deck width and engine class your property or crew needs.",
    imageUrl: "/images/banners/mowers-hero-commercial-zt.jpg",
    authorName: "TurfCraft Service Team",
    relatedCategoryHref: "/categories/zero-turn-riding",
    relatedCategoryLabel: "Shop All Lawn Mowers",
    sections: [
      {
        heading: "Measure Your Narrowest Gate or Trailer First",
        body: "Remember that a 54-inch cutting deck actually measures roughly 66 inches wide with the side-discharge chute down. Measure every backyard gate, shed door, and utility trailer ramp before stepping up to a 60-inch or 61-inch deck.",
      },
      {
        heading: "Match Deck Width to Acreage & Ground Contour",
        body: "Wider decks finish flat open fields dramatically faster, while rolling hills with tight landscaping beds often cut cleaner with a 42-inch to 52-inch deck that follows terrain contours without scalping.",
        bullets: [
          'Under 1 Acre / Tight Gates: 30" Walk-Behind or 42" Zero-Turn.',
          '1 – 3 Acres: 46" Riding Tractor or 52"–54" Zero-Turn.',
          '3 – 10+ Acres / Commercial Crews: 60"–61" Fabricated Deck with ZT-3100+ Hydro Drives.',
        ],
      },
    ],
  },
];

export const DEV_FAQS: StorefrontFaq[] = [
  {
    id: "faq-1",
    group: "Parts & Fitment",
    question: "How do I confirm a replacement belt, blade, or spindle fits my mower?",
    answer:
      "Check the model and serial plate located under your mower seat, on the rear hitch plate, or on the engine shroud. Match your OEM part number (MPN) using our search bar, or send your model and serial number through our Contact Parts Counter page and our technicians will verify the exact OEM fit before you order.",
  },
  {
    id: "faq-2",
    group: "Parts & Fitment",
    question: "Do you sell genuine OEM parts or generic aftermarket parts?",
    answer:
      "We prioritize genuine OEM parts from John Deere, Cub Cadet, Toro, Husqvarna, Exmark, Ferris, Gravely, Scag, Kubota, Kohler, and Briggs & Stratton so torque specs, blade balance, and Kevlar belt lengths match factory engineering.",
  },
  {
    id: "faq-3",
    group: "Parts & Fitment",
    question: "What if my OEM part number has been superseded by the manufacturer?",
    answer:
      "Our search index checks both current OEM part numbers and common superseded cross-reference numbers (for example, searching 918-04822A or 618-04822 pulls up the updated 918-04822B spindle). If you still aren't sure, message our parts desk and we'll look up the factory supersession chain.",
  },
  {
    id: "faq-4",
    group: "Mowers & Freight",
    question: "How are complete lawn mowers and crate engines delivered?",
    answer:
      "Whole mowers and V-Twin crate engines ship crated via insured LTL freight with residential liftgate delivery available, or can be picked up fully assembled and pre-delivery inspected (PDI) at our Greenwich, OH showroom.",
  },
  {
    id: "faq-5",
    group: "Mowers & Freight",
    question: "What does your 42-Point Pre-Delivery Inspection (PDI) include?",
    answer:
      "Before a mower leaves our shop, a technician levels the cutting deck, verifies blade bolt torque, sets tire pressures, checks battery cold-cranking amps, inspects oil and hydrostatic fluid levels, and runs a full operational test.",
  },
  {
    id: "faq-6",
    group: "Used Fleet & Warranty",
    question: "Are Certified Used Fleet mowers covered by a warranty?",
    answer:
      "Yes. Every Certified Used commercial mower undergoes our 42-point inspection (including cylinder compression, hydrostatic pressure load testing, fresh OEM fluids/filters, and spindle runout checks) and includes a 90-day dealership powertrain guarantee.",
  },
  {
    id: "faq-7",
    group: "Used Fleet & Warranty",
    question: "Do you accept commercial zero-turn trade-ins?",
    answer:
      "Yes. Commercial crews and homeowners upgrading to a newer machine can request a trade-in valuation through our Contact page with your brand, model year, deck size, and verified engine hours.",
  },
  {
    id: "faq-8",
    group: "Orders & Returns",
    question: "How fast do in-stock replacement parts ship?",
    answer:
      "In-stock parcel parts ordered before 3:00 PM EST Monday through Friday ship the same business day. Orders over $99 on eligible ground parcel parts qualify for free standard shipping.",
  },
  {
    id: "faq-9",
    group: "Orders & Returns",
    question: "What is your return policy on parts and engines?",
    answer:
      "Unused, uninstalled parts in original OEM packaging may be returned within 30 days of delivery. Installed electrical components, opened carburetors, and fueled crate engines are non-returnable unless covered by a manufacturer defect warranty.",
  },
];

export function getGuideBySlug(slug: string): StorefrontGuide | undefined {
  return DEV_GUIDES.find((g) => g.slug === slug);
}
