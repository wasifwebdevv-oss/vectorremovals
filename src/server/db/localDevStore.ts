import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type {
  CallbackLead,
  EmailLog,
  EmailTemplate,
  PromoCode,
  QuoteLead,
} from "@prisma/client";

const STORE_FILE_PATH = path.resolve(process.cwd(), ".local-dev-store.json");
const BACKUP_FILE_PATH = path.resolve(
  process.cwd(),
  ".local-dev-store.backup.json"
);

interface SerializedQuoteLead
  extends Omit<
    QuoteLead,
    | "createdAt"
    | "updatedAt"
    | "unsubscribedAt"
    | "lastEmailedAt"
    | "lastRepliedAt"
    | "balancePaidAt"
  > {
  createdAt: string;
  updatedAt: string;
  unsubscribedAt: string | null;
  lastEmailedAt: string | null;
  lastRepliedAt?: string | null;
  balancePaidAt?: string | null;
}

interface SerializedCallbackLead extends Omit<CallbackLead, "createdAt"> {
  createdAt: string;
}

interface SerializedEmailTemplate
  extends Omit<EmailTemplate, "createdAt" | "updatedAt"> {
  createdAt: string;
  updatedAt: string;
}

interface SerializedEmailLog extends Omit<EmailLog, "createdAt"> {
  createdAt: string;
}

interface SerializedPromoCode extends Omit<PromoCode, "createdAt"> {
  createdAt: string;
}

interface StoreSnapshot {
  quotes: SerializedQuoteLead[];
  callbacks: SerializedCallbackLead[];
  templates: SerializedEmailTemplate[];
  emailLogs: SerializedEmailLog[];
  promos: SerializedPromoCode[];
  settings?: Record<string, string>;
}

const globalForLocalStore = globalThis as unknown as {
  __vectorLocalDevStore?: StoreSnapshot;
};

function normalizeDatabaseUrl(rawUrl: string | undefined): string {
  const raw = (rawUrl || "").trim();
  const hasDouble = raw.startsWith('"') && raw.endsWith('"') && raw.length >= 2;
  const hasSingle = raw.startsWith("'") && raw.endsWith("'") && raw.length >= 2;
  return hasDouble || hasSingle ? raw.slice(1, -1).trim() : raw;
}

export function isLocalDevJsonStoreEnabled(): boolean {
  if (process.env.NODE_ENV === "production") {
    return false;
  }
  const normalizedUrl = normalizeDatabaseUrl(process.env.DATABASE_URL);
  return !normalizedUrl.startsWith("mysql://");
}

function hydrateQuoteLead(raw: SerializedQuoteLead): QuoteLead {
  return {
    ...raw,
    pickupPropertyType: raw.pickupPropertyType ?? null,
    dropoffPropertyType: raw.dropoffPropertyType ?? null,
    vehicleLabel: raw.vehicleLabel ?? null,
    inventoryItemCount: raw.inventoryItemCount ?? 0,
    inventoryVolumeM3: raw.inventoryVolumeM3 ?? null,
    inventoryJson: raw.inventoryJson ?? null,
    distanceMiles: raw.distanceMiles ?? null,
    pickupLongCarry: raw.pickupLongCarry ?? false,
    dropoffLongCarry: raw.dropoffLongCarry ?? false,
    dismantleCount: raw.dismantleCount ?? 0,
    hasSpecialtyItems: raw.hasSpecialtyItems ?? false,
    isCustomQuote: raw.isCustomQuote ?? false,
    circuitBreakerReasons: raw.circuitBreakerReasons ?? null,
    packageTier: raw.packageTier ?? "standard",
    congestionFeeGbp: raw.congestionFeeGbp ?? 0,
    midweekSavingsGbp: raw.midweekSavingsGbp ?? 0,
    regionalMultiplier: raw.regionalMultiplier ?? 1.0,
    depositRate: raw.depositRate ?? 0.2,
    needsClearanceCrossSell: raw.needsClearanceCrossSell ?? false,
    peakMultiplier: raw.peakMultiplier ?? null,
    peakReason: raw.peakReason ?? null,
    totalQuoteGbp: raw.totalQuoteGbp ?? null,
    depositDueGbp: raw.depositDueGbp ?? null,
    balanceDueGbp: raw.balanceDueGbp ?? null,
    paymentStatus: raw.paymentStatus ?? "UNPAID",
    paymentMethod: raw.paymentMethod ?? null,
    balancePaidAt: raw.balancePaidAt ? new Date(raw.balancePaidAt) : null,
    stripeSessionId: raw.stripeSessionId ?? null,
    assignedDriver: raw.assignedDriver ?? null,
    assignedVan: raw.assignedVan ?? null,
    checklistJson: raw.checklistJson ?? null,
    lostReason: raw.lostReason ?? null,
    hasOverloadSpaces: raw.hasOverloadSpaces ?? false,
    marketingOptIn: raw.marketingOptIn ?? true,
    unsubscribedAt: raw.unsubscribedAt ? new Date(raw.unsubscribedAt) : null,
    lastEmailedAt: raw.lastEmailedAt ? new Date(raw.lastEmailedAt) : null,
    hasUnreadReply: raw.hasUnreadReply ?? false,
    lastRepliedAt: raw.lastRepliedAt ? new Date(raw.lastRepliedAt) : null,
    followUpDate: raw.followUpDate ?? null,
    createdAt: new Date(raw.createdAt),
    updatedAt: new Date(raw.updatedAt),
  };
}

