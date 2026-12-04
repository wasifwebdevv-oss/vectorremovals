import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { CallbackLead, QuoteLead } from "@prisma/client";

const STORE_FILE_PATH = path.resolve(process.cwd(), ".local-dev-store.json");

interface SerializedQuoteLead
  extends Omit<QuoteLead, "createdAt" | "updatedAt"> {
  createdAt: string;
  updatedAt: string;
}

interface SerializedCallbackLead extends Omit<CallbackLead, "createdAt"> {
  createdAt: string;
}

interface StoreSnapshot {
  quotes: SerializedQuoteLead[];
  callbacks: SerializedCallbackLead[];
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
    distanceMiles: raw.distanceMiles ?? null,
    pickupLongCarry: raw.pickupLongCarry ?? false,
    dropoffLongCarry: raw.dropoffLongCarry ?? false,
    dismantleCount: raw.dismantleCount ?? 0,
    hasSpecialtyItems: raw.hasSpecialtyItems ?? false,
    isCustomQuote: raw.isCustomQuote ?? false,
    circuitBreakerReasons: raw.circuitBreakerReasons ?? null,
    peakMultiplier: raw.peakMultiplier ?? null,
    peakReason: raw.peakReason ?? null,
    totalQuoteGbp: raw.totalQuoteGbp ?? null,
    depositDueGbp: raw.depositDueGbp ?? null,
    paymentStatus: raw.paymentStatus ?? "UNPAID",
    stripeSessionId: raw.stripeSessionId ?? null,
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

function serializeQuoteLead(lead: QuoteLead): SerializedQuoteLead {
  return {
    ...lead,
    createdAt: lead.createdAt.toISOString(),
    updatedAt: lead.updatedAt.toISOString(),
  };
}

function serializeCallbackLead(lead: CallbackLead): SerializedCallbackLead {
  return {
    ...lead,
    createdAt: lead.createdAt.toISOString(),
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
      };
      globalForLocalStore.__vectorLocalDevStore = snapshot;
      return snapshot;
    } catch {
      // Fall back to in-memory mirror if file cannot be read or parsed
    }
  }

  if (!globalForLocalStore.__vectorLocalDevStore) {
    globalForLocalStore.__vectorLocalDevStore = { quotes: [], callbacks: [] };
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
  vanSize: string;
  helpers: string;
  largeItems?: string | null;
  approxBoxes?: number | null;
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
  isCustomQuote?: boolean;
  circuitBreakerReasons?: string | null;
  peakMultiplier?: number | null;
  peakReason?: string | null;
  totalQuoteGbp?: number | null;
  depositDueGbp?: number | null;
  paymentStatus?: string;
  stripeSessionId?: string | null;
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
    vanSize: input.vanSize,
    helpers: input.helpers,
    largeItems: input.largeItems ?? null,
    approxBoxes: input.approxBoxes ?? null,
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
    peakMultiplier: input.peakMultiplier ?? null,
    peakReason: input.peakReason ?? null,
    totalQuoteGbp: input.totalQuoteGbp ?? null,
    depositDueGbp: input.depositDueGbp ?? null,
    paymentStatus: input.paymentStatus ?? "UNPAID",
    stripeSessionId: input.stripeSessionId ?? null,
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
      ];
      return haystack.some((val) => val?.toLowerCase().includes(query));
    })
    .slice(0, 200);

  const callbacks = allCallbacks.slice(0, 100);

  const stats = {
    totalQuotes: allQuotes.length,
    newQuotes: allQuotes.filter((q) => q.status === "NEW").length,
    bookedQuotes: allQuotes.filter((q) => q.status === "BOOKED").length,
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
    paymentStatus?: string;
    stripeSessionId?: string | null;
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
    ...(updates.paymentStatus ? { paymentStatus: updates.paymentStatus } : {}),
    ...(updates.stripeSessionId !== undefined
      ? { stripeSessionId: updates.stripeSessionId }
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
    depositGbp?: string | number;
    sessionId?: string;
    paymentStatus?: "PAID" | "SIMULATED_PAID";
  }
): QuoteLead | null {
  const snapshot = readStoreSnapshot();
  const idx = snapshot.quotes.findIndex((q) => q.referenceCode === referenceCode);
  if (idx === -1) return null;

  const existing = snapshot.quotes[idx];
  const sessionTag = opts?.sessionId || "cs_test_local";
  const paymentStatus =
    opts?.paymentStatus ||
    (sessionTag === "cs_test_local" ? "SIMULATED_PAID" : "PAID");
  const depositTag = opts?.depositGbp
    ? `£${Number(opts.depositGbp).toFixed(2)}`
    : "25% deposit";
  const prefix =
    paymentStatus === "SIMULATED_PAID" ? "STRIPE TEST PAID" : "STRIPE PAID";
  const paidNote = `${prefix}: ${depositTag} (${sessionTag})`;

  const alreadyLogged = existing.internalNotes?.includes(paidNote);
  const nextNotes = alreadyLogged
    ? existing.internalNotes
    : existing.internalNotes
    ? `${existing.internalNotes} | ${paidNote}`
    : paidNote;

  const updatedSerialized: SerializedQuoteLead = {
    ...existing,
    status: "BOOKED",
    paymentStatus,
    stripeSessionId: sessionTag,
    internalNotes: nextNotes,
    updatedAt: new Date().toISOString(),
  };

  snapshot.quotes[idx] = updatedSerialized;
  writeStoreSnapshot(snapshot);
  return hydrateQuoteLead(updatedSerialized);
}

export function resetLocalDevStore(): void {
  const empty: StoreSnapshot = { quotes: [], callbacks: [] };
  globalForLocalStore.__vectorLocalDevStore = empty;
  try {
    if (fs.existsSync(STORE_FILE_PATH)) {
      fs.unlinkSync(STORE_FILE_PATH);
    }
  } catch (err) {
    console.warn("[localDevStore] Failed to unlink local store file:", err);
  }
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

export function getLocalQuoteCount(): number {
  return readStoreSnapshot().quotes.length;
}
