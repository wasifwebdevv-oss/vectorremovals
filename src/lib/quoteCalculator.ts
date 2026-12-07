import {
  ACCESS_LEVEL_OPTIONS,
  ALLOWED_PICKUP_PREFIXES,
  DEFAULT_VOLUME_BY_PROPERTY_SIZE,
  DISTANCE_PRICING,
  EXTRA_VAN_PRICING,
  EXTRAS_PRICING,
  INVENTORY_PRICING_V21,
  LONG_CARRY_SURCHARGE_GBP,
  PEAK_MULTIPLIERS,
  PRICING_TIERS,
  PROPERTY_OPTIONS,
  REGIONAL_MULTIPLIERS,
  type AccessLevelId,
  type InstantTierId,
  type PackageTierId,
  type PricingMode,
  type PricingTierConfig,
  type PropertySizeId,
  type RoutingChannel,
} from "@/config/quotePricing";

export interface QuoteFunnelInput {
  fromPostcode: string;
  toPostcode: string;
  distanceMiles: number;
  propertySize: PropertySizeId;
  pricingMode?: PricingMode;
  roomCount?: number;
  bulkyItemCount?: number;
  largeBoxCount?: number;
  mediumBoxCount?: number;
  smallBoxOrItemCount?: number;
  totalBoxCount?: number;
  pickupAccess: AccessLevelId;
  pickupLongCarry: boolean;
  dropoffAccess: AccessLevelId;
  dropoffLongCarry: boolean;
  fullPacking: boolean;
  dismantleCount: number;
  hasSpecialtyItems: boolean;
  hasOverloadSpaces?: boolean;
  needsClearanceCrossSell?: boolean;
  moveDate: string; // YYYY-MM-DD
  totalVolumeM3?: number;
  packageTier?: PackageTierId;
  extraVans?: number;
}

export interface RegionalPricingResolution {
  regionId: "scotland_central" | "london" | "nationwide_custom";
  label: string;
  multiplier: number;
  isInstantEligible: boolean;
  prefix: string | null;
}

export interface MoveDateEvaluation {
  multiplier: number;
  dayMultiplier: number;
  noticeMultiplier: number;
  reason: string;
  isShortNotice: boolean;
  isUrgentUnder48h: boolean;
  isPeakDay: boolean;
  isMidweekSaver: boolean;
  isFriday: boolean;
  isSaturday: boolean;
  isSunday: boolean;
  isLastDayOfMonth: boolean;
  daysFromToday: number | null;
}

export interface QuoteCalculationResult {
  pricingMode: PricingMode;
  effectiveTierId: InstantTierId;
  routingChannel: RoutingChannel;
  isInstantStripeEligible: boolean;
  pplFeePerBuyerGbp: number;
  isCircuitBreaker: boolean;
  circuitBreakerReasons: string[];
  regionId: RegionalPricingResolution["regionId"];
  regionLabel: string;
  regionalMultiplier: number;
  regionalAdjustment: number;
  effectiveVolumeM3: number;
  volumeCapM3: number;
  vehicleLabel: string;
  vanCapacityM3: number;
  vanFillPercent: number;
  vanSizeSlug: string;
  helpersSlug: string;
  commissionRate: number;
  depositPercent: number;
  balancePercent: number;
  isUrgentUnder48h: boolean;
  roomCount: number;
  roomServiceFee: number; // Strictly £0.00 in v2.1
  bulkyItemCount: number;
  includedBulkyItems: number;
  extraBulkyCount: number;
  extraBulkyFee: number;
  largeBoxCount: number;
  mediumBoxCount: number;
  smallBoxOrItemCount: number;
  totalBoxCount: number;
  boxesAndSmallFee: number;
  minimumFloorAdjustment: number;
  step1Total: number;
  baseRate: number;
  distanceFee: number;
  congestionFee: number;
  pickupAccessFee: number;
  dropoffAccessFee: number;
  accessSurchargesTotal: number;
  packageTier: PackageTierId;
  packageAddonFee: number;
  packingFee: number;
  dismantleFee: number;
  extrasTotal: number;
  extraVans: number;
  extraVanFee: number;
  maxBulkyInstant: number;
  maxBoxesInstant: number;
  subtotal: number;
  peakMultiplier: number;
  peakReason: string;
  peakAdjustment: number;
  midweekSavingsGbp: number;
  totalQuote: number;
  depositDueNow: number;
  balanceDue: number;
  depositPence: number;
}