function hydrateCallbackLead(raw: SerializedCallbackLead): CallbackLead {
  return {
    ...raw,
    createdAt: new Date(raw.createdAt),
  };
}

function hydrateEmailTemplate(raw: SerializedEmailTemplate): EmailTemplate {
  return {
    ...raw,
    createdAt: new Date(raw.createdAt),
    updatedAt: new Date(raw.updatedAt),
  };
}

function hydrateEmailLog(raw: SerializedEmailLog): EmailLog {
  return {
    ...raw,
    direction: raw.direction ?? "OUTBOUND",
    createdAt: new Date(raw.createdAt),
  };
}

function hydratePromoCode(raw: SerializedPromoCode): PromoCode {
  return {
    ...raw,
    createdAt: new Date(raw.createdAt),
  };
}

function serializeQuoteLead(lead: QuoteLead): SerializedQuoteLead {
  return {
    ...lead,
    createdAt: lead.createdAt.toISOString(),
    updatedAt: lead.updatedAt.toISOString(),
    unsubscribedAt: lead.unsubscribedAt ? lead.unsubscribedAt.toISOString() : null,
    lastEmailedAt: lead.lastEmailedAt ? lead.lastEmailedAt.toISOString() : null,
    lastRepliedAt: lead.lastRepliedAt ? lead.lastRepliedAt.toISOString() : null,
    balancePaidAt: lead.balancePaidAt ? lead.balancePaidAt.toISOString() : null,
  };
}

function serializeCallbackLead(lead: CallbackLead): SerializedCallbackLead {
  return {
    ...lead,
    createdAt: lead.createdAt.toISOString(),
  };
}

function serializeEmailTemplate(tpl: EmailTemplate): SerializedEmailTemplate {
  return {
    ...tpl,
    createdAt: tpl.createdAt.toISOString(),
    updatedAt: tpl.updatedAt.toISOString(),
  };
}

function serializeEmailLog(log: EmailLog): SerializedEmailLog {
  return {
    ...log,
    createdAt: log.createdAt.toISOString(),
  };
}

function serializePromoCode(promo: PromoCode): SerializedPromoCode {
  return {
    ...promo,
    createdAt: promo.createdAt.toISOString(),
  };
}

function readStoreSnapshot(): StoreSnapshot {
  if (fs.existsSync(STORE_FILE_PATH)) {
    try {
      const content = fs.readFileSync(STORE_FILE_PATH, "utf8");
      const parsed = JSON.parse(content) as Partial<StoreSnapshot>;
      const snapshot: StoreSnapshot = {
        quotes: Array.isArray(parsed.quotes) ? parsed.quotes : [],
        callbacks: Array.isArray(parsed.callbacks) ? parsed.callbacks : [],
        templates: Array.isArray(parsed.templates) ? parsed.templates : [],
        emailLogs: Array.isArray(parsed.emailLogs) ? parsed.emailLogs : [],
        promos: Array.isArray(parsed.promos) ? parsed.promos : [],
        settings:
          parsed.settings && typeof parsed.settings === "object"
            ? parsed.settings
            : {},
      };
      globalForLocalStore.__vectorLocalDevStore = snapshot;
      return snapshot;
    } catch {
      // Fall back to in-memory mirror if file cannot be read or parsed
    }
  }

  if (!globalForLocalStore.__vectorLocalDevStore) {
    globalForLocalStore.__vectorLocalDevStore = {
      quotes: [],
      callbacks: [],
      templates: [],
      emailLogs: [],
      promos: [],
      settings: {},
    };
  }
  return globalForLocalStore.__vectorLocalDevStore;
}

function writeStoreSnapshot(snapshot: StoreSnapshot): void {
  globalForLocalStore.__vectorLocalDevStore = snapshot;
  try {
    fs.writeFileSync(STORE_FILE_PATH, JSON.stringify(snapshot, null, 2), "utf8");
  } catch (err) {
    console.warn("[localDevStore] Failed to persist JSON file (keeping memory):", err);
  }
}

export function generateLocalReferenceCode(): string {
  const snapshot = readStoreSnapshot();
  const existing = new Set(snapshot.quotes.map((q) => q.referenceCode));

  for (let attempt = 0; attempt < 10; attempt++) {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const code = `VR-${randomNum}`;
    if (!existing.has(code)) {
      return code;
    }
  }

  return `VR-${Date.now().toString().slice(-6)}`;
}

