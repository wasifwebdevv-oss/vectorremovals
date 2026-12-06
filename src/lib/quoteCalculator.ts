import {
  ACCESS_LEVEL_OPTIONS,
  ALLOWED_PICKUP_PREFIXES,
  DEFAULT_VOLUME_BY_PROPERTY_SIZE,
  DISTANCE_PRICING,
  EXTRAS_PRICING,
  LONG_CARRY_SURCHARGE_GBP,
  PEAK_MULTIPLIERS,
  PRICING_TIERS,
  PROPERTY_OPTIONS,
  REGIONAL_MULTIPLIERS,
  type AccessLevelId,
  type InstantTierId,
  type PackageTierId,
  type PricingTierConfig,
  type PropertySizeId,
} from "@/config/quotePricing";

export interface QuoteFunnelInput {
  fromPostcode: string;
  toPostcode: string;
  distanceMiles: number;
  propertySize: PropertySizeId;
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
  isLastDayOfMonth: boolean;
  daysFromToday: number | null;
}

export interface QuoteCalculationResult {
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

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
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
  if (propertySize === "studio-1bed" || propertySize === "2bed" || propertySize === "3bed") {
    return PRICING_TIERS[propertySize as InstantTierId];
  }
  // Fallback reference tier for custom/circuit-breaker sizes
  return PRICING_TIERS["3bed"];
}

