// Master Pricing & Regional Configuration (v2.1 Unified House Removals Spec)
// Tweak tier base/callout rates, bulky allowances, distance rate, and multipliers here.

export type PropertySizeId =
  | "studio-1bed"
  | "2bed"
  | "3bed"
  | "4bed-plus"
  | "commercial";

export type InstantTierId = "studio-1bed" | "2bed" | "3bed";

export type PricingMode = "fixed" | "manual";

export type RoutingChannel =
  | "instant_stripe"
  | "custom_circuit_breaker";

export type AccessLevelId =
  | "ground-or-lift"
  | "stairs-1-2"
  | "stairs-3-plus";

export type PackageTierId = "standard" | "plus" | "premium";

export interface PricingTierConfig {
  id: InstantTierId;
  label: string;
  subtitle: string;
  vehicleLabel: string;
  vanSizeSlug: string;
  helpersSlug: string;
  volumeCapM3: number;
  baseRate: number; // Option A: Fixed-Tier core base
  includedBulkyItems: number; // Option A: included bulky allowance (5 / 7 / 9)
  manualCalloutBase: number; // Option B: Vehicle callout base (100 / 130 / 185)
  defaultRooms: number; // Operational default room count for the tier
  commissionRate: number; // Upfront Stripe Pre-Auth Agency Booking Fee %
  packingFee: number; // Full Packing Service + Materials
  distanceRatePerMile: number; // Flat marginal rate for miles 16–150
  distance16To50: number; // Legacy alias kept equal to distanceRatePerMile
  distance51To150: number; // Legacy alias kept equal to distanceRatePerMile
  stairs1To2: number;
  stairs3Plus: number;
  pplFeePerBuyerGbp: number; // London Semi-Exclusive 2-Buyer Pay-Per-Lead guide fee
}

export interface PropertyOption {
  id: PropertySizeId;
  label: string;
  subtitle: string;
  baseRate: number | null;
  volumeCapM3: number | null;
  commissionRate: number | null;
  circuitBreaker: boolean;
}

export interface AccessLevelOption {
  id: AccessLevelId;
  label: string;
  surchargeStandard: number;
  surchargeThreeBed: number;
}

export const PRICING_TIERS: Record<InstantTierId, PricingTierConfig> = {
  "studio-1bed": {
    id: "studio-1bed",
    label: "Studio / 1-Bed Flat",
    subtitle: "2 Crew + 1 Luton Van (3.5t) • Includes 5 Bulky Items",
    vehicleLabel: "2 Crew + 1 Luton Van (3.5t)",
    vanSizeSlug: "luton-van",
    helpersSlug: "driver-1-helper",
    volumeCapM3: 15,
    baseRate: 275,
    includedBulkyItems: 5,
    manualCalloutBase: 100,
    defaultRooms: 3,
    commissionRate: 0.2,
    packingFee: 250,
    distanceRatePerMile: 1.8,
    distance16To50: 1.8,
    distance51To150: 1.8,
    stairs1To2: 60,
    stairs3Plus: 120,
    pplFeePerBuyerGbp: 26,
  },
  "2bed": {
    id: "2bed",
    label: "2-Bed Flat / House",
    subtitle: "2–3 Crew + Luton / Maxi Van • Includes 7 Bulky Items",
    vehicleLabel: "2–3 Crew + Luton / Maxi Van",
    vanSizeSlug: "luton-van",
    helpersSlug: "driver-2-helpers",
    volumeCapM3: 18,
    baseRate: 375,
    includedBulkyItems: 7,
    manualCalloutBase: 130,
    defaultRooms: 4,
    commissionRate: 0.18,
    packingFee: 350,
    distanceRatePerMile: 1.8,
    distance16To50: 1.8,
    distance51To150: 1.8,
    stairs1To2: 60,
    stairs3Plus: 120,
    pplFeePerBuyerGbp: 34,
  },
  "3bed": {
    id: "3bed",
    label: "3-Bed House",
    subtitle: "3 Crew + 2 Lutons or 7.5t Lorry • Includes 9 Bulky Items",
    vehicleLabel: "3 Crew + 2 Lutons or 7.5t Lorry",
    vanSizeSlug: "multi-van",
    helpersSlug: "driver-2-helpers",
    volumeCapM3: 30,
    baseRate: 500,
    includedBulkyItems: 9,
    manualCalloutBase: 185,
    defaultRooms: 5,
    commissionRate: 0.15,
    packingFee: 450,
    distanceRatePerMile: 2.4,
    distance16To50: 2.4,
    distance51To150: 2.4,
    stairs1To2: 90,
    stairs3Plus: 180,
    pplFeePerBuyerGbp: 42,
  },
};

export const INVENTORY_PRICING_V21 = {
  bulkyItemGbp: 35, // Extra bulky item above fixed tier allowance (or per bulky in Manual mode)
  largeBoxGbp: 4,
  mediumBoxGbp: 3,
  smallBoxOrItemGbp: 2,
  manualMinimumFloorGbp: 250, // Minimum Step 1 floor in Manual mode
  roomServiceChargePerRoomGbp: 0, // Operational sizing / >6 room breaker only
  maxRoomsInstant: 6,
  maxBulkyItemsInstant: 14,
  maxBoxesInstant: 70,
  londonPplFourBedFeeGbp: 50,
} as const;