export interface CreateLocalQuoteLeadInput {
  referenceCode: string;
  status?: string;
  internalNotes?: string | null;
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
  pickupPropertyType?: string | null;
  dropoffPropertyType?: string | null;
  vanSize: string;
  vehicleLabel?: string | null;
  helpers: string;
  largeItems?: string | null;
  approxBoxes?: number | null;
  inventoryItemCount?: number;
  inventoryVolumeM3?: number | null;
  inventoryJson?: string | null;
  needsStorage?: boolean;
  needsPacking?: boolean;
  specialInstructions?: string | null;
  estimatedMinGbp?: number | null;
  estimatedMaxGbp?: number | null;
  distanceMiles?: number | null;
  pickupLongCarry?: boolean;
  dropoffLongCarry?: boolean;
  dismantleCount?: number;
  hasSpecialtyItems?: boolean;
  hasOverloadSpaces?: boolean;
  isCustomQuote?: boolean;
  circuitBreakerReasons?: string | null;
  packageTier?: string;
  congestionFeeGbp?: number;
  midweekSavingsGbp?: number;
  regionalMultiplier?: number;
  depositRate?: number;
  needsClearanceCrossSell?: boolean;
  peakMultiplier?: number | null;
  peakReason?: string | null;
  totalQuoteGbp?: number | null;
  depositDueGbp?: number | null;
  balanceDueGbp?: number | null;
  paymentStatus?: string;
  paymentMethod?: string | null;
  balancePaidAt?: Date | null;
  stripeSessionId?: string | null;
  assignedDriver?: string | null;
  assignedVan?: string | null;
  checklistJson?: string | null;
  lostReason?: string | null;
  marketingOptIn?: boolean;
  hasUnreadReply?: boolean;
  followUpDate?: string | null;
  gclid?: string | null;
  gbraid?: string | null;
  wbraid?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  utmTerm?: string | null;
  utmContent?: string | null;
  landingPage?: string | null;
  referrer?: string | null;
}

export function createLocalQuoteLead(input: CreateLocalQuoteLeadInput): QuoteLead {
  const now = new Date();
  const lead: QuoteLead = {
    id: `local_${crypto.randomUUID()}`,
    referenceCode: input.referenceCode,
    createdAt: now,
    updatedAt: now,
    status: input.status ?? "NEW",
    internalNotes: input.internalNotes ?? null,
    fullName: input.fullName,
    phone: input.phone,
    email: input.email,
    moveDate: input.moveDate,
    preferredTime: input.preferredTime,
    fromAddress: input.fromAddress,
    fromPostcode: input.fromPostcode,
    fromFloor: input.fromFloor,
    fromLift: input.fromLift,
    toAddress: input.toAddress,
    toPostcode: input.toPostcode,
    toFloor: input.toFloor,
    toLift: input.toLift,
    moveType: input.moveType,
    pickupPropertyType: input.pickupPropertyType ?? null,
    dropoffPropertyType: input.dropoffPropertyType ?? null,
    vanSize: input.vanSize,
    vehicleLabel: input.vehicleLabel ?? null,
    helpers: input.helpers,
    largeItems: input.largeItems ?? null,
    approxBoxes: input.approxBoxes ?? null,
    inventoryItemCount: input.inventoryItemCount ?? 0,
    inventoryVolumeM3: input.inventoryVolumeM3 ?? null,
    inventoryJson: input.inventoryJson ?? null,
    needsStorage: input.needsStorage ?? false,
    needsPacking: input.needsPacking ?? false,
    specialInstructions: input.specialInstructions ?? null,
    estimatedMinGbp: input.estimatedMinGbp ?? null,
    estimatedMaxGbp: input.estimatedMaxGbp ?? null,
    distanceMiles: input.distanceMiles ?? null,
    pickupLongCarry: input.pickupLongCarry ?? false,
    dropoffLongCarry: input.dropoffLongCarry ?? false,
    dismantleCount: input.dismantleCount ?? 0,
    hasSpecialtyItems: input.hasSpecialtyItems ?? false,
    isCustomQuote: input.isCustomQuote ?? false,
    circuitBreakerReasons: input.circuitBreakerReasons ?? null,
    packageTier: input.packageTier ?? "standard",
    congestionFeeGbp: input.congestionFeeGbp ?? 0,
    midweekSavingsGbp: input.midweekSavingsGbp ?? 0,
    regionalMultiplier: input.regionalMultiplier ?? 1.0,
    depositRate: input.depositRate ?? 0.2,
    needsClearanceCrossSell: input.needsClearanceCrossSell ?? false,
    peakMultiplier: input.peakMultiplier ?? null,
    peakReason: input.peakReason ?? null,
    totalQuoteGbp: input.totalQuoteGbp ?? null,
    depositDueGbp: input.depositDueGbp ?? null,
    balanceDueGbp: input.balanceDueGbp ?? null,
    paymentStatus: input.paymentStatus ?? "UNPAID",
    paymentMethod: input.paymentMethod ?? null,
    balancePaidAt: input.balancePaidAt ?? null,
    stripeSessionId: input.stripeSessionId ?? null,
    assignedDriver: input.assignedDriver ?? null,
    assignedVan: input.assignedVan ?? null,
    checklistJson: input.checklistJson ?? null,
    lostReason: input.lostReason ?? null,
    hasOverloadSpaces: input.hasOverloadSpaces ?? false,
    marketingOptIn: input.marketingOptIn ?? true,
    unsubscribedAt: null,
    lastEmailedAt: null,
    hasUnreadReply: input.hasUnreadReply ?? false,
    lastRepliedAt: null,
    followUpDate: input.followUpDate ?? null,
    gclid: input.gclid ?? null,
    gbraid: input.gbraid ?? null,
    wbraid: input.wbraid ?? null,
    utmSource: input.utmSource ?? null,
    utmMedium: input.utmMedium ?? null,
    utmCampaign: input.utmCampaign ?? null,
    utmTerm: input.utmTerm ?? null,
    utmContent: input.utmContent ?? null,
    landingPage: input.landingPage ?? null,
    referrer: input.referrer ?? null,
  };

  const snapshot = readStoreSnapshot();
  snapshot.quotes.unshift(serializeQuoteLead(lead));
  writeStoreSnapshot(snapshot);
  return lead;
}

