import {
  INVENTORY_CATALOG_BY_ID,
  type CustomInventoryEntry,
  type InventoryEntry,
} from "@/config/inventoryCatalog";
import { EXTRA_VAN_PRICING, PRICING_TIERS } from "@/config/quotePricing";

export const PIPELINE_STATUSES = [
  "NEW",
  "PRICE_CHECKED",
  "CONTACTED",
  "QUOTED",
  "BOOKED",
  "COMPLETED",
  "LOST",
] as const;

export type PipelineStatus = (typeof PIPELINE_STATUSES)[number];

export interface ParsedInventoryRoom {
  roomId: string;
  label: string;
  totalItems: number;
  items: Array<{
    key: string;
    name: string;
    qty: number;
    volumeM3: number;
  }>;
}

export interface QuoteLeadRecord {
  id: string;
  referenceCode: string;
  createdAt: string;
  updatedAt: string;
  status: string;
  internalNotes: string | null;
  fullName: string;
  phone: string;
  email: string;
  moveDate: string;
  preferredTime: string;
  fromAddress: string;
  fromPostcode: string;
  fromFloor: string;
  fromLift: string;
  toAddress: string;
  toPostcode: string;
  toFloor: string;
  toLift: string;
  moveType: string;
  pickupPropertyType: string | null;
  dropoffPropertyType: string | null;
  vanSize: string;
  vehicleLabel: string | null;
  helpers: string;
  largeItems: string | null;
  approxBoxes: number | null;
  inventoryItemCount: number;
  inventoryVolumeM3: number | null;
  inventoryJson: string | null;
  needsStorage: boolean;
  needsPacking: boolean;
  specialInstructions: string | null;
  estimatedMinGbp: number | null;
  estimatedMaxGbp: number | null;
  distanceMiles: number | null;
  pickupLongCarry: boolean;
  dropoffLongCarry: boolean;
  dismantleCount: number;
  hasSpecialtyItems: boolean;
  isCustomQuote: boolean;
  circuitBreakerReasons: string | null;
  packageTier: string;
  congestionFeeGbp: number;
  midweekSavingsGbp: number;
  regionalMultiplier?: number;
  depositRate?: number;
  needsClearanceCrossSell?: boolean;
  peakMultiplier: number | null;
  peakReason: string | null;
  totalQuoteGbp: number | null;
  depositDueGbp: number | null;
  balanceDueGbp: number | null;
  paymentStatus: string;
  paymentMethod?: string | null;
  balancePaidAt?: string | null;
  stripeSessionId: string | null;
  assignedDriver?: string | null;
  assignedVan?: string | null;
  checklistJson?: string | null;
  lostReason?: string | null;
  hasOverloadSpaces?: boolean;
  marketingOptIn: boolean;
  unsubscribedAt: string | null;
  lastEmailedAt: string | null;
  hasUnreadReply?: boolean;
  lastRepliedAt?: string | null;
  followUpDate: string | null;
  gclid: string | null;
  utmSource: string | null;
  utmCampaign: string | null;
  landingPage: string | null;
}

export interface CallbackLeadRecord {
  id: string;
  createdAt: string;
  status: string;
  name: string;
  phone: string;
  email: string | null;
  topic: string;
  message: string | null;
  gclid: string | null;
  utmCampaign: string | null;
}

