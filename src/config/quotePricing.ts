// Single Dedicated Quote Pricing & Service Area Config
// Tweak base rates, mileage rates, access surcharges, multipliers, and allowed pickup postcodes here.

export type PropertySizeId =
  | "studio-1bed"
  | "2bed"
  | "3bed"
  | "4bed-plus"
  | "commercial";

export type AccessLevelId =
  | "ground-or-lift"
  | "stairs-1-2"
  | "stairs-3-plus";

export interface PropertyOption {
  id: PropertySizeId;
  label: string;
  subtitle: string;
  baseRate: number | null; // null = triggers Circuit Breaker
  circuitBreaker: boolean;
}

export interface AccessLevelOption {
  id: AccessLevelId;
  label: string;
  surcharge: number;
}

export const DEPOSIT_RATE = 0.25; // 25% upfront deposit due at checkout

export const PROPERTY_OPTIONS: PropertyOption[] = [
  {
    id: "studio-1bed",
    label: "Studio / 1-Bed Flat",
    subtitle: "2 Crew + Luton Van",
    baseRate: 350,
    circuitBreaker: false,
  },
  {
    id: "2bed",
    label: "2-Bed Flat / House",
    subtitle: "2 Crew + Luton Van",
    baseRate: 550,
    circuitBreaker: false,
  },
  {
    id: "3bed",
    label: "3-Bed House",
    subtitle: "2 Crew + Luton Van",
    baseRate: 850,
    circuitBreaker: false,
  },
  {
    id: "4bed-plus",
    label: "4+ Bed House",
    subtitle: "Multi-Van / Custom Crew",
    baseRate: null,
    circuitBreaker: true,
  },
  {
    id: "commercial",
    label: "Commercial / Office",
    subtitle: "Tailored Business Relocation",
    baseRate: null,
    circuitBreaker: true,
  },
];

export const DISTANCE_PRICING = {
  includedMiles: 15, // 0–15 miles included (£0)
  midTierMaxMiles: 50, // 16–50 miles
  midTierRatePerMileOverIncluded: 1.8, // £1.80 per mile over 15 miles
  longTierMaxMiles: 150, // 51–150 miles
  longTierRatePerMileOverIncluded: 2.2, // £2.20 per mile over 15 miles
  circuitBreakerOverMiles: 150, // > 150 miles triggers Circuit Breaker
} as const;

export const ACCESS_LEVEL_OPTIONS: AccessLevelOption[] = [
  {
    id: "ground-or-lift",
    label: "Ground floor or Lift",
    surcharge: 0,
  },
  {
    id: "stairs-1-2",
    label: "Stairs (1st–2nd floor, no lift)",
    surcharge: 60,
  },
  {
    id: "stairs-3-plus",
    label: "Stairs (3rd+ floor, no lift)",
    surcharge: 120,
  },
];

export const LONG_CARRY_SURCHARGE_GBP = 50; // Parking > 30m from door (applied separately per location)

export const EXTRAS_PRICING = {
  fullPackingGbp: 250, // Full Packing Service + Materials
  dismantlePerItemGbp: 35, // Furniture Dismantling / Reassembly per item
  dismantleMinItems: 0,
  dismantleMaxItems: 10,
} as const;

export const PEAK_MULTIPLIERS = {
  standard: 1.0, // Mon–Thu
  peakDay: 1.15, // Friday, Saturday, or Last Day of Month
  shortNotice: 1.2, // < 7 days from today (takes priority over peakDay)
  shortNoticeThresholdDays: 7,
} as const;

// Editable list of allowed UK pickup postcode prefixes (leading 1–2 letters before the first digit).
// Covers all UK mainland postcode areas (England, Wales & Scotland).
// Offshore / ferry-crossing prefixes (BT, GY, HS, IM, JE, ZE) are omitted by default — add them if needed.
export const ALLOWED_PICKUP_PREFIXES: string[] = [
  "AB", "AL", "B", "BA", "BB", "BD", "BH", "BL", "BN", "BR", "BS",
  "CA", "CB", "CF", "CH", "CM", "CO", "CR", "CT", "CV", "CW",
  "DA", "DD", "DE", "DG", "DH", "DL", "DN", "DT", "DY",
  "E", "EC", "EH", "EN", "EX",
  "FK", "FY",
  "G", "GL", "GU",
  "HA", "HD", "HG", "HP", "HR", "HU", "HX",
  "IG", "IP", "IV",
  "KA", "KT", "KW", "KY",
  "L", "LA", "LD", "LE", "LL", "LN", "LS", "LU",
  "M", "ME", "MK", "ML",
  "N", "NE", "NG", "NN", "NP", "NR", "NW",
  "OL", "OX",
  "PA", "PE", "PH", "PL", "PO", "PR",
  "RG", "RH", "RM",
  "S", "SA", "SE", "SG", "SK", "SL", "SM", "SN", "SO", "SP", "SR", "SS", "ST", "SW", "SY",
  "TA", "TD", "TF", "TN", "TQ", "TR", "TS", "TW",
  "UB",
  "W", "WA", "WC", "WD", "WF", "WN", "WR", "WS", "WV",
  "YO",
];
