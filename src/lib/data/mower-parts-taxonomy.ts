import type { StorefrontProduct } from "./dev-storefront";

export type PartSystemId =
  | "engine-parts"
  | "electrical-ignition"
  | "transmission-drivetrain"
  | "deck-parts"
  | "steering-parts"
  | "wheels-tires"
  | "seat-body"
  | "hydraulic-parts"
  | "controls-operating"
  | "belts-pulleys-clutches"
  | "suspension-parts"
  | "cooling-lubrication"
  | "miscellaneous-hardware";

export interface PartTypeEntry {
  slug: string;
  name: string;
  systemId: PartSystemId;
  /** Optional extra search/matching synonyms beyond the display name */
  aliases?: string[];
}

export interface PartSystemGroup {
  id: PartSystemId;
  code: string;
  name: string;
  shortName: string;
  tagline: string;
  /** Storefront category slugs that naturally belong to this mechanical system */
  categorySlugs: string[];
  /** Extra system-level fallback keywords when a product matches the system broadly */
  systemKeywords: string[];
  parts: PartTypeEntry[];
}

export interface MowerTypePartsShortcut {
  id: "riding-mower" | "zero-turn" | "push-mower";
  name: string;
  shortLabel: string;
  subtitle: string;
  /** Highlighted parts from Section 14 */
  featuredParts: string[];
  /** Keywords matched against product titles/descriptions/specs */
  matchKeywords: string[];
  /** System IDs most commonly associated with this mower type */
  relatedSystemIds: PartSystemId[];
}