const UK_POSTCODE_REGEX = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;
const UK_OUTCODE_REGEX = /^[A-Z]{1,2}\d[A-Z\d]?$/i;
const PREFIX_REGEX = /^([A-Z]{1,2})\d/;

export function roundHalfUp(value: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  const sign = value < 0 ? -1 : 1;
  return (sign * Math.floor(Math.abs(value) * factor + 0.5 + 1e-9)) / factor;
}

export function resolveManualTier(
  bulkyCount: number,
  roomCount: number
): InstantTierId {
  if (bulkyCount >= 10 || roomCount >= 5) return "3bed";
  if (bulkyCount >= 6 || roomCount === 4) return "2bed";
  return "studio-1bed";
}

export function normalizeUkPostcode(postcode: string): string {
  const cleaned = postcode.trim().toUpperCase().replace(/\s+/g, "");
  if (UK_OUTCODE_REGEX.test(cleaned)) return cleaned;
  if (cleaned.length <= 3) return cleaned;
  return `${cleaned.slice(0, -3)} ${cleaned.slice(-3)}`;
}

export function isValidUkPostcode(postcode: string): boolean {
  return UK_POSTCODE_REGEX.test(postcode.trim());
}

export function isValidUkPostcodeOrOutcode(postcode: string): boolean {
  const trimmed = postcode.trim();
  return UK_POSTCODE_REGEX.test(trimmed) || UK_OUTCODE_REGEX.test(trimmed);
}

export function extractUkOutcode(postcode: string): string | null {
  const compact = postcode.trim().toUpperCase().replace(/\s+/g, "");
  if (UK_OUTCODE_REGEX.test(compact)) return compact;
  if (UK_POSTCODE_REGEX.test(compact) && compact.length > 3) {
    return compact.slice(0, -3);
  }
  return null;
}

export function extractUkPostcodePrefix(postcode: string): string | null {
  const compact = postcode.trim().toUpperCase().replace(/\s+/g, "");
  const match = compact.match(PREFIX_REGEX);
  return match ? match[1] : null;
}

export function isPickupInServiceArea(postcode: string): boolean {
  const prefix = extractUkPostcodePrefix(postcode);
  if (!prefix) return false;
  return ALLOWED_PICKUP_PREFIXES.includes(prefix);
}

export function resolveRegionalPricing(fromPostcode: string): RegionalPricingResolution {
  const prefix = extractUkPostcodePrefix(fromPostcode);
  if (!prefix) {
    return {
      regionId: "scotland_central",
      label: "Instant Zone",
      multiplier: 1.0,
      isInstantEligible: true,
      prefix: null,
    };
  }

  if (
    (REGIONAL_MULTIPLIERS.scotland_central.prefixes as readonly string[]).includes(
      prefix
    )
  ) {
    return {
      regionId: "scotland_central",
      label: REGIONAL_MULTIPLIERS.scotland_central.label,
      multiplier: REGIONAL_MULTIPLIERS.scotland_central.multiplier,
      isInstantEligible: true,
      prefix,
    };
  }

  if (
    (REGIONAL_MULTIPLIERS.london.prefixes as readonly string[]).includes(prefix)
  ) {
    return {
      regionId: "london",
      label: REGIONAL_MULTIPLIERS.london.label,
      multiplier: REGIONAL_MULTIPLIERS.london.multiplier,
      isInstantEligible: true,
      prefix,
    };
  }

  return {
    regionId: "nationwide_custom",
    label: "Nationwide Partner Network (Custom Quote)",
    multiplier: 1.0,
    isInstantEligible: false,
    prefix,
  };
}

function getTierConfig(propertySize: PropertySizeId): PricingTierConfig {
  if (
    propertySize === "studio-1bed" ||
    propertySize === "2bed" ||
    propertySize === "3bed"
  ) {
    return PRICING_TIERS[propertySize as InstantTierId];
  }
  return PRICING_TIERS["3bed"];
}

