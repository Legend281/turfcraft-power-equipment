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
  {
    slug: "used-oem-mower-parts-vs-aftermarket-salvage-guide",
    title: "Used OEM Lawn Mower Parts & Salvage Pulls vs. Cheap Aftermarket: What Saves More?",
    category: "Used Parts & Salvage",
    readTime: "5 min read",
    publishedAt: "2026-04-18",
    excerpt:
      "Why bench-tested used OEM transaxles, fabricated mower decks, PTO clutches, and spindles from a lawn mower salvage yard often outlast low-cost aftermarket replicas by years.",
    imageUrl: "/images/banners/junkyard-hero-yard.jpg",
    authorName: "TurfCraft Service Team",
    relatedCategoryHref: "/used-parts",
    relatedCategoryLabel: "Shop Tested Used OEM Parts",
    sections: [
      {
        heading: "When Used OEM Beats Brand-New Aftermarket",
        body: "For high-load assemblies like Hydro-Gear transaxles, cast-iron spindle housings, electric PTO clutches, heavy-gauge deck shells, and discontinued riding tractor parts, factory OEM metallurgy and tolerances matter far more than shiny paint. A bench-tested OEM salvage pull typically costs 40% to 65% less than dealer retail while keeping exact factory fitment.",
        bullets: [
          "Fabricated deck shells & mounting brackets: OEM steel gauge prevents flexing and belt throwing.",
          "Hydrostatic transaxles & wheel motors: Tested OEM units drop straight in without modifying linkages.",
          "Discontinued models (Simplicity, Murray, Bolens, Yard-Man, Lawn-Boy, Tecumseh, Onan): Salvage pulls are often the only exact-fit option left.",
        ],
      },
      {
        heading: "What Our Shop Tests Before Listing a Used Part",
        body: "Unlike uninspected online auction listings, every TurfCraft salvage pull is inspected on the shop bench before shipping. Spindles are checked for shaft runout and smooth bearing spin, electrical harnesses and PTO clutches are tested for coil resistance, and donor engines undergo compression checks.",
      },
      {
        heading: "Parts You Should Always Buy Brand-New OEM",
        body: "Wear consumables—including air filters, oil filters, fuel lines, spark plugs, Kevlar deck belts, and cutting blades—should always be replaced new. Pair a tested used OEM deck shell or transaxle with brand-new OEM belts and filters for maximum reliability at half the dealer cost.",
      },
    ],
  },
  {
    slug: "kawasaki-vs-kohler-vs-vanguard-vs-honda-mower-engines",
    title: "Kawasaki vs. Kohler vs. Vanguard vs. Honda: Lawn Mower Replacement Engine Guide",
    category: "Engines & Repower",
    readTime: "6 min read",
    publishedAt: "2026-04-26",
    excerpt:
      "Compare the major lawn mower engine brands—Kawasaki FX/FS/FR, Kohler Command PRO & 7000, Vanguard V-Twin, Briggs & Stratton, Honda GCV/GX, and Kubota/Yanmar diesels—before ordering a repower.",
    imageUrl: "/images/banners/guide-oil-service.jpg",
    authorName: "TurfCraft Service Team",
    relatedCategoryHref: "/engines",
    relatedCategoryLabel: "Browse All 14 Engine Brands",
    sections: [
      {
        heading: "Commercial Workhorses: Kawasaki, Kohler Command PRO & Vanguard",
        body: "Commercial zero-turn crews rely heavily on Kawasaki FX and FS V-Twins, Kohler Command PRO and Confidant engines, and Vanguard V-Twin / Big Block / Oil Guard platforms. Each offers pressurized lubrication, heavy-duty canister air filtration, and long service intervals when maintained properly.",
        bullets: [
          "Kawasaki (FX, FS, FR, FJ): Known for smooth V-Twin torque and cast-iron cylinder liners.",
          "Kohler (Command PRO, Confidant, 7000, Courage, XT): Hydraulic valve lifters reduce routine valve-lash adjustments.",
          "Vanguard (V-Twin, Big Block, Oil Guard): Separate commercial line engineered for extended oil intervals and heavy commercial duty.",
        ],
      },
      {
        heading: "Residential, Walk-Behind, Diesel & Legacy Engine Lines",
        body: "For residential tractors and walk-behinds, Briggs & Stratton (Intek, Professional, EXi), Honda (GCV, GXV, GX), MTD / Powermore, Yamaha, Loncin, and Predator cover broad replacement needs. Commercial diesel decks rely on Kubota and Yanmar compact diesels, while older legacy machines often require parts for Subaru / Robin, Tecumseh, or Onan engines.",
      },
      {
        heading: "Always Verify Model & Engine Specifications Before Repowering",
        body: "Never assume an engine family fits every mower made by a given equipment brand. Always match your existing engine's model/spec code, crankshaft orientation (vertical vs. horizontal), shaft diameter and length, mounting bolt pattern, muffler exit direction, and alternator/charging connector before ordering.",
      },
    ],
  },
  {
    slug: "how-to-find-lawn-mower-model-number-and-oem-part-number",
    title: "How to Find Your Lawn Mower Model Number & Exact OEM Part Number (MPN)",
    category: "Parts & Fitment",
    readTime: "4 min read",
    publishedAt: "2026-05-03",
    excerpt:
      "Locate the model and serial tag on John Deere, Cub Cadet, Toro, Husqvarna, Exmark, Scag, Ferris, and Craftsman mowers so you order the exact-fit belt, blade, or spindle on the first try.",
    imageUrl: "/images/banners/parts-finder-bg.jpg",
    authorName: "TurfCraft Service Team",
    relatedCategoryHref: "/new-parts",
    relatedCategoryLabel: "Shop OEM Parts by Brand & Model",
    sections: [
      {
        heading: "Where to Find the Mower Model & Serial Plate",
        body: "Your mower's model number is the key to exact-fit parts—two mowers from the same brand and deck width often use different spindle bolt patterns or belt lengths depending on the exact model code and build year.",
        bullets: [
          "Zero-Turn Mowers (Exmark, Toro, Scag, Ferris, Gravely, Bad Boy): Under the flip-up seat pan, on the frame rail below the seat, or near the rear engine guard.",
          "Riding Lawn Tractors (John Deere, Cub Cadet, Husqvarna, Craftsman, MTD, Bolens): Under the seat, on the left/right frame rail above the front axle, or on the rear hitch plate.",
          "Walk-Behind Mowers (Toro, Honda, Lawn-Boy, Snapper, Ariens): On the rear deck skirt behind the discharge flap or near the rear height-adjuster bracket.",
        ],
      },
      {
        heading: "Engine Model Tag vs. Mower Chassis Model Tag",
        body: "Remember that the mower chassis manufacturer (for example, Toro or Husqvarna) and the engine manufacturer (for example, Kawasaki, Kohler, or Briggs & Stratton) have two separate ID tags. Use the mower model tag for blades, belts, spindles, pulleys, and transaxles—and use the engine shroud/valve-cover tag for carburetors, starters, ignition coils, and air/oil filters.",
      },
      {
        heading: "Using OEM Part Numbers (MPN) & Superseded Cross-References",
        body: "If you already have an OEM part number from your owner's manual or stamped on the old part, enter it directly into our search bar. Manufacturers occasionally supersede older part numbers with updated revisions—when in doubt, send our parts counter your model and serial number for a free fitment confirmation.",
      },
    ],
  },
  {
    slug: "used-commercial-zero-turn-mower-inspection-checklist",
    title: "Used Commercial Zero-Turn Mower Inspection Checklist: 7 Things to Check Before Buying",
    category: "Used Fleet Buying",
    readTime: "5 min read",
    publishedAt: "2026-05-12",
    excerpt:
      "Learn what our mechanics inspect during our 42-point used mower certification—from hydro drive tracking and cylinder compression to deck spindle runout and frame welds.",
    imageUrl: "/images/banners/used-fleet-hero-inspection.jpg",
    authorName: "TurfCraft Service Team",
    relatedCategoryHref: "/used-mowers",
    relatedCategoryLabel: "Shop Certified Used Mowers",
    sections: [
      {
        heading: "1. Cold Start, Cylinder Compression & Charging Voltage",
        body: "Always inspect a used zero-turn cold. Look for immediate cranking without heavy blue smoke, verify even cylinder compression across both V-Twin cylinders, and test charging output at full throttle (typically 13.8V–14.4V) so the electric PTO clutch won't drop out mid-cut.",
      },
      {
        heading: "2. Hydrostatic Drive Tracking & Hot-Load Performance",
        body: "Weak hydro pumps often feel fine for the first 5 minutes when the oil is cool, then lose power or pull heavily to one side once warm. Drive the machine up a grade at operating temperature, verify crisp reverse response, and inspect pump housings and wheel motors for weeping seals.",
        bullets: [
          "Check hydro oil color and odor—dark, burnt-smelling fluid signals neglected service.",
          "Inspect both steering dampers and lap-bar linkages for slop.",
          "Verify parking brake locks both drive wheels securely.",
        ],
      },
      {
        heading: "3. Deck Shell Welds, Spindle Bearings & Hours vs. Maintenance",
        body: "A commercial mower with 900 documented, serviced hours is often a far better buy than a neglected 350-hour unit. Check under the deck for hairline cracks near the front gauge wheel mounts, spin every spindle by hand to listen for dry bearings, and inspect the mower deck belt and idler springs before committing.",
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
  {
    id: "faq-10",
    group: "Parts & Fitment",
    question: "Can I request a custom used part pull from your mower salvage junkyard?",
    answer:
      "Yes. Browse our Mower Junkyard page to view active donor machines or submit a Custom Part Pull Request with your mower brand, model number, and the exact component you need. Our shop pulls, bench-tests, and quotes nationwide shipping.",
  },
  {
    id: "faq-11",
    group: "Parts & Fitment",
    question: "Which lawn mower engine brands do you support?",
    answer:
      "Our dedicated Engines department covers 14 engine brands: Kawasaki, Kohler, Briggs & Stratton, Vanguard, Honda, Kubota, Yanmar, Yamaha, Subaru / Robin, MTD / Powermore, Loncin, Tecumseh, Onan, and Predator. Always verify exact crankshaft and spec-code fitment for your specific mower model.",
  },
];

export function getGuideBySlug(slug: string): StorefrontGuide | undefined {
  return DEV_GUIDES.find((g) => g.slug === slug);
}