function slugifyPart(systemId: string, name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${systemId}__${base}`;
}

function makeParts(
  systemId: PartSystemId,
  items: Array<string | { name: string; aliases: string[] }>
): PartTypeEntry[] {
  return items.map((entry) => {
    const name = typeof entry === "string" ? entry : entry.name;
    const aliases = typeof entry === "string" ? undefined : entry.aliases;
    return {
      slug: slugifyPart(systemId, name),
      name,
      systemId,
      aliases,
    };
  });
}

export const MOWER_PART_SYSTEMS: PartSystemGroup[] = [
  {
    id: "engine-parts",
    code: "01",
    name: "Engine Parts",
    shortName: "Engine",
    tagline: "Top-to-bottom internal, fuel, air, oil, and ignition components",
    categorySlugs: ["replacement-engines", "mower-engine-parts", "filters-tune-up"],
    systemKeywords: [
      "engine",
      "carburetor",
      "carb",
      "muffler",
      "cylinder",
      "piston",
      "crankshaft",
      "camshaft",
      "flywheel",
      "starter",
      "fuel",
      "spark plug",
      "oil filter",
      "air filter",
      "recoil",
      "gasket",
    ],
    parts: makeParts("engine-parts", [
      { name: "Engine assembly", aliases: ["crate engine", "replacement engine", "complete engine", "short block", "long block"] },
      "Engine block",
      "Cylinder head",
      { name: "Cylinder head gasket", aliases: ["head gasket"] },
      "Valve cover",
      "Valve cover gasket",
      "Intake manifold",
      "Exhaust manifold",
      { name: "Muffler", aliases: ["exhaust muffler"] },
      { name: "Muffler guard", aliases: ["heat shield", "muffler shield"] },
      { name: "Air filter", aliases: ["air cleaner", "pre-filter", "tune-up kit"] },
      { name: "Air filter housing", aliases: ["air cleaner base", "air box"] },
      { name: "Air filter cover", aliases: ["air cleaner cover"] },
      { name: "Carburetor", aliases: ["carb", "carb kit"] },
      { name: "Carburetor gasket", aliases: ["carb gasket"] },
      "Fuel pump",
      { name: "Fuel injector", aliases: ["efi injector"] },
      "Fuel injector rail",
      { name: "Fuel filter", aliases: ["inline fuel filter"] },
      { name: "Fuel lines", aliases: ["fuel line", "fuel hose"] },
      { name: "Fuel shut-off valve", aliases: ["fuel valve", "petcock"] },
      "Fuel tank",
      { name: "Fuel tank cap", aliases: ["gas cap", "fuel cap"] },
      "Fuel tank mounting brackets",
      { name: "Spark plug", aliases: ["spark plugs"] },
      { name: "Spark plug wire", aliases: ["ignition wire", "spark plug boot"] },
      { name: "Ignition coil", aliases: ["armature", "magneto", "coil pack"] },
      "Flywheel",
      { name: "Starter motor", aliases: ["electric starter"] },
      { name: "Starter solenoid", aliases: ["solenoid"] },
      { name: "Recoil starter", aliases: ["pull starter", "rewind starter", "pull cord"] },
      "Crankshaft",
      "Camshaft",
      "Piston",
      "Piston rings",
      "Connecting rod",
      { name: "Rocker arms", aliases: ["rocker arm"] },
      { name: "Push rods", aliases: ["push rod", "pushrod"] },
      "Intake valve",
      "Exhaust valve",
      { name: "Valve springs", aliases: ["valve spring"] },
      { name: "Oil filter", aliases: ["oil change kit", "tune-up kit"] },
      "Oil pump",
      { name: "Oil pan", aliases: ["crankcase sump"] },
      { name: "Oil drain valve", aliases: ["oil drain"] },
      { name: "Dipstick", aliases: ["oil dipstick", "oil gauge"] },
      { name: "Breather assembly", aliases: ["crankcase breather"] },
      "Engine mounting bolts",
      "Engine pulley",
      "Engine cooling fan",
      { name: "Engine shroud", aliases: ["blower housing"] },
      "Engine cover",
    ]),
  },
  {
    id: "deck-parts",
    code: "02",
    name: "Lawn Mower Deck Parts",
    shortName: "Mower Deck",
    tagline: "Deck shells, spindles, mower blades, chutes, rollers, and lift hardware",
    categorySlugs: ["blades-spindles"],
    systemKeywords: [
      "deck",
      "spindle",
      "blade",
      "mulch",
      "chute",
      "deflector",
      "anti-scalp",
      "baffle",
      "deck roller",
      "deck belt",
    ],
    parts: makeParts("deck-parts", [
      { name: "Complete mower deck", aliases: ["deck assembly", "complete deck"] },
      { name: "Deck shell", aliases: ["deck pan", "deck housing"] },
      "Deck top cover",
      { name: "Deck discharge chute", aliases: ["side discharge chute", "discharge chute"] },
      { name: "Discharge deflector", aliases: ["chute deflector"] },
      { name: "Deck belt", aliases: ["mower deck belt"] },
      { name: "Deck spindle assembly", aliases: ["spindle assembly", "quill assembly", "mandrel assembly"] },
      { name: "Spindle housing", aliases: ["mandrel housing"] },
      { name: "Spindle shaft", aliases: ["mandrel shaft"] },
      { name: "Spindle bearings", aliases: ["spindle bearing"] },
      { name: "Spindle pulley", aliases: ["mandrel pulley"] },
      "Blade assembly",
      { name: "Mower blades", aliases: ["mower blade", "cutting blade", "lawn mower blade"] },
      { name: "Mulching blades", aliases: ["mulch blade", "gator blade"] },
      { name: "High-lift blades", aliases: ["high lift blade", "hi-lift blade"] },
      { name: "Low-lift blades", aliases: ["low lift blade", "sand blade"] },
      { name: "Blade bolts", aliases: ["blade bolt"] },
      { name: "Blade washers", aliases: ["blade washer", "belleville washer"] },
      { name: "Blade adapters", aliases: ["blade adapter", "blade hub"] },
      { name: "Deck idler pulley", aliases: ["flat idler pulley"] },
      "Deck tensioner",
      "Deck idler arm",
      { name: "Deck springs", aliases: ["deck spring", "extension spring"] },
      { name: "Deck hangers", aliases: ["deck hanger"] },
      { name: "Deck lift brackets", aliases: ["deck lift bracket"] },
      { name: "Deck lift arms", aliases: ["deck lift arm"] },
      { name: "Deck wheels", aliases: ["deck wheel", "gauge wheel"] },
      { name: "Anti-scalp wheels", aliases: ["anti-scalp wheel", "scalp wheel", "anti scalp"] },
      { name: "Deck rollers", aliases: ["deck roller", "striping roller"] },
      "Deck roller brackets",
      "Deck height adjustment lever",
      "Deck leveling brackets",
      { name: "Deck mounting pins", aliases: ["clevis pin", "deck pin"] },
      "Deck wash port",
      { name: "Deck baffles", aliases: ["deck baffle", "mulch baffle"] },
      "Deck reinforcement plates",
      { name: "Deck belt guards", aliases: ["belt shield", "belt guard"] },
      { name: "Deck pulley covers", aliases: ["pulley cover", "deck cover"] },
    ]),
  },
  {
    id: "transmission-drivetrain",
    code: "03",
    name: "Transmission & Drivetrain",
    shortName: "Drivetrain",
    tagline: "Hydrostatic transaxles, axles, hubs, gearboxes, and brake assemblies",
    categorySlugs: ["drivetrain-transaxles"],
    systemKeywords: [
      "transmission",
      "transaxle",
      "hydrostatic",
      "hydro-gear",
      "tuff torq",
      "axle",
      "differential",
      "gearbox",
      "drive shaft",
      "u-joint",
      "brake",
      "wheel hub",
    ],
    parts: makeParts("transmission-drivetrain", [
      { name: "Transmission assembly", aliases: ["transaxle", "tuff torq", "peerless"] },
      { name: "Hydrostatic transmission", aliases: ["hydro transaxle", "hydro-gear", "zt-2800", "zt-3100", "zt-3400", "zt-4400", "zt-5400"] },
      { name: "Hydrostatic pump", aliases: ["hydro pump"] },
      { name: "Hydraulic motor", aliases: ["wheel motor", "drive motor"] },
      { name: "Transmission filter", aliases: ["hydro filter", "transaxle filter"] },
      { name: "Transmission oil reservoir", aliases: ["expansion tank", "hydro tank"] },
      { name: "Transmission cooling fan", aliases: ["hydro fan"] },
      "Transmission cooling pulley",
      { name: "Transmission belt", aliases: ["traction belt", "drive belt"] },
      "Drive pulley",
      "Idler pulley",
      "Axle assembly",
      "Rear axle",
      "Front axle",
      { name: "Axle shafts", aliases: ["axle shaft"] },
      "Differential",
      { name: "Gearbox", aliases: ["bevel gearbox", "right angle gearbox"] },
      { name: "Drive shaft", aliases: ["driveshaft"] },
      { name: "U-joints", aliases: ["u-joint", "universal joint"] },
      { name: "Wheel hubs", aliases: ["wheel hub", "rear hub"] },
      { name: "Hub bearings", aliases: ["hub bearing"] },
      { name: "Axle bearings", aliases: ["axle bearing"] },
      "Transmission mounting brackets",
      "Brake assembly",
      { name: "Brake discs", aliases: ["brake disc", "brake rotor"] },
      { name: "Brake pads", aliases: ["brake pad", "brake puck"] },
      { name: "Parking brake assembly", aliases: ["parking brake"] },
      { name: "Brake cables", aliases: ["brake cable"] },
      "Transmission control linkage",
    ]),
  },
  {
    id: "belts-pulleys-clutches",
    code: "04",
    name: "Belts, Pulleys & Clutches",
    shortName: "Belts & Clutches",
    tagline: "Kevlar V-belts, idler & spindle pulleys, electric and mechanical PTO clutches",
    categorySlugs: ["belts-pulleys"],
    systemKeywords: [
      "belt",
      "v-belt",
      "kevlar",
      "pulley",
      "idler",
      "pto clutch",
      "ogura",
      "warner",
      "tensioner",
    ],
    parts: makeParts("belts-pulleys-clutches", [
      { name: "Drive belt", aliases: ["traction drive belt", "ground drive belt"] },
      "Transmission belt",
      { name: "Deck belt", aliases: ["mower belt", "blade belt"] },
      "PTO belt",
      { name: "Hydrostatic belt", aliases: ["hydro belt", "pump belt"] },
      "Engine belt",
      { name: "V-belt", aliases: ["kevlar belt", "aramid belt"] },
      "Timing belt",
      "Flat belt",
      { name: "Idler pulley", aliases: ["flat idler", "v-idler"] },
      "Engine pulley",
      "Deck pulley",
      "Transmission pulley",
      "PTO pulley",
      { name: "Electric PTO clutch", aliases: ["pto clutch", "ogura clutch", "warner clutch", "electromagnetic clutch"] },
      "Mechanical PTO clutch",
      { name: "Belt tensioner", aliases: ["idler tensioner"] },
      { name: "Belt guides", aliases: ["belt guide"] },
      { name: "Belt keepers", aliases: ["belt keeper"] },
      { name: "Clutch brackets", aliases: ["clutch stop", "anti-rotation bracket"] },
    ]),
  },
  {
    id: "electrical-ignition",
    code: "05",
    name: "Electrical & Ignition",
    shortName: "Electrical",
    tagline: "Batteries, charging systems, wiring harnesses, switches, relays, and lighting",
    categorySlugs: ["batteries"],
    systemKeywords: [
      "battery",
      "wiring",
      "harness",
      "switch",
      "solenoid",
      "relay",
      "regulator",
      "alternator",
      "stator",
      "fuse",
      "headlight",
      "hour meter",
    ],
    parts: makeParts("electrical-ignition", [
      { name: "Battery", aliases: ["12v battery", "u1 battery", "lithium battery", "agm battery"] },
      { name: "Battery cables", aliases: ["battery cable", "positive cable", "negative cable"] },
      { name: "Battery terminals", aliases: ["battery terminal"] },
      { name: "Battery tray", aliases: ["battery box", "battery hold down"] },
      { name: "Voltage regulator", aliases: ["rectifier", "regulator rectifier"] },
      { name: "Alternator", aliases: ["stator", "charging coil"] },
      { name: "Wiring harness", aliases: ["wire harness", "main harness"] },
      { name: "Ignition switch", aliases: ["starter switch"] },
      "Key switch",
      { name: "Starter relay", aliases: ["relay"] },
      "Fuse box",
      { name: "Fuses", aliases: ["fuse", "blade fuse"] },
      { name: "Safety switches", aliases: ["interlock switch", "plunger switch"] },
      { name: "Seat safety switch", aliases: ["seat switch"] },
      "Brake safety switch",
      "PTO safety switch",
      "Reverse safety switch",
      { name: "Headlights", aliases: ["led headlight", "light kit"] },
      { name: "Headlight bulbs", aliases: ["headlight bulb"] },
      "Headlight wiring",
      { name: "Hour meter", aliases: ["tachometer", "service meter"] },
      "Charging system",
      { name: "Ground cables", aliases: ["ground strap", "ground wire"] },
      { name: "Electrical connectors", aliases: ["pigtail connector", "plug connector"] },
      "Dashboard wiring",
    ]),
  },
  {
    id: "hydraulic-parts",
    code: "06",
    name: "Hydraulic Parts (Zero-Turn)",
    shortName: "Hydraulics",
    tagline: "Commercial zero-turn hydro pumps, wheel motors, hoses, coolers, and valves",
    categorySlugs: ["drivetrain-transaxles"],
    systemKeywords: [
      "hydraulic",
      "hydrostatic",
      "wheel motor",
      "parker",
      "hydro-gear",
      "oil cooler",
      "hydro hose",
    ],
    parts: makeParts("hydraulic-parts", [
      { name: "Hydraulic pump", aliases: ["tandem pump"] },
      { name: "Hydrostatic pump", aliases: ["hydro pump"] },
      { name: "Hydraulic wheel motor", aliases: ["wheel motor", "parker wheel motor", "white wheel motor"] },
      { name: "Hydraulic hoses", aliases: ["hydraulic hose", "hydro hose"] },
      { name: "Hydraulic lines", aliases: ["hydraulic line"] },
      { name: "Hydraulic fittings", aliases: ["hydraulic fitting", "jic fitting"] },
      { name: "Hydraulic reservoir", aliases: ["hydraulic tank"] },
      { name: "Hydraulic filter", aliases: ["hydro oil filter", "spin-on hydraulic filter"] },
      "Hydraulic oil cooler",
      "Hydraulic cooling fan",
      "Hydraulic fan pulley",
      { name: "Hydraulic pressure valve", aliases: ["relief valve"] },
      "Hydraulic control valve",
      "Hydraulic oil tank cap",
      "Hydraulic mounting brackets",
      "Hydraulic drive couplings",
    ]),
  },
  {
    id: "wheels-tires",
    code: "07",
    name: "Wheels & Tires",
    shortName: "Wheels & Tires",
    tagline: "Turf & flat-free tires, front casters, wheel rims, bearings, and lug hardware",
    categorySlugs: ["tires-wheels"],
    systemKeywords: [
      "tire",
      "wheel",
      "caster",
      "rim",
      "flat-free",
      "tweel",
      "turf tire",
      "lug nut",
      "inner tube",
    ],
    parts: makeParts("wheels-tires", [
      { name: "Front wheels", aliases: ["front wheel", "caster wheel", "caster assembly"] },
      { name: "Rear wheels", aliases: ["rear wheel", "drive wheel"] },
      { name: "Front tires", aliases: ["front tire", "caster tire"] },
      { name: "Rear tires", aliases: ["rear tire", "drive tire"] },
      { name: "Turf tires", aliases: ["turf tire", "turf master", "turf saver"] },
      { name: "Pneumatic tires", aliases: ["pneumatic tire"] },
      { name: "Flat-free tires", aliases: ["flat free", "no-flat", "solid tire", "tweel"] },
      { name: "Tire tubes", aliases: ["inner tube", "tire tube"] },
      { name: "Wheel rims", aliases: ["wheel rim"] },
      { name: "Wheel hubs", aliases: ["wheel hub"] },
      { name: "Wheel bearings", aliases: ["wheel bearing", "caster bearing"] },
      { name: "Wheel bushings", aliases: ["wheel bushing"] },
      { name: "Wheel spacers", aliases: ["wheel spacer", "spanner bushing"] },
      { name: "Wheel bolts", aliases: ["axle bolt", "caster bolt"] },
      { name: "Lug nuts", aliases: ["lug nut"] },
      { name: "Valve stems", aliases: ["valve stem"] },
      { name: "Hub caps", aliases: ["hub cap", "dust cap"] },
      "Tire mounting hardware",
    ]),
  },
  {
    id: "steering-parts",
    code: "08",
    name: "Steering Parts",
    shortName: "Steering",
    tagline: "Steering shafts, gearboxes, drag links, tie rods, spindles, and dampers",
    categorySlugs: ["drivetrain-transaxles"],
    systemKeywords: [
      "steering",
      "tie rod",
      "drag link",
      "sector gear",
      "pinion gear",
      "damper",
      "knuckle",
    ],
    parts: makeParts("steering-parts", [
      "Steering wheel",
      "Steering shaft",
      "Steering column",
      "Steering gear",
      "Steering gearbox",
      { name: "Steering sector gear", aliases: ["sector gear", "sector plate"] },
      { name: "Steering pinion gear", aliases: ["pinion gear"] },
      { name: "Steering drag link", aliases: ["drag link"] },
      { name: "Tie rods", aliases: ["tie rod"] },
      { name: "Tie rod ends", aliases: ["tie rod end", "ball joint"] },
      { name: "Steering arms", aliases: ["steering arm"] },
      { name: "Steering knuckles", aliases: ["steering knuckle"] },
      { name: "Steering spindles", aliases: ["front axle spindle", "steering spindle"] },
      { name: "Steering bushings", aliases: ["steering bushing"] },
      { name: "Steering bearings", aliases: ["steering bearing"] },
      "Steering linkage",
      { name: "Steering dampers", aliases: ["steering damper", "motion damper", "lap bar damper"] },
      "Steering wheel cap",
    ]),
  },
  {
    id: "controls-operating",
    code: "09",
    name: "Controls & Operating Parts",
    shortName: "Controls",
    tagline: "Throttle & choke controls, PTO switches, pedals, lap bars, and control cables",
    categorySlugs: ["mower-engine-parts", "accessories"],
    systemKeywords: [
      "throttle",
      "choke",
      "pto switch",
      "pedal",
      "lever",
      "control cable",
      "ignition key",
      "motion control",
      "lap bar",
    ],
    parts: makeParts("controls-operating", [
      { name: "Throttle lever", aliases: ["throttle cable", "throttle control"] },
      { name: "Choke control", aliases: ["choke cable", "choke lever"] },
      "PTO switch",
      "PTO clutch",
      "PTO cable",
      "Brake pedal",
      "Accelerator pedal",
      "Forward pedal",
      "Reverse pedal",
      "Parking brake lever",
      "Cruise control lever",
      { name: "Deck lift lever", aliases: ["deck lift pedal"] },
      { name: "Deck height selector", aliases: ["height of cut pin", "hoc dial"] },
      { name: "Ignition key", aliases: ["mower key", "indek key"] },
      "Control panel",
      { name: "Motion control levers", aliases: ["motion control arms", "lap bars", "steering levers"] },
      "Steering levers",
      { name: "Control lever grips", aliases: ["handlebar grip", "foam grip"] },
      { name: "Control linkage rods", aliases: ["linkage rod"] },
      { name: "Control cables", aliases: ["zone cable", "drive cable", "bail cable"] },
    ]),
  },
  {
    id: "seat-body",
    code: "10",
    name: "Seat & Body Parts",
    shortName: "Seat & Body",
    tagline: "Suspension seats, hoods, grilles, fenders, floor pans, frames, and bumpers",
    categorySlugs: ["accessories", "attachments"],
    systemKeywords: [
      "seat",
      "hood",
      "grille",
      "fender",
      "bumper",
      "floor pan",
      "footrest",
      "frame",
      "dashboard",
      "armrest",
      "rops",
    ],
    parts: makeParts("seat-body", [
      { name: "Mower seat", aliases: ["high-back seat", "operator seat", "tractor seat"] },
      { name: "Seat suspension", aliases: ["suspension seat", "seat isolator"] },
      { name: "Seat springs", aliases: ["seat spring"] },
      { name: "Seat adjustment rails", aliases: ["seat slide", "seat track"] },
      "Seat mounting brackets",
      "Seat hinges",
      "Seat switch",
      "Seat belt",
      { name: "Seat armrests", aliases: ["armrest kit", "armrests"] },
      { name: "Hood", aliases: ["upper hood", "engine hood"] },
      "Hood hinges",
      "Hood latch",
      "Hood grille",
      "Front grille",
      { name: "Side panels", aliases: ["side panel"] },
      { name: "Fender assembly", aliases: ["fender deck"] },
      { name: "Rear fenders", aliases: ["rear fender"] },
      { name: "Footrest", aliases: ["footrests", "foot plate"] },
      { name: "Floor pan", aliases: ["operator platform"] },
      { name: "Frame assembly", aliases: ["chassis", "tractor frame", "rops bar"] },
      { name: "Front bumper", aliases: ["brush guard", "bumper guard"] },
      { name: "Rear bumper", aliases: ["rear engine guard"] },
      "Side bumper",
      "Battery cover",
      "Dashboard",
      "Instrument panel",
      "Cup holder",
      "Storage compartment",
      "Frame brackets",
      "Body mounting hardware",
    ]),
  },
  {
    id: "suspension-parts",
    code: "11",
    name: "Suspension Parts",
    shortName: "Suspension",
    tagline: "Commercial zero-turn coil-over shocks, springs, control arms, and pivot bushings",
    categorySlugs: ["drivetrain-transaxles", "accessories"],
    systemKeywords: [
      "suspension",
      "shock absorber",
      "coil spring",
      "coil-over",
      "control arm",
      "pivot bracket",
    ],
    parts: makeParts("suspension-parts", [
      "Front suspension assembly",
      "Rear suspension assembly",
      { name: "Shock absorbers", aliases: ["shock absorber", "coil-over shock", "damper shock"] },
      { name: "Coil springs", aliases: ["coil spring"] },
      { name: "Suspension arms", aliases: ["suspension arm", "trailing arm"] },
      { name: "Control arms", aliases: ["control arm", "a-arm"] },
      "Pivot brackets",
      { name: "Suspension bushings", aliases: ["suspension bushing"] },
      { name: "Suspension bearings", aliases: ["suspension bearing"] },
      "Suspension mounting plates",
      "Suspension adjustment hardware",
    ]),
  },
  {
    id: "cooling-lubrication",
    code: "12",
    name: "Cooling & Lubrication",
    shortName: "Cooling & Lube",
    tagline: "Liquid-cooled radiators, water pumps, thermostats, oil coolers, and fan shrouds",
    categorySlugs: ["mower-engine-parts", "filters-tune-up"],
    systemKeywords: [
      "radiator",
      "coolant",
      "water pump",
      "thermostat",
      "oil cooler",
      "cooling fan",
      "shroud",
    ],
    parts: makeParts("cooling-lubrication", [
      "Radiator",
      "Radiator cap",
      "Cooling fan",
      { name: "Cooling hoses", aliases: ["radiator hose", "coolant hose"] },
      { name: "Coolant reservoir", aliases: ["overflow tank"] },
      "Water pump",
      "Thermostat",
      "Engine oil cooler",
      "Oil cooler hoses",
      "Oil filter housing",
      "Cooling fins",
      { name: "Cooling fan shroud", aliases: ["fan shroud"] },
    ]),
  },
  {
    id: "miscellaneous-hardware",
    code: "13",
    name: "Hardware, Seals & Fasteners",
    shortName: "Hardware & Seals",
    tagline: "OEM bolts, bearings, bushings, springs, snap rings, gaskets, seals, and O-rings",
    categorySlugs: ["mower-engine-parts", "accessories"],
    systemKeywords: [
      "nut",
      "bolt",
      "washer",
      "cotter pin",
      "clip",
      "snap ring",
      "bushing",
      "bearing",
      "spring",
      "bracket",
      "grommet",
      "clamp",
      "grease fitting",
      "spacer",
      "woodruff key",
      "seal",
      "o-ring",
      "gasket",
    ],
    parts: makeParts("miscellaneous-hardware", [
      { name: "Nuts", aliases: ["lock nut", "flange nut", "hex nut"] },
      { name: "Bolts", aliases: ["hex bolt", "carriage bolt", "flange bolt"] },
      { name: "Washers", aliases: ["flat washer", "washer"] },
      { name: "Lock washers", aliases: ["lock washer"] },
      { name: "Cotter pins", aliases: ["cotter pin", "hairpin cotter"] },
      { name: "Retaining clips", aliases: ["e-clip", "retaining clip", "c-clip"] },
      { name: "Snap rings", aliases: ["snap ring", "circlip"] },
      { name: "Bushings", aliases: ["bushing", "flange bushing", "bronze bushing"] },
      { name: "Bearings", aliases: ["ball bearing", "tapered roller bearing", "bearing kit"] },
      { name: "Springs", aliases: ["extension spring", "torsion spring", "compression spring"] },
      { name: "Brackets", aliases: ["mounting bracket"] },
      { name: "Mounting plates", aliases: ["mounting plate"] },
      { name: "Rubber grommets", aliases: ["fuel tank grommet", "grommet"] },
      { name: "Cable clamps", aliases: ["cable clamp"] },
      { name: "Hose clamps", aliases: ["hose clamp", "fuel clamp"] },
      { name: "Grease fittings", aliases: ["zerk fitting", "grease zerk"] },
      { name: "Spacers", aliases: ["spacer", "sleeve spacer"] },
      { name: "Keys", aliases: ["woodruff key", "axle key", "pulley key"] },
      { name: "Pins", aliases: ["clevis pin", "hitch pin", "roll pin", "dowel pin"] },
      { name: "Seals", aliases: ["oil seal", "lip seal", "shaft seal"] },
      { name: "O-rings", aliases: ["o-ring", "oring"] },
      { name: "Gaskets", aliases: ["gasket kit", "gasket set", "gasket"] },
    ]),
  },
];

export const MOWER_TYPE_PARTS_SHORTCUTS: MowerTypePartsShortcut[] = [
  {
    id: "zero-turn",
    name: "Zero-Turn Mower Parts",
    shortLabel: "Zero-Turn",
    subtitle: "Commercial & residential ZTR hydro drives, lap bars, heavy decks, and PTOs",
    featuredParts: [
      "Motion control arms",
      "Hydro pumps",
      "Wheel motors",
      "ROPS bar",
      "Operator platform",
      "Suspension seat",
    ],
    matchKeywords: [
      "zero-turn",
      "zero turn",
      "ztr",
      "hydro-gear",
      "hydrostatic",
      "wheel motor",
      "lap bar",
      "motion control",
      "rops",
      "pto clutch",
      "anti-scalp",
      "suspension",
    ],
    relatedSystemIds: [
      "hydraulic-parts",
      "deck-parts",
      "belts-pulleys-clutches",
      "suspension-parts",
      "controls-operating",
    ],
  },
  {
    id: "riding-mower",
    name: "Riding Lawn Mower Parts",
    shortLabel: "Riding Tractor",
    subtitle: "Lawn & garden tractor steering, axles, pedals, hoods, and belt drives",
    featuredParts: [
      "Steering wheel assembly",
      "Brake pedal assembly",
      "Footrests",
      "Front axle",
      "Rear axle",
      "Tractor frame",
    ],
    matchKeywords: [
      "riding",
      "tractor",
      "steering wheel",
      "sector gear",
      "drag link",
      "tie rod",
      "front axle",
      "rear axle",
      "tuff torq",
      "hood",
      "footrest",
      "brake pedal",
    ],
    relatedSystemIds: [
      "steering-parts",
      "transmission-drivetrain",
      "deck-parts",
      "seat-body",
      "electrical-ignition",
    ],
  },
  {
    id: "push-mower",
    name: "Push & Walk-Behind Parts",
    shortLabel: "Push / Walk-Behind",
    subtitle: "Recoil starters, pull cords, grass bags, cables, and single-cylinder engines",
    featuredParts: [
      "Pull cord",
      "Recoil starter",
      "Grass collection bag",
      "Carburetor",
      "Mower blades",
      "Control cables",
    ],
    matchKeywords: [
      "walk-behind",
      "walk behind",
      "push mower",
      "pull cord",
      "recoil",
      "grass bag",
      "catcher",
      "bagger",
      "zone cable",
      "bail cable",
      "blade adapter",
      "gcv",
      "gxv",
    ],
    relatedSystemIds: [
      "engine-parts",
      "deck-parts",
      "controls-operating",
      "wheels-tires",
    ],
  },
];

export const ALL_PART_TYPES: PartTypeEntry[] = MOWER_PART_SYSTEMS.flatMap(
  (s) => s.parts
);

export const TOTAL_PART_TYPE_COUNT = ALL_PART_TYPES.length;

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/**
 * Singularizes simple English plurals so "Mower blades" matches "Mower Blade"
 * and "Spindle bearings" matches "Spindle Bearing".
 */
function singularizePhrase(phrase: string): string {
  const words = phrase.split(" ");
  const last = words[words.length - 1];
  if (!last || last.length <= 3) return phrase;
  if (last.endsWith("ies")) {
    words[words.length - 1] = `${last.slice(0, -3)}y`;
  } else if (last.endsWith("ches") || last.endsWith("shes") || last.endsWith("xes")) {
    words[words.length - 1] = last.slice(0, -2);
  } else if (last.endsWith("s") && !last.endsWith("ss")) {
    words[words.length - 1] = last.slice(0, -1);
  }
  return words.join(" ");
}

const WHOLE_EQUIPMENT_PATTERNS = [
  /\bgenerator\b/,
  /\binverter\b/,
  /\bsnow\s*blower\b/,
  /\bsnow\s*thrower\b/,
  /\bpressure\s*washer\b/,
  /\bchainsaw\b/,
  /\bleaf\s*blower\b/,
  /\bstring\s*trimmer\b/,
  /\bhedge\s*trimmer\b/,
  /\bzero[\s-]*turn\s+mower\b/,
  /\bwalk[\s-]*behind\s+mower\b/,
  /\bstand[\s-]*on\s+mower\b/,
  /\bfront[\s-]*mount\s+mower\b/,
  /\briding\s+(?:lawn\s+)?mower\b/,
  /\blawn\s+tractor\b/,
];

/**
 * True when a product is a complete standalone machine/attachment (e.g., Inverter Generator,
 * Snow Blower, Complete Mower) rather than an individual mower component part.
 */
export function isWholeNonPartEquipment(product: StorefrontProduct): boolean {
  if (product.categoryHint === "mower") return true;
  const title = normalizeText(product.name);
  // Allow genuine replacement parts explicitly for a generator/snow blower only if title names a part
  const isWholeMachine = WHOLE_EQUIPMENT_PATTERNS.some((rx) => rx.test(title));
  if (!isWholeMachine) return false;
  // If title clearly ends with/contains part-only nouns like "belt", "blade", "cover", "kit" for that unit, keep it
  const isPartForMachine =
    /\b(belt|blade|filter|carburetor|spark plug|spindle|pulley|gasket|seal|cable|switch|solenoid|starter|coil|chute|baffle|kit)\b/.test(
      title
    );
  return !isPartForMachine;
}

/**
 * True when a product is a complete crate/replacement engine assembly (not a small engine sub-part).
 */
function isCompleteReplacementEngine(product: StorefrontProduct): boolean {
  if (product.categorySlug === "replacement-engines") return true;
  const title = normalizeText(product.name);
  const mentionsEngine =
    /\b(vertical|horizontal|crate|replacement|command pro|v twin|v-twin|efi|diesel|gas)\b.*\bengine\b/.test(
      title
    ) || /\bengine\b.*\b(hp|cc|vertical|horizontal|shaft)\b/.test(title);
  if (!mentionsEngine) return false;
  // Make sure it's not an engine sub-part (like "engine oil filter" or "engine pulley")
  const isSubPart =
    /\b(filter|gasket|seal|pulley|bolt|cover|shroud|fan|mount|bracket|belt|carburetor|muffler|starter|coil|piston|ring|valve|head|block|pan|dipstick|breather|cooler|hose|kit)\b/.test(
      title
    );
  return !isSubPart;
}

/**
 * Strict title-only normalized haystack.
 * We intentionally NEVER search `specifications` or `shortDescription` because a complete
 * generator or engine spec sheet ("Fuel Tank Capacity: 1.2 gallons", "Electric Start: No")
 * would falsely match individual parts like "Fuel tank" or "Starter motor".
 */
function buildProductTitleHaystack(product: StorefrontProduct): string {
  return normalizeText(product.name);
}

/**
 * Whole-word / whole-phrase boundary match so "pin" never matches "spindle" and
 * "belt" never matches "seatbelt" unintentionally.
 */
function hasWholePhrase(haystack: string, needle: string): boolean {
  const clean = normalizeText(needle);
  if (!clean) return false;
  return ` ${haystack} `.includes(` ${clean} `);
}

/**
 * Prevents compound-modifier false positives when matching a parent part noun.
 * Example: a title "Fuel Tank Cap" should match "Fuel tank cap", NOT "Fuel tank".
 * A title "Deck Belt Guard" should match "Deck belt guards", NOT "Deck belt".
 */
const SUB_COMPONENT_QUALIFIERS: Record<string, string[]> = {
  "fuel tank": ["cap", "bracket", "brackets", "grommet", "strap", "sensor", "line", "valve"],
  "air filter": ["housing", "cover", "base", "box", "pre filter"],
  "oil filter": ["housing", "adapter", "wrench"],
  "cylinder head": ["gasket", "bolt", "bolts"],
  "valve cover": ["gasket", "bolt", "bolts"],
  carburetor: ["gasket", "kit", "rebuild", "float", "needle", "solenoid"],
  muffler: ["guard", "shield", "gasket", "bracket", "deflector"],
  "spark plug": ["wire", "boot", "wrench"],
  "deck belt": ["guard", "guards", "cover", "keeper", "guide", "tensioner"],
  "mower blades": ["bolt", "bolts", "washer", "washers", "adapter", "adapters", "spindle"],
  battery: ["cable", "cables", "terminal", "terminals", "tray", "cover", "box", "charger", "strap"],
  headlights: ["bulb", "bulbs", "wiring", "switch", "lens"],
  "steering wheel": ["cap", "cover", "nut", "adapter"],
  "mower seat": ["switch", "spring", "springs", "rail", "rails", "bracket", "brackets", "hinge", "belt", "armrest", "armrests", "cover"],
  hood: ["hinge", "hinges", "latch", "grille", "decal", "bumper"],
  radiator: ["cap", "hose", "hoses", "fan", "shroud"],
  "deck rollers": ["bracket", "brackets", "pin", "shaft"],
};

function isBlockedBySubQualifier(haystack: string, partNameNorm: string): boolean {
  const qualifiers = SUB_COMPONENT_QUALIFIERS[partNameNorm];
  if (!qualifiers) return false;
  return qualifiers.some((q) => hasWholePhrase(haystack, `${partNameNorm} ${q}`));
}

export function productMatchesPartType(
  product: StorefrontProduct,
  part: PartTypeEntry,
  precomputedHaystack?: string
): boolean {
  // 0. Explicit saved DB taxonomy is ALWAYS the #1 source of truth (zero guessing!)
  if (product.partSystem === "none" || product.partType === "none") {
    return false;
  }
  if (product.partType) {
    return product.partType === part.slug;
  }
  if (product.partSystem && product.partSystem !== part.systemId) {
    return false;
  }

  // 1. Never match whole non-part equipment (generators, snow blowers, complete mowers)
  if (isWholeNonPartEquipment(product)) {
    return false;
  }

  // 2. Complete replacement crate engines ONLY belong under "Engine assembly"
  if (isCompleteReplacementEngine(product)) {
    return part.slug === "engine-parts__engine-assembly";
  }

  const haystack = precomputedHaystack ?? buildProductTitleHaystack(product);
  if (!haystack) return false;

  const partNameNorm = normalizeText(part.name);
  if (isBlockedBySubQualifier(haystack, partNameNorm)) {
    return false;
  }

  const candidates = [part.name, ...(part.aliases ?? [])];

  for (const raw of candidates) {
    const norm = normalizeText(raw);
    if (!norm) continue;
    if (hasWholePhrase(haystack, norm)) return true;
    const singular = singularizePhrase(norm);
    if (singular !== norm && hasWholePhrase(haystack, singular)) return true;
  }

  return false;
}

export function productMatchesPartSystem(
  product: StorefrontProduct,
  system: PartSystemGroup,
  precomputedHaystack?: string
): boolean {
  // 0. Explicit saved DB taxonomy is ALWAYS the #1 source of truth
  if (product.partSystem === "none" || product.partType === "none") {
    return false;
  }
  if (product.partSystem) {
    return product.partSystem === system.id;
  }

  // 1. Never match whole non-part equipment (generators, snow blowers, complete mowers)
  if (isWholeNonPartEquipment(product)) {
    return false;
  }

  // 2. Complete replacement crate engines ONLY belong in Engine Parts
  if (isCompleteReplacementEngine(product)) {
    return system.id === "engine-parts";
  }

  const haystack = precomputedHaystack ?? buildProductTitleHaystack(product);
  if (!haystack) return false;

  // 3. Direct match against any specific part in this system
  for (const part of system.parts) {
    if (productMatchesPartType(product, part, haystack)) return true;
  }

  // 4. Strict title-only fallback against broad system keywords
  for (const kw of system.systemKeywords) {
    if (hasWholePhrase(haystack, kw)) return true;
  }

  return false;
}

export function productMatchesMowerType(
  product: StorefrontProduct,
  shortcut: MowerTypePartsShortcut,
  precomputedHaystack?: string
): boolean {
  if (isWholeNonPartEquipment(product)) {
    return false;
  }
  const haystack = precomputedHaystack ?? buildProductTitleHaystack(product);
  for (const kw of shortcut.matchKeywords) {
    if (hasWholePhrase(haystack, kw)) return true;
  }
  return false;
}

export function computePartsTaxonomyCounts(products: StorefrontProduct[]): {
  bySystem: Record<PartSystemId, number>;
  byPartSlug: Record<string, number>;
  byMowerType: Record<MowerTypePartsShortcut["id"], number>;
} {
  const bySystem = {} as Record<PartSystemId, number>;
  for (const s of MOWER_PART_SYSTEMS) {
    bySystem[s.id] = 0;
  }
  const byPartSlug: Record<string, number> = {};
  const byMowerType: Record<MowerTypePartsShortcut["id"], number> = {
    "zero-turn": 0,
    "riding-mower": 0,
    "push-mower": 0,
  };

  if (products.length === 0) {
    return { bySystem, byPartSlug, byMowerType };
  }

  for (const product of products) {
    if (product.partSystem === "none" || product.partType === "none") continue;
    if (!product.partSystem && !product.partType && isWholeNonPartEquipment(product)) {
      continue;
    }
    const haystack = buildProductTitleHaystack(product);

    for (const system of MOWER_PART_SYSTEMS) {
      let matchedAnyPart = false;
      for (const part of system.parts) {
        if (productMatchesPartType(product, part, haystack)) {
          byPartSlug[part.slug] = (byPartSlug[part.slug] ?? 0) + 1;
          matchedAnyPart = true;
        }
      }
      if (
        matchedAnyPart ||
        productMatchesPartSystem(product, system, haystack)
      ) {
        bySystem[system.id] += 1;
      }
    }

    for (const shortcut of MOWER_TYPE_PARTS_SHORTCUTS) {
      if (productMatchesMowerType(product, shortcut, haystack)) {
        byMowerType[shortcut.id] += 1;
      }
    }
  }

  return { bySystem, byPartSlug, byMowerType };
}

/**
 * Deterministic helper used by Admin Import, Smart Paste, CSV, and Product Editor
 * to infer exact `{ partSystem, partType }` from a product title & category before saving.
 * Returns `{ partSystem: null, partType: null }` for complete mowers, generators, snow blowers, etc.
 */
export function inferPartTaxonomyFromTitle(input: {
  name: string;
  categorySlug?: string | null;
  isMower?: boolean;
}): { partSystem: PartSystemId | null; partType: string | null } {
  if (input.isMower) {
    return { partSystem: null, partType: null };
  }

  const fakeProduct = {
    name: input.name,
    categorySlug: input.categorySlug ?? "",
    categoryHint: input.isMower ? "mower" : "part",
    partSystem: null,
    partType: null,
  } as StorefrontProduct;

  if (isWholeNonPartEquipment(fakeProduct)) {
    return { partSystem: null, partType: null };
  }

  if (isCompleteReplacementEngine(fakeProduct)) {
    return {
      partSystem: "engine-parts",
      partType: "engine-parts__engine-assembly",
    };
  }

  const haystack = buildProductTitleHaystack(fakeProduct);
  if (!haystack) return { partSystem: null, partType: null };

  // Prefer the most specific (longest-name) matching part across all 13 systems
  let bestMatch: { systemId: PartSystemId; slug: string; score: number } | null = null;
  for (const system of MOWER_PART_SYSTEMS) {
    for (const part of system.parts) {
      if (productMatchesPartType(fakeProduct, part, haystack)) {
        const specificity = part.name.length;
        if (!bestMatch || specificity > bestMatch.score) {
          bestMatch = {
            systemId: system.id,
            slug: part.slug,
            score: specificity,
          };
        }
      }
    }
  }

  if (bestMatch) {
    return { partSystem: bestMatch.systemId, partType: bestMatch.slug };
  }

  // System-level fallback if no individual part matched
  for (const system of MOWER_PART_SYSTEMS) {
    if (productMatchesPartSystem(fakeProduct, system, haystack)) {
      return { partSystem: system.id, partType: null };
    }
  }

  return { partSystem: null, partType: null };
}
