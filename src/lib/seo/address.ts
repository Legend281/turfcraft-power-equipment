export interface ParsedUsAddress {
  streetAddress: string;
  addressLocality: string;
  addressRegion: string;
  postalCode: string;
  cityState: string;
}

const DEFAULT_PARSED_ADDRESS: ParsedUsAddress = {
  streetAddress: "3112 Rangeline St",
  addressLocality: "Columbia",
  addressRegion: "MO",
  postalCode: "65202",
  cityState: "Columbia, MO",
};

/**
 * Parses a standard single-line US address such as
 * "3112 Rangeline St, Columbia, MO 65202" into structured Schema.org fields
 * and a clean "City, ST" label for storefront UI badges.
 */
export function parseUsAddress(addressLine?: string | null): ParsedUsAddress {
  const raw = addressLine?.trim();
  if (!raw) return DEFAULT_PARSED_ADDRESS;

  const parts = raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length >= 3) {
    const streetAddress = parts[0]!;
    const addressLocality = parts[1]!;
    const stateZip = parts[2]!;
    const match = stateZip.match(/^([A-Za-z]{2})\s+([0-9A-Za-z-]+)$/);
    if (match) {
      const addressRegion = match[1]!.toUpperCase();
      const postalCode = match[2]!;
      return {
        streetAddress,
        addressLocality,
        addressRegion,
        postalCode,
        cityState: `${addressLocality}, ${addressRegion}`,
      };
    }
    return {
      streetAddress,
      addressLocality,
      addressRegion: stateZip,
      postalCode: "",
      cityState: `${addressLocality}, ${stateZip}`,
    };
  }

  return {
    ...DEFAULT_PARSED_ADDRESS,
    streetAddress: raw,
  };
}