export interface CreateLocalCallbackLeadInput {
  status?: string;
  name: string;
  phone: string;
  email?: string | null;
  topic: string;
  message?: string | null;
  gclid?: string | null;
  gbraid?: string | null;
  wbraid?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  landingPage?: string | null;
  referrer?: string | null;
}

export function createLocalCallbackLead(
  input: CreateLocalCallbackLeadInput
): CallbackLead {
  const lead: CallbackLead = {
    id: `local_cb_${crypto.randomUUID()}`,
    createdAt: new Date(),
    status: input.status ?? "NEW",
    name: input.name,
    phone: input.phone,
    email: input.email ?? null,
    topic: input.topic,
    message: input.message ?? null,
    gclid: input.gclid ?? null,
    gbraid: input.gbraid ?? null,
    wbraid: input.wbraid ?? null,
    utmSource: input.utmSource ?? null,
    utmMedium: input.utmMedium ?? null,
    utmCampaign: input.utmCampaign ?? null,
    landingPage: input.landingPage ?? null,
    referrer: input.referrer ?? null,
  };

  const snapshot = readStoreSnapshot();
  snapshot.callbacks.unshift(serializeCallbackLead(lead));
  writeStoreSnapshot(snapshot);
  return lead;
}

export function getLocalQuoteLeadById(id: string): QuoteLead | null {
  const found = readStoreSnapshot().quotes.find((q) => q.id === id);
  return found ? hydrateQuoteLead(found) : null;
}

export function getLocalQuoteLeadByRef(referenceCode: string): QuoteLead | null {
  const found = readStoreSnapshot().quotes.find(
    (q) => q.referenceCode === referenceCode
  );
  return found ? hydrateQuoteLead(found) : null;
}