export function calculateDistanceFee(
  distanceMiles: number,
  propertySize: PropertySizeId = "2bed",
  extraVans = 0
): number {
  const miles = Math.max(0, Number.isFinite(distanceMiles) ? distanceMiles : 0);
  if (miles <= DISTANCE_PRICING.includedMiles) {
    return 0;
  }

  const tier = getTierConfig(propertySize);
  const clampedExtraVans = Math.max(
    0,
    Math.min(EXTRA_VAN_PRICING.maxExtraVans, Math.round(extraVans || 0))
  );
  const ratePerMile =
    tier.distanceRatePerMile +
    clampedExtraVans * EXTRA_VAN_PRICING.distanceRatePerMilePerExtraVan;
  const extraMiles = miles - DISTANCE_PRICING.includedMiles;
  return roundHalfUp(extraMiles * ratePerMile, 2);
}

export function resolveVehicleAllocation(
  tier: PricingTierConfig,
  extraVans: number
): { vehicleLabel: string; vanSizeSlug: string; helpersSlug: string } {
  if (extraVans <= 0) {
    return {
      vehicleLabel: tier.vehicleLabel,
      vanSizeSlug: tier.vanSizeSlug,
      helpersSlug: tier.helpersSlug,
    };
  }

  const baseVans = tier.id === "3bed" ? 2 : 1;
  const totalVans = baseVans + extraVans;
  const crewText =
    tier.id === "studio-1bed"
      ? `${2 + extraVans} Crew`
      : tier.id === "2bed"
      ? `${2 + extraVans}–${3 + extraVans} Crew`
      : `${3 + extraVans} Crew`;

  return {
    vehicleLabel: `${crewText} + ${totalVans} Luton Vans (3.5t)`,
    vanSizeSlug: `vans-${Math.min(6, totalVans)}`,
    helpersSlug: extraVans >= 2 ? "driver-3-helpers" : "driver-2-helpers",
  };
}

export function getAccessSurcharge(
  level: AccessLevelId,
  longCarry: boolean,
  propertySize: PropertySizeId
): number {
  const opt = ACCESS_LEVEL_OPTIONS.find((item) => item.id === level);
  const levelRate = opt
    ? propertySize === "3bed"
      ? opt.surchargeThreeBed
      : opt.surchargeStandard
    : 0;
  return levelRate + (longCarry ? LONG_CARRY_SURCHARGE_GBP : 0);
}

