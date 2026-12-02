import {
  ACCESS_LEVEL_OPTIONS,
  ALLOWED_PICKUP_PREFIXES,
  DEPOSIT_RATE,
  DISTANCE_PRICING,
  EXTRAS_PRICING,
  LONG_CARRY_SURCHARGE_GBP,
  PEAK_MULTIPLIERS,
  PROPERTY_OPTIONS,
  type AccessLevelId,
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
  moveDate: string; // YYYY-MM-DD
}

export interface MoveDateEvaluation {
  multiplier: number;
  reason: string;
  isShortNotice: boolean;
  isPeakDay: boolean;
  isFriday: boolean;
  isSaturday: boolean;
  isLastDayOfMonth: boolean;
  daysFromToday: number | null;
}

export interface QuoteCalculationResult {
  isCircuitBreaker: boolean;
  circuitBreakerReasons: string[];
  baseRate: number;
  distanceFee: number;
  pickupAccessFee: number;
  dropoffAccessFee: number;
  accessSurchargesTotal: number;
  packingFee: number;
  dismantleFee: number;
  extrasTotal: number;
  subtotal: number;
  peakMultiplier: number;
  peakReason: string;
  peakAdjustment: number;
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

export function calculateDistanceFee(distanceMiles: number): number {
  const miles = Math.max(0, Number.isFinite(distanceMiles) ? distanceMiles : 0);
  if (miles <= DISTANCE_PRICING.includedMiles) {
    return 0;
  }

  const extraMiles = miles - DISTANCE_PRICING.includedMiles;
  const rate =
    miles <= DISTANCE_PRICING.midTierMaxMiles
      ? DISTANCE_PRICING.midTierRatePerMileOverIncluded
      : DISTANCE_PRICING.longTierRatePerMileOverIncluded;

  return roundCurrency(extraMiles * rate);
}

export function evaluateMoveDateMultiplier(
  moveDateIso: string,
  referenceNow: Date = new Date()
): MoveDateEvaluation {
  const fallback: MoveDateEvaluation = {
    multiplier: PEAK_MULTIPLIERS.standard,
    reason: "Standard Rate (Mon–Thu)",
    isShortNotice: false,
    isPeakDay: false,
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
  const month = Number(mStr); // 1–12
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

  const dayOfWeek = moveUtc.getUTCDay(); // 0 = Sun, 5 = Fri, 6 = Sat
  const isFriday = dayOfWeek === 5;
  const isSaturday = dayOfWeek === 6;
  const lastDayOfMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const isLastDayOfMonth = day === lastDayOfMonth;

  const isPeakDay = isFriday || isSaturday || isLastDayOfMonth;
  const isShortNotice =
    daysFromToday >= 0 &&
    daysFromToday < PEAK_MULTIPLIERS.shortNoticeThresholdDays;

  if (isShortNotice) {
    const peakNote = isPeakDay ? " & Peak Date" : "";
    return {
      multiplier: PEAK_MULTIPLIERS.shortNotice,
      reason: `Short Notice (< 7 days)${peakNote} (×${PEAK_MULTIPLIERS.shortNotice.toFixed(2)})`,
      isShortNotice: true,
      isPeakDay,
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
      multiplier: PEAK_MULTIPLIERS.peakDay,
      reason: `${labels.join(" / ")} Peak (×${PEAK_MULTIPLIERS.peakDay.toFixed(2)})`,
      isShortNotice: false,
      isPeakDay: true,
      isFriday,
      isSaturday,
      isLastDayOfMonth,
      daysFromToday,
    };
  }

  return {
    multiplier: PEAK_MULTIPLIERS.standard,
    reason: "Standard Rate (Mon–Thu / Sun) (×1.00)",
    isShortNotice: false,
    isPeakDay: false,
    isFriday: false,
    isSaturday: false,
    isLastDayOfMonth: false,
    daysFromToday,
  };
}

export function getCircuitBreakerReasons(
  input: Pick<
    QuoteFunnelInput,
    "distanceMiles" | "propertySize" | "hasSpecialtyItems"
  >
): string[] {
  const reasons: string[] = [];

  if (input.distanceMiles > DISTANCE_PRICING.circuitBreakerOverMiles) {
    reasons.push(
      `Distance (${input.distanceMiles} miles) exceeds our ${DISTANCE_PRICING.circuitBreakerOverMiles}-mile instant online limit.`
    );
  }

  const prop = PROPERTY_OPTIONS.find((p) => p.id === input.propertySize);
  if (prop?.circuitBreaker) {
    reasons.push(
      `${prop.label} moves require a bespoke crew & multi-van assessment.`
    );
  }

  if (input.hasSpecialtyItems) {
    reasons.push(
      "Specialty or heavy items (piano, safe, or items over 100kg) require specialist handling."
    );
  }

  return reasons;
}

function getAccessSurcharge(level: AccessLevelId, longCarry: boolean): number {
  const levelRate =
    ACCESS_LEVEL_OPTIONS.find((opt) => opt.id === level)?.surcharge ?? 0;
  return levelRate + (longCarry ? LONG_CARRY_SURCHARGE_GBP : 0);
}

export function calculateFunnelQuote(
  input: QuoteFunnelInput,
  referenceNow: Date = new Date()
): QuoteCalculationResult {
  const circuitBreakerReasons = getCircuitBreakerReasons(input);
  const prop = PROPERTY_OPTIONS.find((p) => p.id === input.propertySize);

  const baseRate = prop?.baseRate ?? 0;
  const distanceFee = calculateDistanceFee(input.distanceMiles);
  const pickupAccessFee = getAccessSurcharge(
    input.pickupAccess,
    input.pickupLongCarry
  );
  const dropoffAccessFee = getAccessSurcharge(
    input.dropoffAccess,
    input.dropoffLongCarry
  );
  const accessSurchargesTotal = roundCurrency(
    pickupAccessFee + dropoffAccessFee
  );

  const packingFee = input.fullPacking ? EXTRAS_PRICING.fullPackingGbp : 0;
  const clampedDismantle = Math.min(
    EXTRAS_PRICING.dismantleMaxItems,
    Math.max(EXTRAS_PRICING.dismantleMinItems, Math.round(input.dismantleCount || 0))
  );
  const dismantleFee = roundCurrency(
    clampedDismantle * EXTRAS_PRICING.dismantlePerItemGbp
  );
  const extrasTotal = roundCurrency(packingFee + dismantleFee);

  const subtotal = roundCurrency(
    baseRate + distanceFee + accessSurchargesTotal + extrasTotal
  );

  const dateEval = evaluateMoveDateMultiplier(input.moveDate, referenceNow);
  const peakMultiplier = dateEval.multiplier;
  const totalQuote = roundCurrency(subtotal * peakMultiplier);
  const peakAdjustment = roundCurrency(totalQuote - subtotal);
  const depositDueNow = roundCurrency(totalQuote * DEPOSIT_RATE);
  const balanceDue = roundCurrency(totalQuote - depositDueNow);
  const depositPence = Math.round(depositDueNow * 100);

  return {
    isCircuitBreaker: circuitBreakerReasons.length > 0,
    circuitBreakerReasons,
    baseRate,
    distanceFee,
    pickupAccessFee,
    dropoffAccessFee,
    accessSurchargesTotal,
    packingFee,
    dismantleFee,
    extrasTotal,
    subtotal,
    peakMultiplier,
    peakReason: dateEval.reason,
    peakAdjustment,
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