export const EXTRA_VAN_PRICING = {
  feePerExtraVanGbp: 200,
  capacityM3PerExtraVan: 15,
  extraBulkyCapPerVan: 10,
  extraBoxCapPerVan: 40,
  distanceRatePerMilePerExtraVan: 0.9,
  maxExtraVans: 3,
} as const;

export const PROPERTY_OPTIONS: PropertyOption[] = [
  {
    id: "studio-1bed",
    label: PRICING_TIERS["studio-1bed"].label,
    subtitle: PRICING_TIERS["studio-1bed"].subtitle,
    baseRate: PRICING_TIERS["studio-1bed"].baseRate,
    volumeCapM3: PRICING_TIERS["studio-1bed"].volumeCapM3,
    commissionRate: PRICING_TIERS["studio-1bed"].commissionRate,
    circuitBreaker: false,
  },
  {
    id: "2bed",
    label: PRICING_TIERS["2bed"].label,
    subtitle: PRICING_TIERS["2bed"].subtitle,
    baseRate: PRICING_TIERS["2bed"].baseRate,
    volumeCapM3: PRICING_TIERS["2bed"].volumeCapM3,
    commissionRate: PRICING_TIERS["2bed"].commissionRate,
    circuitBreaker: false,
  },
  {
    id: "3bed",
    label: PRICING_TIERS["3bed"].label,
    subtitle: PRICING_TIERS["3bed"].subtitle,
    baseRate: PRICING_TIERS["3bed"].baseRate,
    volumeCapM3: PRICING_TIERS["3bed"].volumeCapM3,
    commissionRate: PRICING_TIERS["3bed"].commissionRate,
    circuitBreaker: false,
  },
  {
    id: "4bed-plus",
    label: "4+ Bed House",
    subtitle: "Large Move Video Survey",
    baseRate: null,
    volumeCapM3: null,
    commissionRate: null,
    circuitBreaker: true,
  },
  {
    id: "commercial",
    label: "Office / Commercial",
    subtitle: "Manual Business Relocation Survey",
    baseRate: null,
    volumeCapM3: null,
    commissionRate: null,
    circuitBreaker: true,
  },
];

export const DISTANCE_PRICING = {
  includedMiles: 15, // 0–15 miles included (£0); flat marginal rate for 16+ miles (no upper mileage cap)
} as const;

export const ACCESS_LEVEL_OPTIONS: AccessLevelOption[] = [
  {
    id: "ground-or-lift",
    label: "Ground Floor or Working Lift",
    surchargeStandard: 0,
    surchargeThreeBed: 0,
  },
  {
    id: "stairs-1-2",
    label: "Stairs: 1st–2nd Floor (No Lift)",
    surchargeStandard: 60,
    surchargeThreeBed: 90,
  },
  {
    id: "stairs-3-plus",
    label: "Stairs: 3rd+ Floor (No Lift)",
    surchargeStandard: 120,
    surchargeThreeBed: 180,
  },
];

export const LONG_CARRY_SURCHARGE_GBP = 50; // Parking > 30m from door (per property)

export const EXTRAS_PRICING = {
  dismantlePerItemGbp: 35, // Furniture Dismantling / Reassembly per item
  dismantleMinItems: 0,
  dismantleMaxItems: 15,
} as const;

export const PEAK_MULTIPLIERS = {
  standard: 1.0, // Mon–Thu
  peakDay: 1.15, // Friday, Saturday, Sunday, or Last Day of Month
  shortNotice: 1.2, // Move date 2–6 days away (capped via Math.max, never stacked)
  shortNoticeThresholdDays: 7,
  minInstantNoticeDays: 2, // < 48 hours triggers Urgent WhatsApp / Phone Slot Check
} as const;

export const REGIONAL_MULTIPLIERS = {
  scotland_central: {
    id: "scotland_central" as const,
    label: "Central Belt Scotland",
    multiplier: 1.0,
    prefixes: ["EH", "G", "FK", "KY"] as const,
  },
  london: {
    id: "london" as const,
    label: "East & Greater London",
    multiplier: 1.15,
    prefixes: [
      "E",
      "EC",
      "WC",
      "N",
      "NW",
      "SE",
      "SW",
      "W",
      "IG",
      "RM",
      "DA",
      "BR",
      "CR",
      "EN",
      "HA",
      "KT",
      "SM",
      "TW",
      "UB",
      "WD",
    ] as const,
  },
} as const;

export const ALLOWED_PICKUP_PREFIXES: string[] = [
  ...REGIONAL_MULTIPLIERS.scotland_central.prefixes,
  ...REGIONAL_MULTIPLIERS.london.prefixes,
];

// Default volume estimates per property size when user hasn't picked custom inventory items yet
export const DEFAULT_VOLUME_BY_PROPERTY_SIZE: Record<PropertySizeId, number> = {
  "studio-1bed": 9,
  "2bed": 13,
  "3bed": 22,
  "4bed-plus": 38,
  commercial: 28,
};