export function listLocalLeads(params: { status?: string; q?: string }) {
  const snapshot = readStoreSnapshot();
  const statusFilter = (params.status || "").trim();
  const query = (params.q || "").trim().toLowerCase();

  const allQuotes = snapshot.quotes
    .map(hydrateQuoteLead)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const allCallbacks = snapshot.callbacks
    .map(hydrateCallbackLead)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const filteredQuotes = allQuotes
    .filter((lead) => {
      if (statusFilter && statusFilter !== "ALL" && lead.status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      const haystack = [
        lead.referenceCode,
        lead.fullName,
        lead.phone,
        lead.email,
        lead.fromPostcode,
        lead.toPostcode,
        lead.utmCampaign,
        lead.pickupPropertyType,
        lead.packageTier,
      ];
      return haystack.some((val) => val?.toLowerCase().includes(query));
    })
    .slice(0, 200);

  const callbacks = allCallbacks.slice(0, 100);

  const stats = {
    totalQuotes: allQuotes.length,
    newQuotes: allQuotes.filter((q) => q.status === "NEW").length,
    bookedQuotes: allQuotes.filter(
      (q) => q.status === "BOOKED" || q.status === "COMPLETED"
    ).length,
    googleAdsLeads: allQuotes.filter((q) => q.gclid || q.wbraid || q.gbraid).length,
    totalCallbacks: allCallbacks.length,
  };

  return { quotes: filteredQuotes, callbacks, stats };
}

export function updateLocalQuoteLead(
  id: string,
  updates: {
    status?: string;
    internalNotes?: string | null;
    fullName?: string;
    phone?: string;
    email?: string;
    fromAddress?: string;
    fromPostcode?: string;
    fromFloor?: string;
    fromLift?: string;
    toAddress?: string;
    toPostcode?: string;
    toFloor?: string;
    toLift?: string;
    moveType?: string;
    pickupPropertyType?: string | null;
    dropoffPropertyType?: string | null;
    vanSize?: string;
    vehicleLabel?: string | null;
    helpers?: string;
    largeItems?: string | null;
    inventoryItemCount?: number;
    inventoryVolumeM3?: number | null;
    inventoryJson?: string | null;
    needsPacking?: boolean;
    specialInstructions?: string | null;
    estimatedMinGbp?: number | null;
    estimatedMaxGbp?: number | null;
    distanceMiles?: number | null;
    pickupLongCarry?: boolean;
    dropoffLongCarry?: boolean;
    dismantleCount?: number;
    hasSpecialtyItems?: boolean;
    hasOverloadSpaces?: boolean;
    isCustomQuote?: boolean;
    circuitBreakerReasons?: string | null;
    regionalMultiplier?: number;
    peakMultiplier?: number | null;
    peakReason?: string | null;
    paymentStatus?: string;
    paymentMethod?: string | null;
    balancePaidAt?: Date | string | null;
    stripeSessionId?: string | null;
    assignedDriver?: string | null;
    assignedVan?: string | null;
    checklistJson?: string | null;
    lostReason?: string | null;
    moveDate?: string;
    preferredTime?: string;
    packageTier?: string;
    needsClearanceCrossSell?: boolean;
    depositRate?: number;
    followUpDate?: string | null;
    totalQuoteGbp?: number | null;
    depositDueGbp?: number | null;
    balanceDueGbp?: number | null;
    marketingOptIn?: boolean;
    hasUnreadReply?: boolean;
    unsubscribedAt?: Date | null;
    lastEmailedAt?: Date | null;
    lastRepliedAt?: Date | null;
  }
): QuoteLead | null {
  const snapshot = readStoreSnapshot();
  const idx = snapshot.quotes.findIndex((q) => q.id === id);
  if (idx === -1) return null;

  const existing = snapshot.quotes[idx];
  const updatedSerialized: SerializedQuoteLead = {
    ...existing,
    ...(updates.status ? { status: updates.status } : {}),
    ...(updates.internalNotes !== undefined
      ? { internalNotes: updates.internalNotes }
      : {}),
    ...(updates.fullName !== undefined ? { fullName: updates.fullName } : {}),
    ...(updates.phone !== undefined ? { phone: updates.phone } : {}),
    ...(updates.email !== undefined ? { email: updates.email } : {}),
    ...(updates.fromAddress !== undefined ? { fromAddress: updates.fromAddress } : {}),
    ...(updates.fromPostcode !== undefined ? { fromPostcode: updates.fromPostcode } : {}),
    ...(updates.fromFloor !== undefined ? { fromFloor: updates.fromFloor } : {}),
    ...(updates.fromLift !== undefined ? { fromLift: updates.fromLift } : {}),
    ...(updates.toAddress !== undefined ? { toAddress: updates.toAddress } : {}),
    ...(updates.toPostcode !== undefined ? { toPostcode: updates.toPostcode } : {}),
    ...(updates.toFloor !== undefined ? { toFloor: updates.toFloor } : {}),
    ...(updates.toLift !== undefined ? { toLift: updates.toLift } : {}),
    ...(updates.moveType !== undefined ? { moveType: updates.moveType } : {}),
    ...(updates.pickupPropertyType !== undefined
      ? { pickupPropertyType: updates.pickupPropertyType }
      : {}),
    ...(updates.dropoffPropertyType !== undefined
      ? { dropoffPropertyType: updates.dropoffPropertyType }
      : {}),
    ...(updates.vanSize !== undefined ? { vanSize: updates.vanSize } : {}),
    ...(updates.vehicleLabel !== undefined ? { vehicleLabel: updates.vehicleLabel } : {}),
    ...(updates.helpers !== undefined ? { helpers: updates.helpers } : {}),
    ...(updates.largeItems !== undefined ? { largeItems: updates.largeItems } : {}),
    ...(updates.inventoryItemCount !== undefined
      ? { inventoryItemCount: updates.inventoryItemCount }
      : {}),
    ...(updates.inventoryVolumeM3 !== undefined
      ? { inventoryVolumeM3: updates.inventoryVolumeM3 }
      : {}),
    ...(updates.inventoryJson !== undefined ? { inventoryJson: updates.inventoryJson } : {}),
    ...(updates.needsPacking !== undefined ? { needsPacking: updates.needsPacking } : {}),
    ...(updates.specialInstructions !== undefined
      ? { specialInstructions: updates.specialInstructions }
      : {}),
    ...(updates.estimatedMinGbp !== undefined
      ? { estimatedMinGbp: updates.estimatedMinGbp }
      : {}),
    ...(updates.estimatedMaxGbp !== undefined
      ? { estimatedMaxGbp: updates.estimatedMaxGbp }
      : {}),
    ...(updates.distanceMiles !== undefined ? { distanceMiles: updates.distanceMiles } : {}),
    ...(updates.pickupLongCarry !== undefined
      ? { pickupLongCarry: updates.pickupLongCarry }
      : {}),
    ...(updates.dropoffLongCarry !== undefined
      ? { dropoffLongCarry: updates.dropoffLongCarry }
      : {}),
    ...(updates.dismantleCount !== undefined ? { dismantleCount: updates.dismantleCount } : {}),
    ...(updates.hasSpecialtyItems !== undefined
      ? { hasSpecialtyItems: updates.hasSpecialtyItems }
      : {}),
    ...(updates.hasOverloadSpaces !== undefined
      ? { hasOverloadSpaces: updates.hasOverloadSpaces }
      : {}),
    ...(updates.isCustomQuote !== undefined ? { isCustomQuote: updates.isCustomQuote } : {}),
    ...(updates.circuitBreakerReasons !== undefined
      ? { circuitBreakerReasons: updates.circuitBreakerReasons }
      : {}),
    ...(updates.regionalMultiplier !== undefined
      ? { regionalMultiplier: updates.regionalMultiplier }
      : {}),
    ...(updates.peakMultiplier !== undefined
      ? { peakMultiplier: updates.peakMultiplier }
      : {}),
    ...(updates.peakReason !== undefined ? { peakReason: updates.peakReason } : {}),
    ...(updates.paymentStatus ? { paymentStatus: updates.paymentStatus } : {}),
    ...(updates.paymentMethod !== undefined
      ? { paymentMethod: updates.paymentMethod }
      : {}),
    ...(updates.balancePaidAt !== undefined
      ? {
          balancePaidAt:
            updates.balancePaidAt instanceof Date
              ? updates.balancePaidAt.toISOString()
              : updates.balancePaidAt,
        }
      : {}),
    ...(updates.stripeSessionId !== undefined
      ? { stripeSessionId: updates.stripeSessionId }
      : {}),
    ...(updates.assignedDriver !== undefined
      ? { assignedDriver: updates.assignedDriver }
      : {}),
    ...(updates.assignedVan !== undefined
      ? { assignedVan: updates.assignedVan }
      : {}),
    ...(updates.checklistJson !== undefined
      ? { checklistJson: updates.checklistJson }
      : {}),
    ...(updates.lostReason !== undefined ? { lostReason: updates.lostReason } : {}),
    ...(updates.moveDate ? { moveDate: updates.moveDate } : {}),
    ...(updates.preferredTime ? { preferredTime: updates.preferredTime } : {}),
    ...(updates.packageTier ? { packageTier: updates.packageTier } : {}),
    ...(updates.needsClearanceCrossSell !== undefined
      ? { needsClearanceCrossSell: updates.needsClearanceCrossSell }
      : {}),
    ...(updates.depositRate !== undefined
      ? { depositRate: updates.depositRate }
      : {}),
    ...(updates.followUpDate !== undefined
      ? { followUpDate: updates.followUpDate }
      : {}),
    ...(updates.totalQuoteGbp !== undefined
      ? { totalQuoteGbp: updates.totalQuoteGbp }
      : {}),
    ...(updates.depositDueGbp !== undefined
      ? { depositDueGbp: updates.depositDueGbp }
      : {}),
    ...(updates.balanceDueGbp !== undefined
      ? { balanceDueGbp: updates.balanceDueGbp }
      : {}),
    ...(updates.marketingOptIn !== undefined
      ? { marketingOptIn: updates.marketingOptIn }
      : {}),
    ...(updates.hasUnreadReply !== undefined
      ? { hasUnreadReply: updates.hasUnreadReply }
      : {}),
    ...(updates.unsubscribedAt !== undefined
      ? {
          unsubscribedAt: updates.unsubscribedAt
            ? updates.unsubscribedAt.toISOString()
            : null,
        }
      : {}),
    ...(updates.lastEmailedAt !== undefined
      ? {
          lastEmailedAt: updates.lastEmailedAt
            ? updates.lastEmailedAt.toISOString()
            : null,
        }
      : {}),
    ...(updates.lastRepliedAt !== undefined
      ? {
          lastRepliedAt: updates.lastRepliedAt
            ? updates.lastRepliedAt.toISOString()
            : null,
        }
      : {}),
    updatedAt: new Date().toISOString(),
  };

  snapshot.quotes[idx] = updatedSerialized;
  writeStoreSnapshot(snapshot);
  return hydrateQuoteLead(updatedSerialized);
}

export function markLocalQuoteBookedByRef(
  referenceCode: string,
  opts?: {
    leadId?: string;
    depositGbp?: string | number;
    sessionId?: string;
    paymentStatus?:
      | "PAID"
      | "PRE_AUTHORIZED"
      | "SIMULATED_PAID"
      | "BALANCE_PAID"
      | "REFUNDED"
      | "UNPAID";
  }
): QuoteLead | null {
  const snapshot = readStoreSnapshot();
  const idx = snapshot.quotes.findIndex((q) =>
    opts?.leadId ? q.id === opts.leadId : q.referenceCode === referenceCode
  );
  if (idx === -1) return null;

  const existing = snapshot.quotes[idx];
  const sessionTag = opts?.sessionId || existing.stripeSessionId || "cs_test_local";
  const requestedStatus =
    opts?.paymentStatus ||
    (sessionTag === "cs_test_local" ? "SIMULATED_PAID" : "PAID");

  // Never downgrade a paid-in-full booking back to deposit-paid on delayed events
  const paymentStatus =
    existing.paymentStatus === "BALANCE_PAID" &&
    (requestedStatus === "PAID" ||
      requestedStatus === "PRE_AUTHORIZED" ||
      requestedStatus === "SIMULATED_PAID")
      ? "BALANCE_PAID"
      : requestedStatus;

  const nextStatus =
    paymentStatus === "UNPAID" || paymentStatus === "REFUNDED"
      ? existing.status === "COMPLETED" || existing.status === "LOST"
        ? existing.status
        : "QUOTED"
      : existing.status === "COMPLETED"
      ? "COMPLETED"
      : "BOOKED";

  const updatedSerialized: SerializedQuoteLead = {
    ...existing,
    status: nextStatus,
    paymentStatus,
    paymentMethod: "STRIPE",
    stripeSessionId: sessionTag,
    ...(paymentStatus === "BALANCE_PAID"
      ? { balancePaidAt: new Date().toISOString() }
      : paymentStatus === "UNPAID" || paymentStatus === "REFUNDED"
      ? { balancePaidAt: null }
      : {}),
    updatedAt: new Date().toISOString(),
  };

  snapshot.quotes[idx] = updatedSerialized;
  writeStoreSnapshot(snapshot);
  return hydrateQuoteLead(updatedSerialized);
}

export function unsubscribeLocalLeadByEmailOrRef(params: {
  email?: string;
  ref?: string;
}): number {
  const snapshot = readStoreSnapshot();
  const nowIso = new Date().toISOString();
  const emailLower = params.email?.trim().toLowerCase();
  const refTrimmed = params.ref?.trim().toUpperCase();
  let count = 0;

  snapshot.quotes = snapshot.quotes.map((q) => {
    const matchEmail = emailLower && q.email.toLowerCase() === emailLower;
    const matchRef = refTrimmed && q.referenceCode.toUpperCase() === refTrimmed;
    if (matchEmail || matchRef) {
      count += 1;
      return {
        ...q,
        marketingOptIn: false,
        unsubscribedAt: nowIso,
        updatedAt: nowIso,
      };
    }
    return q;
  });

  if (count > 0) writeStoreSnapshot(snapshot);
  return count;
}

export function deleteLocalQuoteLead(id: string): boolean {
  const snapshot = readStoreSnapshot();
  const initialLength = snapshot.quotes.length;
  snapshot.quotes = snapshot.quotes.filter((q) => q.id !== id);
  if (snapshot.quotes.length === initialLength) return false;
  writeStoreSnapshot(snapshot);
  return true;
}

export function getAllLocalQuoteLeads(): QuoteLead[] {
  const snapshot = readStoreSnapshot();
  return snapshot.quotes
    .map(hydrateQuoteLead)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export function getAllLocalCallbacks(): CallbackLead[] {
  const snapshot = readStoreSnapshot();
  return snapshot.callbacks
    .map(hydrateCallbackLead)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export function getLocalQuoteCount(): number {
  return readStoreSnapshot().quotes.length;
}

/* -------------------------------------------------------------------------- */
/* Templates, Email Logs & Promo Codes                                        */
/* -------------------------------------------------------------------------- */

export function listLocalTemplates(): EmailTemplate[] {
  return readStoreSnapshot()
    .templates.map(hydrateEmailTemplate)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function upsertLocalTemplate(input: {
  slug: string;
  name: string;
  category: string;
  subject: string;
  bodyText: string;
  isActive?: boolean;
}): EmailTemplate {
  const snapshot = readStoreSnapshot();
  const now = new Date();
  const idx = snapshot.templates.findIndex((t) => t.slug === input.slug);

  if (idx >= 0) {
    const existing = snapshot.templates[idx];
    const updated: SerializedEmailTemplate = {
      ...existing,
      name: input.name,
      category: input.category,
      subject: input.subject,
      bodyText: input.bodyText,
      isActive: input.isActive ?? existing.isActive,
      updatedAt: now.toISOString(),
    };
    snapshot.templates[idx] = updated;
    writeStoreSnapshot(snapshot);
    return hydrateEmailTemplate(updated);
  }

  const created: EmailTemplate = {
    id: `local_tpl_${crypto.randomUUID()}`,
    slug: input.slug,
    name: input.name,
    category: input.category,
    subject: input.subject,
    bodyText: input.bodyText,
    isActive: input.isActive ?? true,
    createdAt: now,
    updatedAt: now,
  };
  snapshot.templates.push(serializeEmailTemplate(created));
  writeStoreSnapshot(snapshot);
  return created;
}

export function updateLocalTemplate(
  id: string,
  updates: {
    name?: string;
    category?: string;
    subject?: string;
    bodyText?: string;
    isActive?: boolean;
  }
): EmailTemplate | null {
  const snapshot = readStoreSnapshot();
  const idx = snapshot.templates.findIndex((t) => t.id === id);
  if (idx === -1) return null;

  const existing = snapshot.templates[idx];
  const updated: SerializedEmailTemplate = {
    ...existing,
    ...(updates.name !== undefined ? { name: updates.name } : {}),
    ...(updates.category !== undefined ? { category: updates.category } : {}),
    ...(updates.subject !== undefined ? { subject: updates.subject } : {}),
    ...(updates.bodyText !== undefined ? { bodyText: updates.bodyText } : {}),
    ...(updates.isActive !== undefined ? { isActive: updates.isActive } : {}),
    updatedAt: new Date().toISOString(),
  };
  snapshot.templates[idx] = updated;
  writeStoreSnapshot(snapshot);
  return hydrateEmailTemplate(updated);
}

export function deleteLocalTemplate(id: string): boolean {
  const snapshot = readStoreSnapshot();
  const before = snapshot.templates.length;
  snapshot.templates = snapshot.templates.filter((t) => t.id !== id);
  if (snapshot.templates.length === before) return false;
  writeStoreSnapshot(snapshot);
  return true;
}

export function createLocalEmailLog(input: {
  leadId?: string | null;
  referenceCode?: string | null;
  toEmail: string;
  toName?: string | null;
  templateSlug?: string | null;
  subject: string;
  bodyPreview: string;
  direction?: string;
  status: string;
  campaignName?: string | null;
  paymentLinkUrl?: string | null;
  errorMessage?: string | null;
}): EmailLog {
  const log: EmailLog = {
    id: `local_eml_${crypto.randomUUID()}`,
    createdAt: new Date(),
    leadId: input.leadId ?? null,
    referenceCode: input.referenceCode ?? null,
    toEmail: input.toEmail,
    toName: input.toName ?? null,
    templateSlug: input.templateSlug ?? null,
    subject: input.subject,
    bodyPreview: input.bodyPreview,
    direction: input.direction ?? "OUTBOUND",
    status: input.status,
    campaignName: input.campaignName ?? null,
    paymentLinkUrl: input.paymentLinkUrl ?? null,
    errorMessage: input.errorMessage ?? null,
  };
  const snapshot = readStoreSnapshot();
  snapshot.emailLogs.unshift(serializeEmailLog(log));
  writeStoreSnapshot(snapshot);
  return log;
}

export function findLocalLeadByRefOrEmail(
  ref?: string | null,
  email?: string | null
): QuoteLead | null {
  const snapshot = readStoreSnapshot();
  const refUpper = ref?.trim().toUpperCase();
  if (refUpper) {
    const byRef = snapshot.quotes.find(
      (q) => q.referenceCode.toUpperCase() === refUpper
    );
    if (byRef) return hydrateQuoteLead(byRef);
  }
  const emailLower = email?.trim().toLowerCase();
  if (emailLower) {
    const byEmail = snapshot.quotes
      .filter((q) => q.email.trim().toLowerCase() === emailLower)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    if (byEmail) return hydrateQuoteLead(byEmail);
  }
  return null;
}

export function findLocalRecentInboundMatch(
  leadId: string,
  subject: string,
  preview: string
): boolean {
  const snapshot = readStoreSnapshot();
  return snapshot.emailLogs.some(
    (log) =>
      log.leadId === leadId &&
      (log.direction ?? "OUTBOUND") === "INBOUND" &&
      log.subject === subject &&
      log.bodyPreview === preview
  );
}

export function listLocalEmailLogs(params?: {
  leadId?: string;
  limit?: number;
}): EmailLog[] {
  const snapshot = readStoreSnapshot();
  let items = snapshot.emailLogs.map(hydrateEmailLog);
  if (params?.leadId) {
    items = items.filter((item) => item.leadId === params.leadId);
  }
  return items
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, params?.limit ?? 150);
}

export function listLocalPromos(): PromoCode[] {
  return readStoreSnapshot()
    .promos.map(hydratePromoCode)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export function createLocalPromo(input: {
  code: string;
  discountType: string;
  discountValue: number;
  minOrderGbp?: number;
  maxUses?: number | null;
  expiresAt?: string | null;
}): PromoCode {
  const promo: PromoCode = {
    id: `local_prm_${crypto.randomUUID()}`,
    code: input.code.toUpperCase(),
    discountType: input.discountType,
    discountValue: input.discountValue,
    minOrderGbp: input.minOrderGbp ?? 0,
    maxUses: input.maxUses ?? null,
    timesUsed: 0,
    expiresAt: input.expiresAt ?? null,
    isActive: true,
    createdAt: new Date(),
  };
  const snapshot = readStoreSnapshot();
  snapshot.promos.unshift(serializePromoCode(promo));
  writeStoreSnapshot(snapshot);
  return promo;
}

export function updateLocalPromo(
  id: string,
  updates: { isActive?: boolean; timesUsed?: number }
): PromoCode | null {
  const snapshot = readStoreSnapshot();
  const idx = snapshot.promos.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  const updated: SerializedPromoCode = {
    ...snapshot.promos[idx],
    ...(updates.isActive !== undefined ? { isActive: updates.isActive } : {}),
    ...(updates.timesUsed !== undefined ? { timesUsed: updates.timesUsed } : {}),
  };
  snapshot.promos[idx] = updated;
  writeStoreSnapshot(snapshot);
  return hydratePromoCode(updated);
}

export function deleteLocalPromo(id: string): boolean {
  const snapshot = readStoreSnapshot();
  const before = snapshot.promos.length;
  snapshot.promos = snapshot.promos.filter((p) => p.id !== id);
  if (snapshot.promos.length === before) return false;
  writeStoreSnapshot(snapshot);
  return true;
}

export function getLocalSetting(key: string): string | null {
  const snapshot = readStoreSnapshot();
  return snapshot.settings?.[key] ?? null;
}

export function setLocalSetting(key: string, valueJson: string): void {
  const snapshot = readStoreSnapshot();
  snapshot.settings = {
    ...(snapshot.settings || {}),
    [key]: valueJson,
  };
  writeStoreSnapshot(snapshot);
}

export function getLocalCallbackById(id: string): CallbackLead | null {
  const found = readStoreSnapshot().callbacks.find((c) => c.id === id);
  return found ? hydrateCallbackLead(found) : null;
}

export function updateLocalCallbackStatus(
  id: string,
  status: string
): CallbackLead | null {
  const snapshot = readStoreSnapshot();
  const idx = snapshot.callbacks.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  const updated: SerializedCallbackLead = {
    ...snapshot.callbacks[idx],
    status,
  };
  snapshot.callbacks[idx] = updated;
  writeStoreSnapshot(snapshot);
  return hydrateCallbackLead(updated);
}

export function resetLocalDevStore(): void {
  try {
    if (fs.existsSync(STORE_FILE_PATH)) {
      const existing = readStoreSnapshot();
      if (existing.quotes.length > 0 || existing.callbacks.length > 0) {
        fs.copyFileSync(STORE_FILE_PATH, BACKUP_FILE_PATH);
      }
      fs.unlinkSync(STORE_FILE_PATH);
    }
  } catch (err) {
    console.warn("[localDevStore] Failed to backup/unlink local store file:", err);
  }

  const empty: StoreSnapshot = {
    quotes: [],
    callbacks: [],
    templates: [],
    emailLogs: [],
    promos: [],
    settings: {},
  };
  globalForLocalStore.__vectorLocalDevStore = empty;
}