export interface EmailTemplateRecord {
  id: string;
  slug: string;
  name: string;
  category: string;
  subject: string;
  bodyText: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EmailLogRecord {
  id: string;
  createdAt: string;
  leadId: string | null;
  referenceCode: string | null;
  toEmail: string;
  toName: string | null;
  templateSlug: string | null;
  subject: string;
  bodyPreview: string;
  direction?: string;
  status: string;
  campaignName: string | null;
  paymentLinkUrl: string | null;
  errorMessage: string | null;
}

export interface PromoCodeRecord {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  minOrderGbp: number;
  maxUses: number | null;
  timesUsed: number;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface AdminStats {
  totalQuotes: number;
  newQuotes: number;
  bookedQuotes: number;
  googleAdsLeads: number;
  totalCallbacks: number;
}

export interface AnalyticsPayload {
  summary: {
    totalLeads: number;
    bookedCount: number;
    conversionRatePct: number;
    confirmedRevenueGbp: number;
    depositsCollectedGbp: number;
    avgVolumeM3: number;
    emailsSentTotal: number;
  };
  pipeline: Array<{
    stage: string;
    count: number;
    totalValueGbp: number;
  }>;
  sourceBreakdown: Array<{
    source: string;
    leads: number;
    booked: number;
    revenueGbp: number;
  }>;
  packageCounts: {
    standard: number;
    plus: number;
    premium: number;
  };
  hotQueue: {
    uncontactedNew: number;
    unpaidQuoted: number;
    customPending: number;
    recentlyCreated24h: number;
  };
  calendar: Array<{
    id: string;
    referenceCode: string;
    moveDate: string;
    preferredTime: string;
    fullName: string;
    fromPostcode: string;
    toPostcode: string;
    vehicleLabel: string;
    status: string;
    paymentStatus: string;
    totalQuoteGbp: number;
  }>;
}

export interface MoveChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export const DEFAULT_MOVE_CHECKLIST_LABELS: string[] = [
  "Confirm parking permit / loading bay",
  "Deliver packing boxes & materials",
  "Send 48h crew ETA & balance reminder",
  "Confirm move-day balance cleared",
];

export const STAGE_LABELS: Record<PipelineStatus, string> = {
  NEW: "New Enquiry",
  PRICE_CHECKED: "Price Checked (Missed)",
  CONTACTED: "Spoken / Replied",
  QUOTED: "Quote Sent",
  BOOKED: "Booked & Confirmed",
  COMPLETED: "Move Completed",
  LOST: "Did Not Book",
};

export function formatStageLabel(status: string): string {
  return STAGE_LABELS[status as PipelineStatus] || status;
}

export function formatEmailStatusLabel(status: string, direction?: string): string {
  if (direction === "INBOUND" || status === "RECEIVED") return "Customer Replied";
  if (direction === "NOTE" || status === "LOGGED") return "Call / WhatsApp Note";
  switch (status) {
    case "SENT":
      return "Delivered ✓";
    case "LOGGED_DEV":
      return "Test Mode (Not Sent Live)";
    case "FAILED":
      return "Could Not Send";
    case "SKIPPED_UNSUBSCRIBED":
      return "Skipped (Opted Out)";
    default:
      return status;
  }
}

export function hydrateLeadInventoryState(inventoryJson: string | null): {
  inventory: Record<string, InventoryEntry>;
  customItems: CustomInventoryEntry[];
} {
  const inventory: Record<string, InventoryEntry> = {};
  const customItems: CustomInventoryEntry[] = [];
  const rooms = parseLeadInventoryGroups(inventoryJson);

  for (const room of rooms) {
    for (const item of room.items) {
      const cat = INVENTORY_CATALOG_BY_ID[item.key];
      if (cat && room.roomId !== "custom") {
        inventory[cat.id] = { itemId: cat.id, qty: item.qty };
      } else {
        const unitVol = Math.max(0.05, (item.volumeM3 || 0.25) / Math.max(1, item.qty));
        const sideCm = Math.round(Math.cbrt(unitVol * 1_000_000));
        customItems.push({
          id: item.key || `custom_${customItems.length}_${Date.now()}`,
          name: item.name,
          qty: item.qty,
          lengthCm: sideCm,
          widthCm: sideCm,
          heightCm: sideCm,
          weightKg: 25,
        });
      }
    }
  }

  return { inventory, customItems };
}

export const LOST_REASONS = [
  "Price too high",
  "Booked competitor",
  "Property chain delayed",
  "Moved dates / postponed",
  "No response",
  "Other",
] as const;

export function formatAccessLabel(floor: string, longCarry: boolean): string {
  const base =
    floor === "ground-or-lift"
      ? "Ground / Lift"
      : floor === "stairs-1-2"
      ? "1st–2nd Flr (No Lift)"
      : floor === "stairs-3-plus"
      ? "3rd+ Flr (No Lift)"
      : floor || "Ground / Lift";
  return longCarry ? `${base} • Long Carry` : base;
}

export function formatPaymentBadge(paymentStatus: string): {
  label: string;
  variant: "green" | "orange" | "purple" | "slate";
} {
  switch (paymentStatus) {
    case "PRE_AUTHORIZED":
      return { label: "Legacy Card Hold", variant: "purple" };
    case "SIMULATED_PAID":
      return { label: "Test Deposit Paid", variant: "purple" };
    case "PAID":
      return { label: "Deposit Paid", variant: "green" };
    case "BALANCE_PAID":
      return { label: "Paid in Full", variant: "green" };
    case "REFUNDED":
      return { label: "Deposit Refunded", variant: "orange" };
    case "CUSTOM_PENDING":
      return { label: "Needs Manual Price", variant: "orange" };
    default:
      return { label: "Not Paid Yet", variant: "slate" };
  }
}

export function formatPackageLabel(packageTier: string): string {
  if (packageTier === "premium") return "Full Pack";
  if (packageTier === "plus") return "Fragile Plus";
  return "Standard";
}

export function formatShortMoveDate(moveDate: string): string {
  if (!moveDate || !/^\d{4}-\d{2}-\d{2}$/.test(moveDate)) {
    return moveDate || "TBC";
  }
  const parsed = new Date(`${moveDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return moveDate;
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  });
}

export function parseChecklist(
  checklistJson: string | null | undefined,
  defaultLabels: string[] = DEFAULT_MOVE_CHECKLIST_LABELS
): MoveChecklistItem[] {
  if (checklistJson) {
    try {
      const parsed = JSON.parse(checklistJson) as unknown;
      if (Array.isArray(parsed)) {
        const cleaned = parsed
          .filter(
            (item): item is MoveChecklistItem =>
              Boolean(item) &&
              typeof item === "object" &&
              typeof (item as MoveChecklistItem).label === "string"
          )
          .map((item, idx) => ({
            id:
              typeof item.id === "string" && item.id
                ? item.id
                : `chk_${idx}_${item.label.slice(0, 8)}`,
            label: item.label,
            done: Boolean(item.done),
          }));
        if (cleaned.length > 0) return cleaned;
      }
    } catch {
      // fall through to defaults
    }
  }
  return defaultLabels.map((label, idx) => ({
    id: `default_${idx + 1}`,
    label,
    done: false,
  }));
}

export function getLeadDisplayValueGbp(lead: QuoteLeadRecord): number | null {
  return lead.totalQuoteGbp ?? lead.estimatedMaxGbp ?? lead.estimatedMinGbp ?? null;
}

export function parseLeadInventoryGroups(
  inventoryJson: string | null
): ParsedInventoryRoom[] {
  if (!inventoryJson) return [];
  try {
    const parsed = JSON.parse(inventoryJson) as ParsedInventoryRoom[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const DISPATCH_VAN_OPTIONS = [
  { id: "auto", label: "Auto (From Move Size)", vehicleLabel: null, capacityM3: null },
  { id: "vans-1", label: "1 Luton Van (15 m³ usable)", vehicleLabel: "1 Luton Van (3.5t)", capacityM3: 15 },
  { id: "vans-1-maxi", label: "1 Maxi Luton Van (18 m³ usable)", vehicleLabel: "1 Luton / Maxi Van", capacityM3: 18 },
  { id: "vans-2", label: "2 Luton Vans (30 m³ usable)", vehicleLabel: "2 Luton Vans (3.5t)", capacityM3: 30 },
  { id: "vans-3", label: "3 Luton Vans (45 m³ usable)", vehicleLabel: "3 Luton Vans (3.5t)", capacityM3: 45 },
  { id: "vans-4", label: "4 Luton Vans (60 m³ usable)", vehicleLabel: "4 Luton Vans (3.5t)", capacityM3: 60 },
  { id: "vans-5", label: "5 Luton Vans (75 m³ usable)", vehicleLabel: "5 Luton Vans (3.5t)", capacityM3: 75 },
  { id: "vans-6", label: "6 Luton Vans (90 m³ usable)", vehicleLabel: "6 Luton Vans (3.5t)", capacityM3: 90 },
  { id: "lorry-7.5t", label: "1× 7.5t Lorry (30 m³ usable)", vehicleLabel: "1× 7.5t Removal Lorry", capacityM3: 30 },
  { id: "lorry-7.5t-x2", label: "2× 7.5t Lorries (60 m³ usable)", vehicleLabel: "2× 7.5t Removal Lorries", capacityM3: 60 },
] as const;

export type DispatchVanOptionId = (typeof DISPATCH_VAN_OPTIONS)[number]["id"];

export function resolveDispatchVanOptionId(
  vanSize: string | null | undefined
): DispatchVanOptionId {
  const matched = DISPATCH_VAN_OPTIONS.find(
    (opt) => opt.id !== "auto" && opt.id === vanSize
  );
  return matched ? matched.id : "auto";
}

export interface VanCapacityStatus {
  capacityM3: number | null;
  vanSummary: string;
  isManualVanOverride: boolean;
  vol: number;
  fillPercent: number | null;
  remainingM3: number | null;
  overByM3: number;
  isOverloaded: boolean;
  isNearFull: boolean;
  recommendedLutonVans: number;
  suggestedUpgrade: { moveType: "2bed" | "3bed" | "4bed-plus"; label: string } | null;
  suggestedVanOption: { id: DispatchVanOptionId; label: string } | null;
}

export function getNextManualVanOption(
  vanOptionId: DispatchVanOptionId
): { id: DispatchVanOptionId; label: string } | null {
  switch (vanOptionId) {
    case "vans-1":
    case "vans-1-maxi":
      return { id: "vans-2", label: "Add Another Van → 2 Luton Vans (30 m³)" };
    case "vans-2":
      return { id: "vans-3", label: "Add Another Van → 3 Luton Vans (45 m³)" };
    case "vans-3":
      return { id: "vans-4", label: "Add Another Van → 4 Luton Vans (60 m³)" };
    case "vans-4":
      return { id: "vans-5", label: "Add Another Van → 5 Luton Vans (75 m³)" };
    case "vans-5":
      return { id: "vans-6", label: "Add Another Van → 6 Luton Vans (90 m³)" };
    case "lorry-7.5t":
      return { id: "lorry-7.5t-x2", label: "Add Another Lorry → 2× 7.5t Lorries (60 m³)" };
    default:
      return null;
  }
}

export function deriveExtraVansFromDispatchOption(
  vanOption: DispatchVanOptionId | string | null | undefined,
  moveType: string | null | undefined
): number {
  if (
    !vanOption ||
    vanOption === "auto" ||
    moveType === "4bed-plus" ||
    moveType === "commercial"
  ) {
    return 0;
  }

  const vanCountMap: Record<string, number> = {
    "vans-1": 1,
    "vans-1-maxi": 1,
    "vans-2": 2,
    "lorry-7.5t": 2,
    "vans-3": 3,
    "vans-4": 4,
    "lorry-7.5t-x2": 4,
    "vans-5": 5,
    "vans-6": 6,
  };

  const selectedVans = vanCountMap[vanOption] ?? 1;
  const baseVans = moveType === "3bed" ? 2 : 1;
  return Math.max(
    0,
    Math.min(EXTRA_VAN_PRICING.maxExtraVans, selectedVans - baseVans)
  );
}

export function getVanCapacityStatus(
  moveType: string | null | undefined,
  volumeM3: number | null | undefined,
  vanSizeOverride?: string | null | undefined
): VanCapacityStatus {
  let capacityM3: number | null = PRICING_TIERS["2bed"].volumeCapM3;
  let vanSummary = "Luton / Maxi Van";
  let isManualVanOverride = false;

  const manualOpt = DISPATCH_VAN_OPTIONS.find(
    (opt) => opt.id !== "auto" && opt.id === vanSizeOverride
  );

  if (manualOpt && manualOpt.capacityM3 !== null && manualOpt.vehicleLabel) {
    const extraVans = deriveExtraVansFromDispatchOption(manualOpt.id, moveType);
    const tierCapWithExtras =
      moveType === "studio-1bed" || moveType === "2bed" || moveType === "3bed"
        ? PRICING_TIERS[moveType].volumeCapM3 +
          extraVans * EXTRA_VAN_PRICING.capacityM3PerExtraVan
        : manualOpt.capacityM3;
    capacityM3 =
      extraVans > 0
        ? Math.max(manualOpt.capacityM3, tierCapWithExtras)
        : manualOpt.capacityM3;
    vanSummary = manualOpt.vehicleLabel;
    isManualVanOverride = true;
  } else if (moveType === "studio-1bed") {
    capacityM3 = PRICING_TIERS["studio-1bed"].volumeCapM3;
    vanSummary = "1 Luton Van (3.5t)";
  } else if (moveType === "2bed") {
    capacityM3 = PRICING_TIERS["2bed"].volumeCapM3;
    vanSummary = "Luton / Maxi Van";
  } else if (moveType === "3bed") {
    capacityM3 = PRICING_TIERS["3bed"].volumeCapM3;
    vanSummary = "2 Lutons or 7.5t Lorry";
  } else if (moveType === "4bed-plus" || moveType === "commercial") {
    capacityM3 = null;
    vanSummary = "Custom Multi-Van / 7.5t+ Lorry";
  }

  const vol = Math.max(0, Math.round((volumeM3 ?? 0) * 10) / 10);
  const fillPercent = capacityM3 ? Math.round((vol / capacityM3) * 100) : null;
  const remainingM3 = capacityM3
    ? Math.round((capacityM3 - vol) * 10) / 10
    : null;
  const overByM3 =
    capacityM3 && vol > capacityM3
      ? Math.round((vol - capacityM3) * 10) / 10
      : 0;
  const isOverloaded = capacityM3 !== null && vol > capacityM3;
  const isNearFull =
    capacityM3 !== null && !isOverloaded && (fillPercent ?? 0) >= 85;
  const recommendedLutonVans = Math.max(1, Math.ceil(vol / 15));

  let suggestedUpgrade: VanCapacityStatus["suggestedUpgrade"] = null;
  if (isOverloaded && !isManualVanOverride) {
    if (vol <= PRICING_TIERS["2bed"].volumeCapM3 && moveType === "studio-1bed") {
      suggestedUpgrade = {
        moveType: "2bed",
        label: "Upgrade to 2-Bed / Maxi Luton Van (up to 18 m³)",
      };
    } else if (
      vol <= PRICING_TIERS["3bed"].volumeCapM3 &&
      (moveType === "studio-1bed" || moveType === "2bed")
    ) {
      suggestedUpgrade = {
        moveType: "3bed",
        label: "Upgrade to 3-Bed / 2 Lutons or 7.5t Lorry (up to 30 m³)",
      };
    } else {
      suggestedUpgrade = {
        moveType: "4bed-plus",
        label: `Switch to Multi-Van Custom Move (${recommendedLutonVans} Lutons needed)`,
      };
    }
  }

  let suggestedVanOption: VanCapacityStatus["suggestedVanOption"] = null;
  if (isOverloaded) {
    const fittingOpt = DISPATCH_VAN_OPTIONS.find(
      (opt) => opt.id !== "auto" && opt.capacityM3 !== null && opt.capacityM3 >= vol
    );
    if (fittingOpt && fittingOpt.capacityM3 !== null) {
      suggestedVanOption = {
        id: fittingOpt.id,
        label: `Set Vans to ${fittingOpt.label}`,
      };
    } else if (isManualVanOverride && manualOpt) {
      suggestedVanOption = getNextManualVanOption(manualOpt.id);
    }
  }

  return {
    capacityM3,
    vanSummary,
    isManualVanOverride,
    vol,
    fillPercent,
    remainingM3,
    overByM3,
    isOverloaded,
    isNearFull,
    recommendedLutonVans,
    suggestedUpgrade,
    suggestedVanOption,
  };
}

export function getNextVanUpgradeOption(moveType: string | null | undefined): {
  moveType: "2bed" | "3bed" | "4bed-plus";
  label: string;
} | null {
  if (moveType === "studio-1bed") {
    return {
      moveType: "2bed",
      label: "Upgrade Van to 2-Bed / Maxi Luton (18 m³)",
    };
  }
  if (moveType === "2bed") {
    return {
      moveType: "3bed",
      label: "Upgrade Van to 3-Bed / 2 Lutons or 7.5t (30 m³)",
    };
  }
  if (moveType === "3bed") {
    return {
      moveType: "4bed-plus",
      label: "Switch to Multi-Van / Custom Fleet (30+ m³)",
    };
  }
  return null;
}
