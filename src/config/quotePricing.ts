// Master Pricing & Regional Configuration (2026 UK Vecto Removals Spec)
// Tweak tier base rates, tiered deposits/commissions, distance bands, surcharges, and multipliers here.

export type PropertySizeId =
  | "studio-1bed"
  | "2bed"
  | "3bed"
  | "4bed-plus"
  | "commercial";

export type InstantTierId = "studio-1bed" | "2bed" | "3bed";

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
  baseRate: number;
  commissionRate: number; // Upfront Stripe Pre-Auth deposit % (= Vecto platform commission)
  packingFee: number; // Full Packing Service + Materials
  distance16To50: number;
  distance51To150: number;
  stairs1To2: number;
  stairs3Plus: number;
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
    subtitle: "2 Crew + 1 Luton Van (3.5t) • Up to 18 m³",
    vehicleLabel: "2 Crew + 1 Luton Van (3.5t)",
    vanSizeSlug: "luton-van",
    helpersSlug: "driver-1-helper",
    volumeCapM3: 18,
    baseRate: 465,
    commissionRate: 0.2,
    packingFee: 250,
    distance16To50: 2.2,
    distance51To150: 2.6,
    stairs1To2: 60,
    stairs3Plus: 120,
  },
  "2bed": {
    id: "2bed",
    label: "2-Bed Flat / House",
    subtitle: "2–3 Crew + Luton / Maxi Van • Up to 25 m³",
    vehicleLabel: "2–3 Crew + Luton / Maxi Van",
    vanSizeSlug: "luton-van",
    helpersSlug: "driver-2-helpers",
    volumeCapM3: 25,
    baseRate: 785,
    commissionRate: 0.18,
    packingFee: 350,
    distance16To50: 2.2,
    distance51To150: 2.6,
    stairs1To2: 60,
    stairs3Plus: 120,
  },
  "3bed": {
    id: "3bed",
    label: "3-Bed House",
    subtitle: "3 Crew + 2 Lutons or 7.5t Lorry • Up to 35 m³",
    vehicleLabel: "3 Crew + 2 Lutons or 7.5t Lorry",
    vanSizeSlug: "multi-van",
    helpersSlug: "driver-2-helpers",
    volumeCapM3: 35,
    baseRate: 1195,
    commissionRate: 0.15,
    packingFee: 450,
    distance16To50: 3.0,
    distance51To150: 3.5,
    stairs1To2: 90,
    stairs3Plus: 180,
  },
};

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
  includedMiles: 15, // 0–15 miles included (£0)
  midTierMaxMiles: 50, // 16–50 miles
  longTierMaxMiles: 150, // 51–150 miles
  circuitBreakerOverMiles: 150, // > 150 miles routes to Long-Distance Custom Quote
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
  standard: 1.0, // Mon–Thu & Sun
  peakDay: 1.15, // Friday, Saturday, or Last Day of Month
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
  "studio-1bed": 10,
  "2bed": 16,
  "3bed": 26,
  "4bed-plus": 40,
  commercial: 30,
};