export function calculateDistanceFee(
  distanceMiles: number,
  propertySize: PropertySizeId = "2bed"
): number {
  const miles = Math.max(0, Number.isFinite(distanceMiles) ? distanceMiles : 0);
  if (miles <= DISTANCE_PRICING.includedMiles) {
    return 0;
  }

  const tier = getTierConfig(propertySize);
  const extraMiles = miles - DISTANCE_PRICING.includedMiles;
  const rate =
    miles <= DISTANCE_PRICING.midTierMaxMiles
      ? tier.distance16To50
      : tier.distance51To150;

  return roundCurrency(extraMiles * rate);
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
    reason: "Standard Rate (Mon–Thu / Sun) (×1.00)",
    isShortNotice: false,
    isUrgentUnder48h: false,
    isPeakDay: false,
    isMidweekSaver: false,
    isFriday: false,
    isSaturday: false,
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
  const isFriday = dayOfWeek === 5;
  const isSaturday = dayOfWeek === 6;
  const lastDayOfMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const isLastDayOfMonth = day === lastDayOfMonth;

  const isPeakDay = isFriday || isSaturday || isLastDayOfMonth;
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

  // CRITICAL: Max multiplier cap — never multiply peakDay (1.15) × shortNotice (1.20)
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
      isLastDayOfMonth,
      daysFromToday,
    };
  }

  if (isPeakDay) {
    const labels: string[] = [];
    if (isFriday) labels.push("Friday");
    if (isSaturday) labels.push("Saturday");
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
      isLastDayOfMonth,
      daysFromToday,
    };
  }

  return {
    multiplier: PEAK_MULTIPLIERS.standard,
    dayMultiplier,
    noticeMultiplier,
    reason: "Standard Rate (Mon–Thu / Sun) (×1.00)",
    isShortNotice: false,
    isUrgentUnder48h: false,
    isPeakDay: false,
    isMidweekSaver: false,
    isFriday: false,
    isSaturday: false,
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
  region: RegionalPricingResolution
): string[] {
  const reasons: string[] = [];

  if (region.prefix && !region.isInstantEligible) {
    reasons.push(
      `Pickup postcode (${region.prefix}) is outside our instant Central Belt Scotland & Greater London booking areas — we can dispatch via our Nationwide Partner Network.`
    );
  }

  if (input.distanceMiles > DISTANCE_PRICING.circuitBreakerOverMiles) {
    reasons.push(
      `Distance (${input.distanceMiles} miles) exceeds our ${DISTANCE_PRICING.circuitBreakerOverMiles}-mile instant online limit (Long-Distance Custom Quote).`
    );
  }

  const prop = PROPERTY_OPTIONS.find((p) => p.id === input.propertySize);
  if (prop?.circuitBreaker) {
    reasons.push(
      `${prop.label} moves require a Large Move Video Survey & bespoke crew quote.`
    );
  } else {
    const tier = getTierConfig(input.propertySize);
    const vol = input.totalVolumeM3 ?? 0;
    if (vol > tier.volumeCapM3) {
      reasons.push(
        `Listed inventory (${vol} m³) exceeds the ${tier.volumeCapM3} m³ volume cap for ${tier.label} — requires a quick 2-min WhatsApp video walkthrough.`
      );
    }

    if (
      input.hasOverloadSpaces &&
      (input.propertySize === "2bed" || input.propertySize === "3bed")
    ) {
      reasons.push(
        `Full loft, garage, or shed contents on a ${tier.label} move require a quick 2-min WhatsApp video walkthrough.`
      );
    }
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
  const prop = PROPERTY_OPTIONS.find((p) => p.id === input.propertySize);
  const tier = getTierConfig(input.propertySize);
  const region = resolveRegionalPricing(input.fromPostcode);
  const dateEval = evaluateMoveDateMultiplier(input.moveDate, referenceNow);

  const fallbackVol = DEFAULT_VOLUME_BY_PROPERTY_SIZE[input.propertySize] ?? 16;
  const effectiveVolumeM3 =
    input.totalVolumeM3 && input.totalVolumeM3 > 0
      ? roundCurrency(input.totalVolumeM3)
      : fallbackVol;

  const vanFillPercent = Math.min(
    100,
    Math.round((effectiveVolumeM3 / tier.volumeCapM3) * 100)
  );

  const circuitBreakerReasons = getCircuitBreakerReasons(
    input,
    dateEval,
    region
  );

  const baseRate = prop?.circuitBreaker ? 0 : tier.baseRate;
  const commissionRate = prop?.circuitBreaker ? 0.15 : tier.commissionRate;
  const depositPercent = Math.round(commissionRate * 100);
  const balancePercent = 100 - depositPercent;

  const distanceFee = prop?.circuitBreaker
    ? 0
    : calculateDistanceFee(input.distanceMiles, input.propertySize);

  const pickupAccessFee = getAccessSurcharge(
    input.pickupAccess,
    input.pickupLongCarry,
    input.propertySize
  );
  const dropoffAccessFee = getAccessSurcharge(
    input.dropoffAccess,
    input.dropoffLongCarry,
    input.propertySize
  );
  const accessSurchargesTotal = roundCurrency(pickupAccessFee + dropoffAccessFee);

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
  const dismantleFee = roundCurrency(
    clampedDismantle * EXTRAS_PRICING.dismantlePerItemGbp
  );
  const extrasTotal = roundCurrency(packingFee + dismantleFee);

  const subtotal = roundCurrency(
    baseRate + distanceFee + accessSurchargesTotal + extrasTotal
  );

  const regionalMultiplier = region.multiplier;
  const peakMultiplier = dateEval.multiplier;

  const afterRegion = roundCurrency(subtotal * regionalMultiplier);
  const regionalAdjustment = roundCurrency(afterRegion - subtotal);
  const totalQuote = roundCurrency(
    subtotal * regionalMultiplier * peakMultiplier
  );
  const peakAdjustment = roundCurrency(totalQuote - afterRegion);

  const depositDueNow = roundCurrency(totalQuote * commissionRate);
  const balanceDue = roundCurrency(totalQuote - depositDueNow);
  const depositPence = Math.round(depositDueNow * 100);

  return {
    isCircuitBreaker: circuitBreakerReasons.length > 0,
    circuitBreakerReasons,
    regionId: region.regionId,
    regionLabel: region.label,
    regionalMultiplier,
    regionalAdjustment,
    effectiveVolumeM3,
    volumeCapM3: tier.volumeCapM3,
    vehicleLabel: tier.vehicleLabel,
    vanCapacityM3: tier.volumeCapM3,
    vanFillPercent,
    vanSizeSlug: tier.vanSizeSlug,
    helpersSlug: tier.helpersSlug,
    commissionRate,
    depositPercent,
    balancePercent,
    isUrgentUnder48h: dateEval.isUrgentUnder48h,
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
  const rounded = roundCurrency(amount);
  const isWhole = Math.abs(rounded - Math.round(rounded)) < 0.001;
  return `£${rounded.toLocaleString("en-GB", {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