export function evaluateMoveDateMultiplier(
  moveDateIso: string,
  referenceNow: Date = new Date()
): MoveDateEvaluation {
  const fallback: MoveDateEvaluation = {
    multiplier: PEAK_MULTIPLIERS.standard,
    dayMultiplier: PEAK_MULTIPLIERS.standard,
    noticeMultiplier: PEAK_MULTIPLIERS.standard,
    reason: "Standard Rate (Mon–Thu) (×1.00)",
    isShortNotice: false,
    isUrgentUnder48h: false,
    isPeakDay: false,
    isMidweekSaver: false,
    isFriday: false,
    isSaturday: false,
    isSunday: false,
    isLastDayOfMonth: false,
    daysFromToday: null,
  };

  if (!moveDateIso || !/^\d{4}-\d{2}-\d{2}$/.test(moveDateIso)) {
    return fallback;
  }

  const [yStr, mStr, dStr] = moveDateIso.split("-");
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);

  const moveUtc = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(moveUtc.getTime()) ||
    moveUtc.getUTCFullYear() !== year ||
    moveUtc.getUTCMonth() !== month - 1 ||
    moveUtc.getUTCDate() !== day
  ) {
    return fallback;
  }

  const todayUtc = new Date(
    Date.UTC(
      referenceNow.getUTCFullYear(),
      referenceNow.getUTCMonth(),
      referenceNow.getUTCDate()
    )
  );
  const msPerDay = 1000 * 60 * 60 * 24;
  const daysFromToday = Math.round(
    (moveUtc.getTime() - todayUtc.getTime()) / msPerDay
  );

  const dayOfWeek = moveUtc.getUTCDay(); // 0=Sun, 5=Fri, 6=Sat
  const isSunday = dayOfWeek === 0;
  const isFriday = dayOfWeek === 5;
  const isSaturday = dayOfWeek === 6;
  const lastDayOfMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const isLastDayOfMonth = day === lastDayOfMonth;

  const isPeakDay = isFriday || isSaturday || isSunday || isLastDayOfMonth;
  const isUrgentUnder48h =
    daysFromToday >= 0 && daysFromToday < PEAK_MULTIPLIERS.minInstantNoticeDays;
  const isShortNotice =
    daysFromToday >= PEAK_MULTIPLIERS.minInstantNoticeDays &&
    daysFromToday < PEAK_MULTIPLIERS.shortNoticeThresholdDays;

  const dayMultiplier = isPeakDay
    ? PEAK_MULTIPLIERS.peakDay
    : PEAK_MULTIPLIERS.standard;
  const noticeMultiplier = isShortNotice
    ? PEAK_MULTIPLIERS.shortNotice
    : PEAK_MULTIPLIERS.standard;

  // Hard cap via Math.max: peak uplift never exceeds 1.20x
  const multiplier = Math.max(dayMultiplier, noticeMultiplier);

  if (isUrgentUnder48h) {
    return {
      multiplier,
      dayMultiplier,
      noticeMultiplier,
      reason: "Urgent (< 48 hours) — Slot Check Required",
      isShortNotice: false,
      isUrgentUnder48h: true,
      isPeakDay,
      isMidweekSaver: false,
      isFriday,
      isSaturday,
      isSunday,
      isLastDayOfMonth,
      daysFromToday,
    };
  }

  if (isShortNotice) {
    const capNote = isPeakDay ? " — capped at ×1.20" : "";
    return {
      multiplier,
      dayMultiplier,
      noticeMultiplier,
      reason: `Short Notice (2–6 days${capNote}) (×${multiplier.toFixed(2)})`,
      isShortNotice: true,
      isUrgentUnder48h: false,
      isPeakDay,
      isMidweekSaver: false,
      isFriday,
      isSaturday,
      isSunday,
      isLastDayOfMonth,
      daysFromToday,
    };
  }

  if (isPeakDay) {
    const labels: string[] = [];
    if (isFriday) labels.push("Friday");
    if (isSaturday) labels.push("Saturday");
    if (isSunday) labels.push("Sunday");
    if (isLastDayOfMonth) labels.push("Last Day of Month");

    return {
      multiplier,
      dayMultiplier,
      noticeMultiplier,
      reason: `${labels.join(" / ")} Peak (×${multiplier.toFixed(2)})`,
      isShortNotice: false,
      isUrgentUnder48h: false,
      isPeakDay: true,
      isMidweekSaver: false,
      isFriday,
      isSaturday,
      isSunday,
      isLastDayOfMonth,
      daysFromToday,
    };
  }

  return {
    multiplier: PEAK_MULTIPLIERS.standard,
    dayMultiplier,
    noticeMultiplier,
    reason: "Standard Rate (Mon–Thu) (×1.00)",
    isShortNotice: false,
    isUrgentUnder48h: false,
    isPeakDay: false,
    isMidweekSaver: false,
    isFriday: false,
    isSaturday: false,
    isSunday: false,
    isLastDayOfMonth: false,
    daysFromToday,
  };
}

