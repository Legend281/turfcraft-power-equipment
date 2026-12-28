import type { StorefrontBrand } from "@/lib/data/dev-storefront";

export const ENGINE_BRAND_DISPLAY: Record<
  string,
  {
    shortName: string;
    families: string;
    tier: "Core OEM" | "Commercial & Diesel" | "Legacy & Replacement";
  }
> = {
  "kawasaki-engines": {
    shortName: "Kawasaki",
    families: "FX, FS, FR & FJ Series",
    tier: "Core OEM",
  },
  "kohler-engines": {
    shortName: "Kohler",
    families: "Command PRO, Confidant, 7000, Courage & XT",
    tier: "Core OEM",
  },
  "briggs-stratton": {
    shortName: "Briggs & Stratton",
    families: "Intek, Professional Series & EXi",
    tier: "Core OEM",
  },
  vanguard: {
    shortName: "Vanguard",
    families: "V-Twin, Big Block & Oil Guard",
    tier: "Core OEM",
  },
  "honda-engines": {
    shortName: "Honda",
    families: "GCV, GXV & GX Series",
    tier: "Core OEM",
  },
  "kubota-engines": {
    shortName: "Kubota",
    families: "Gasoline & Diesel Turf Engines",
    tier: "Commercial & Diesel",
  },
  yanmar: {
    shortName: "Yanmar",
    families: "Compact Commercial Diesel Engines",
    tier: "Commercial & Diesel",
  },
  "yamaha-engines": {
    shortName: "Yamaha",
    families: "Single-Cylinder & V-Twin Engines",
    tier: "Commercial & Diesel",
  },
  "subaru-robin": {
    shortName: "Subaru / Robin",
    families: "EX & EH Legacy Engine Families",
    tier: "Legacy & Replacement",
  },
  "mtd-powermore": {
    shortName: "MTD / Powermore",
    families: "Powermore Engine Families",
    tier: "Legacy & Replacement",
  },
  loncin: {
    shortName: "Loncin",
    families: "G-Series & OEM Small Engines",
    tier: "Legacy & Replacement",
  },
  tecumseh: {
    shortName: "Tecumseh",
    families: "H, OH, OHH & TVT Families",
    tier: "Legacy & Replacement",
  },
  onan: {
    shortName: "Onan",
    families: "P-Series & Opposed-Twin Engines",
    tier: "Legacy & Replacement",
  },
  predator: {
    shortName: "Predator",
    families: "212cc, 301cc, 420cc & Replacement Engines",
    tier: "Legacy & Replacement",
  },
};

export function getEngineDisplayName(brand: StorefrontBrand): string {
  return ENGINE_BRAND_DISPLAY[brand.slug]?.shortName ?? brand.name;
}

export function getEngineFamiliesLabel(brand: StorefrontBrand): string {
  return ENGINE_BRAND_DISPLAY[brand.slug]?.families ?? brand.tagline;
}