export function getCircuitBreakerReasons(
  input: Pick<
    QuoteFunnelInput,
    | "distanceMiles"
    | "propertySize"
    | "hasSpecialtyItems"
    | "hasOverloadSpaces"
    | "totalVolumeM3"
  >,
  dateEval: MoveDateEvaluation,
  region: RegionalPricingResolution,
  counts: {
    effectiveTier: PricingTierConfig;
    effectiveVolumeCapM3: number;
    maxBulkyInstant: number;
    maxBoxesInstant: number;
    roomCount: number;
    bulkyItemCount: number;
    totalBoxCount: number;
  }
): string[] {
  const reasons: string[] = [];

  if (region.prefix && !region.isInstantEligible) {
    reasons.push(
      `Pickup postcode (${region.prefix}) is outside our instant Central Belt Scotland & Greater London booking areas — we can dispatch via our Nationwide Partner Network.`
    );
  }

  const prop = PROPERTY_OPTIONS.find((p) => p.id === input.propertySize);
  if (prop?.circuitBreaker) {
    reasons.push(
      `${prop.label} moves require a Large Move Video Survey & bespoke crew quote.`
    );
  } else {
    const vol = input.totalVolumeM3 ?? 0;
    if (vol > counts.effectiveVolumeCapM3) {
      reasons.push(
        `Listed inventory (${vol} m³) exceeds the ${counts.effectiveVolumeCapM3} m³ volume cap for ${counts.effectiveTier.label} — requires a quick 2-min WhatsApp video walkthrough.`
      );
    }

    if (
      input.hasOverloadSpaces &&
      (counts.effectiveTier.id === "2bed" || counts.effectiveTier.id === "3bed")
    ) {
      reasons.push(
        `Full loft, garage, or shed contents on a ${counts.effectiveTier.label} move require a quick 2-min WhatsApp video walkthrough.`
      );
    }
  }

  if (counts.roomCount > INVENTORY_PRICING_V21.maxRoomsInstant) {
    reasons.push(
      `Over ${INVENTORY_PRICING_V21.maxRoomsInstant} rooms (${counts.roomCount} rooms) requires a Large Move Video Survey & bespoke crew quote.`
    );
  }

  if (counts.bulkyItemCount > counts.maxBulkyInstant) {
    reasons.push(
      `Over ${counts.maxBulkyInstant} bulky items (${counts.bulkyItemCount} bulky items) requires a quick 2-min WhatsApp video walkthrough.`
    );
  }

  if (counts.totalBoxCount > counts.maxBoxesInstant) {
    reasons.push(
      `Over ${counts.maxBoxesInstant} boxes (${counts.totalBoxCount} boxes) requires a quick 2-min WhatsApp video walkthrough.`
    );
  }

  if (input.hasSpecialtyItems) {
    reasons.push(
      "Specialist items (piano, safe, or single item over 100kg) require a Specialist Quote."
    );
  }

  if (dateEval.isUrgentUnder48h) {
    reasons.push(
      "Move date is within 48 hours — urgent slots require a quick WhatsApp / phone availability check before card pre-authorisation."
    );
  }

  return reasons;
}

export function calculateFunnelQuote(
  input: QuoteFunnelInput,
  referenceNow: Date = new Date()
): QuoteCalculationResult {
  const pricingMode: PricingMode = input.pricingMode ?? "fixed";
  const prop = PROPERTY_OPTIONS.find((p) => p.id === input.propertySize);
  const declaredTier = getTierConfig(input.propertySize);
  const region = resolveRegionalPricing(input.fromPostcode);
  const dateEval = evaluateMoveDateMultiplier(input.moveDate, referenceNow);

  const bulkyItemCount = Math.max(0, Math.round(input.bulkyItemCount ?? 0));
  const largeBoxCount = Math.max(0, Math.round(input.largeBoxCount ?? 0));
  const mediumBoxCount = Math.max(0, Math.round(input.mediumBoxCount ?? 0));
  const smallBoxOrItemCount = Math.max(
    0,
    Math.round(input.smallBoxOrItemCount ?? 0)
  );
  const totalBoxCount =
    input.totalBoxCount !== undefined
      ? Math.max(0, Math.round(input.totalBoxCount))
      : largeBoxCount + mediumBoxCount + smallBoxOrItemCount;

  const roomCount = Math.max(
    0,
    Math.round(
      input.roomCount ??
        (pricingMode === "manual" ? 1 : declaredTier.defaultRooms)
    )
  );

  const effectiveTierId: InstantTierId =
    pricingMode === "manual" && !prop?.circuitBreaker
      ? resolveManualTier(bulkyItemCount, roomCount)
      : declaredTier.id;
  const tier = PRICING_TIERS[effectiveTierId];

  const extraVans = prop?.circuitBreaker
    ? 0
    : Math.max(
        0,
        Math.min(EXTRA_VAN_PRICING.maxExtraVans, Math.round(input.extraVans || 0))
      );
  const effectiveVolumeCapM3 =
    tier.volumeCapM3 + extraVans * EXTRA_VAN_PRICING.capacityM3PerExtraVan;
  const maxBulkyInstant =
    INVENTORY_PRICING_V21.maxBulkyItemsInstant +
    extraVans * EXTRA_VAN_PRICING.extraBulkyCapPerVan;
  const maxBoxesInstant =
    INVENTORY_PRICING_V21.maxBoxesInstant +
    extraVans * EXTRA_VAN_PRICING.extraBoxCapPerVan;

  const fallbackVol = DEFAULT_VOLUME_BY_PROPERTY_SIZE[effectiveTierId] ?? 16;
  const effectiveVolumeM3 =
    input.totalVolumeM3 && input.totalVolumeM3 > 0
      ? roundHalfUp(input.totalVolumeM3, 2)
      : fallbackVol;

  const isAnyCapExceeded =
    effectiveVolumeM3 > effectiveVolumeCapM3 ||
    bulkyItemCount > maxBulkyInstant ||
    totalBoxCount > maxBoxesInstant;
  const rawMaxFillPct = Math.max(
    Math.round((effectiveVolumeM3 / effectiveVolumeCapM3) * 100),
    Math.round((bulkyItemCount / maxBulkyInstant) * 100),
    Math.round((totalBoxCount / maxBoxesInstant) * 100)
  );
  const vanFillPercent = isAnyCapExceeded
    ? 100
    : Math.min(99, Math.max(0, rawMaxFillPct));

  const circuitBreakerReasons = getCircuitBreakerReasons(
    input,
    dateEval,
    region,
    {
      effectiveTier: tier,
      effectiveVolumeCapM3,
      maxBulkyInstant,
      maxBoxesInstant,
      roomCount,
      bulkyItemCount,
      totalBoxCount,
    }
  );
  const isCircuitBreaker = circuitBreakerReasons.length > 0;

  const boxesAndSmallFee = roundHalfUp(
    largeBoxCount * INVENTORY_PRICING_V21.largeBoxGbp +
      mediumBoxCount * INVENTORY_PRICING_V21.mediumBoxGbp +
      smallBoxOrItemCount * INVENTORY_PRICING_V21.smallBoxOrItemGbp,
    2
  );

  let baseRate = 0;
  let includedBulkyItems = 0;
  let extraBulkyCount = 0;
  let extraBulkyFee = 0;
  let minimumFloorAdjustment = 0;
  let step1Total = 0;

  if (!prop?.circuitBreaker) {
    if (pricingMode === "manual") {
      baseRate = tier.manualCalloutBase;
      includedBulkyItems = 0;
      extraBulkyCount = bulkyItemCount;
      extraBulkyFee = roundHalfUp(
        bulkyItemCount * INVENTORY_PRICING_V21.bulkyItemGbp,
        2
      );
      const rawStep1 = roundHalfUp(baseRate + extraBulkyFee + boxesAndSmallFee, 2);
      step1Total = Math.max(
        INVENTORY_PRICING_V21.manualMinimumFloorGbp,
        rawStep1
      );
      minimumFloorAdjustment = roundHalfUp(step1Total - rawStep1, 2);
    } else {
      baseRate = tier.baseRate;
      includedBulkyItems = tier.includedBulkyItems;
      extraBulkyCount = Math.max(0, bulkyItemCount - includedBulkyItems);
      extraBulkyFee = roundHalfUp(
        extraBulkyCount * INVENTORY_PRICING_V21.bulkyItemGbp,
        2
      );
      step1Total = roundHalfUp(baseRate + extraBulkyFee + boxesAndSmallFee, 2);
    }
  }

  const commissionRate = prop?.circuitBreaker ? 0.15 : tier.commissionRate;
  const depositPercent = Math.round(commissionRate * 100);
  const balancePercent = 100 - depositPercent;

  const extraVanFee = prop?.circuitBreaker
    ? 0
    : roundHalfUp(extraVans * EXTRA_VAN_PRICING.feePerExtraVanGbp, 2);

  const distanceFee = prop?.circuitBreaker
    ? 0
    : calculateDistanceFee(input.distanceMiles, effectiveTierId, extraVans);

  const pickupAccessFee = getAccessSurcharge(
    input.pickupAccess,
    input.pickupLongCarry,
    effectiveTierId
  );
  const dropoffAccessFee = getAccessSurcharge(
    input.dropoffAccess,
    input.dropoffLongCarry,
    effectiveTierId
  );
  const accessSurchargesTotal = roundHalfUp(pickupAccessFee + dropoffAccessFee, 2);

  const resolvedPackageTier: PackageTierId =
    input.packageTier === "premium" || input.fullPacking ? "premium" : "standard";

  const packingFee = resolvedPackageTier === "premium" ? tier.packingFee : 0;
  const packageAddonFee = packingFee;

  const clampedDismantle = Math.min(
    EXTRAS_PRICING.dismantleMaxItems,
    Math.max(
      EXTRAS_PRICING.dismantleMinItems,
      Math.round(input.dismantleCount || 0)
    )
  );
  const dismantleFee = roundHalfUp(
    clampedDismantle * EXTRAS_PRICING.dismantlePerItemGbp,
    2
  );
  const extrasTotal = roundHalfUp(packingFee + dismantleFee, 2);

  const subtotal = roundHalfUp(
    step1Total + extraVanFee + distanceFee + accessSurchargesTotal + extrasTotal,
    2
  );

  const regionalMultiplier = region.multiplier;
  const peakMultiplier = dateEval.multiplier;

  const afterRegion = roundHalfUp(subtotal * regionalMultiplier, 2);
  const regionalAdjustment = roundHalfUp(afterRegion - subtotal, 2);
  const totalQuote = roundHalfUp(
    subtotal * regionalMultiplier * peakMultiplier,
    2
  );
  const peakAdjustment = roundHalfUp(totalQuote - afterRegion, 2);

  const depositDueNow = roundHalfUp(totalQuote * commissionRate, 2);
  const balanceDue = roundHalfUp(totalQuote - depositDueNow, 2);
  const depositPence = Math.round(depositDueNow * 100);

  const routingChannel: RoutingChannel = isCircuitBreaker
    ? "custom_circuit_breaker"
    : "instant_stripe";
  const isInstantStripeEligible = !isCircuitBreaker;
  const pplFeePerBuyerGbp = 0;

  const vehicleAllocation = resolveVehicleAllocation(tier, extraVans);

  return {
    pricingMode,
    effectiveTierId,
    routingChannel,
    isInstantStripeEligible,
    pplFeePerBuyerGbp,
    isCircuitBreaker,
    circuitBreakerReasons,
    regionId: region.regionId,
    regionLabel: region.label,
    regionalMultiplier,
    regionalAdjustment,
    effectiveVolumeM3,
    volumeCapM3: effectiveVolumeCapM3,
    vehicleLabel: vehicleAllocation.vehicleLabel,
    vanCapacityM3: effectiveVolumeCapM3,
    vanFillPercent,
    vanSizeSlug: vehicleAllocation.vanSizeSlug,
    helpersSlug: vehicleAllocation.helpersSlug,
    extraVans,
    extraVanFee,
    maxBulkyInstant,
    maxBoxesInstant,
    commissionRate,
    depositPercent,
    balancePercent,
    isUrgentUnder48h: dateEval.isUrgentUnder48h,
    roomCount,
    roomServiceFee: 0,
    bulkyItemCount,
    includedBulkyItems,
    extraBulkyCount,
    extraBulkyFee,
    largeBoxCount,
    mediumBoxCount,
    smallBoxOrItemCount,
    totalBoxCount,
    boxesAndSmallFee,
    minimumFloorAdjustment,
    step1Total,
    baseRate,
    distanceFee,
    congestionFee: 0,
    pickupAccessFee,
    dropoffAccessFee,
    accessSurchargesTotal,
    packageTier: resolvedPackageTier,
    packageAddonFee,
    packingFee,
    dismantleFee,
    extrasTotal,
    subtotal,
    peakMultiplier,
    peakReason: dateEval.reason,
    peakAdjustment,
    midweekSavingsGbp: 0,
    totalQuote,
    depositDueNow,
    balanceDue,
    depositPence,
  };
}

export function formatGbp(amount: number): string {
  const rounded = roundHalfUp(amount, 2);
  const isWhole = Math.abs(rounded - Math.round(rounded)) < 0.001;
  return `£${rounded.toLocaleString("en-GB", {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
