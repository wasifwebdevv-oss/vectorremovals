import { NextResponse } from "next/server";
import { z } from "zod";
import { PRICING_TIERS, PROPERTY_OPTIONS, type InstantTierId } from "@/config/quotePricing";
import { normalizeUkPostcode } from "@/lib/quoteCalculator";
import { isAdminAuthenticated } from "@/server/auth/admin";
import {
  createLocalQuoteLead,
  generateLocalReferenceCode,
  isLocalDevJsonStoreEnabled,
  listLocalEmailLogs,
  listLocalLeads,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";
import { generateReferenceCode } from "@/server/services/reference";

export async function GET(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get("status") || "";
  const query = (searchParams.get("q") || "").trim();

  if (isLocalDevJsonStoreEnabled()) {
    const localData = listLocalLeads({ status: statusFilter, q: query });
    const emailLogs = listLocalEmailLogs({ limit: 150 });
    return NextResponse.json({
      ok: true,
      ...localData,
      emailLogs,
      storageMode: "local-dev-json",
    });
  }

  await ensureDatabaseReady();

  const whereQuote = {
    ...(statusFilter && statusFilter !== "ALL" ? { status: statusFilter } : {}),
    ...(query
      ? {
          OR: [
            { referenceCode: { contains: query } },
            { fullName: { contains: query } },
            { phone: { contains: query } },
            { email: { contains: query } },
            { fromPostcode: { contains: query } },
            { toPostcode: { contains: query } },
            { utmCampaign: { contains: query } },
            { pickupPropertyType: { contains: query } },
            { packageTier: { contains: query } },
            { assignedDriver: { contains: query } },
            { assignedVan: { contains: query } },
          ],
        }
      : {}),
  };

  const [quotes, callbacks, allQuotes, emailLogs] = await Promise.all([
    prisma.quoteLead.findMany({
      where: whereQuote,
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.callbackLead.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.quoteLead.findMany({
      select: { status: true, gclid: true, wbraid: true, gbraid: true },
    }),
    prisma.emailLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 150,
    }),
  ]);

  const stats = {
    totalQuotes: allQuotes.length,
    newQuotes: allQuotes.filter((q) => q.status === "NEW").length,
    bookedQuotes: allQuotes.filter(
      (q) => q.status === "BOOKED" || q.status === "COMPLETED"
    ).length,
    googleAdsLeads: allQuotes.filter((q) => q.gclid || q.wbraid || q.gbraid).length,
    totalCallbacks: callbacks.length,
  };

  return NextResponse.json({
    ok: true,
    quotes,
    callbacks,
    stats,
    emailLogs,
    storageMode: "mysql",
  });
}

const manualLeadSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(30),
  email: z.string().trim().max(160).optional().or(z.literal("")),
  fromAddress: z.string().trim().max(250).optional().default(""),
  fromPostcode: z.string().trim().min(2).max(20),
  fromFloor: z.string().trim().max(40).optional().default("ground-or-lift"),
  pickupLongCarry: z.boolean().optional().default(false),
  toAddress: z.string().trim().max(250).optional().default(""),
  toPostcode: z.string().trim().min(2).max(20),
  toFloor: z.string().trim().max(40).optional().default("ground-or-lift"),
  dropoffLongCarry: z.boolean().optional().default(false),
  distanceMiles: z.number().min(0).max(5000).nullable().optional(),
  moveDate: z.string().trim().max(40).optional().default("To be confirmed"),
  preferredTime: z.string().trim().max(60).optional().default("Morning (8am – 12pm)"),
  moveType: z
    .enum(["studio-1bed", "2bed", "3bed", "4bed-plus", "commercial"])
    .default("2bed"),
  vanSize: z.string().trim().max(60).optional(),
  vehicleLabel: z.string().trim().max(120).nullable().optional(),
  helpers: z.string().trim().max(60).optional(),
  extraVans: z.number().int().min(0).max(3).optional().default(0),
  packageTier: z.enum(["standard", "premium"]).default("standard"),
  dismantleCount: z.number().int().min(0).max(15).optional().default(0),
  hasSpecialtyItems: z.boolean().optional().default(false),
  hasOverloadSpaces: z.boolean().optional().default(false),
  regionalMultiplier: z.number().min(0.5).max(5).optional().default(1.0),
  peakMultiplier: z.number().min(0.5).max(5).nullable().optional(),
  peakReason: z.string().max(160).nullable().optional(),
  isCustomQuote: z.boolean().optional(),
  circuitBreakerReasons: z.string().max(2000).nullable().optional(),
  totalQuoteGbp: z.number().min(50).max(50000).nullable().optional(),
  internalNotes: z.string().max(4000).optional().default(""),
  needsClearanceCrossSell: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = manualLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Please check required lead fields (Name, Phone, Postcodes)." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const tierKey: InstantTierId =
    data.moveType === "studio-1bed" || data.moveType === "2bed" || data.moveType === "3bed"
      ? data.moveType
      : "3bed";
  const tier = PRICING_TIERS[tierKey];
  const propLabel =
    PROPERTY_OPTIONS.find((p) => p.id === data.moveType)?.label || data.moveType;

  const totalQuote = data.totalQuoteGbp ?? null;
  const depositRate = tier.commissionRate;
  const depositDue =
    totalQuote !== null ? Math.round(totalQuote * depositRate * 100) / 100 : null;
  const balanceDue =
    totalQuote !== null && depositDue !== null
      ? Math.round((totalQuote - depositDue) * 100) / 100
      : null;

  const payload = {
    status: totalQuote !== null ? "QUOTED" : "NEW",
    internalNotes: data.internalNotes?.trim() || null,
    fullName: data.fullName,
    phone: data.phone,
    email: data.email?.trim() || "phone-lead@vectoremovals.local",
    moveDate: data.moveDate || "To be confirmed",
    preferredTime: data.preferredTime || "Morning (8am – 12pm)",
    fromAddress: data.fromAddress?.trim() || "To be confirmed",
    fromPostcode: normalizeUkPostcode(data.fromPostcode),
    fromFloor: data.fromFloor || "ground-or-lift",
    fromLift: data.pickupLongCarry ? "long-carry" : "standard",
    toAddress: data.toAddress?.trim() || "To be confirmed",
    toPostcode: normalizeUkPostcode(data.toPostcode),
    toFloor: data.toFloor || "ground-or-lift",
    toLift: data.dropoffLongCarry ? "long-carry" : "standard",
    moveType: data.moveType,
    pickupPropertyType: propLabel,
    dropoffPropertyType: propLabel,
    vanSize: data.vanSize || tier.vanSizeSlug,
    vehicleLabel: data.vehicleLabel || tier.vehicleLabel,
    helpers: data.helpers || tier.helpersSlug,
    needsPacking: data.packageTier === "premium",
    specialInstructions:
      data.extraVans > 0
        ? `Extra Vans Added: +${data.extraVans} Luton van & mover`
        : undefined,
    packageTier: data.packageTier,
    distanceMiles: data.distanceMiles ?? null,
    pickupLongCarry: data.pickupLongCarry,
    dropoffLongCarry: data.dropoffLongCarry,
    dismantleCount: data.dismantleCount,
    hasSpecialtyItems: data.hasSpecialtyItems,
    hasOverloadSpaces: data.hasOverloadSpaces,
    regionalMultiplier: data.regionalMultiplier,
    peakMultiplier: data.peakMultiplier ?? null,
    peakReason: data.peakReason ?? null,
    circuitBreakerReasons: data.circuitBreakerReasons ?? null,
    depositRate,
    needsClearanceCrossSell: data.needsClearanceCrossSell,
    totalQuoteGbp: totalQuote,
    depositDueGbp: depositDue,
    balanceDueGbp: balanceDue,
    estimatedMinGbp: totalQuote !== null ? Math.round(totalQuote) : null,
    estimatedMaxGbp: totalQuote !== null ? Math.round(totalQuote) : null,
    isCustomQuote:
      data.isCustomQuote ??
      (data.moveType === "4bed-plus" || data.moveType === "commercial"),
    paymentStatus: totalQuote !== null ? "UNPAID" : "CUSTOM_PENDING",
    utmSource: "phone-manual",
  };

  if (isLocalDevJsonStoreEnabled()) {
    const referenceCode = generateLocalReferenceCode();
    const lead = createLocalQuoteLead({ referenceCode, ...payload });
    return NextResponse.json({ ok: true, lead }, { status: 201 });
  }

  await ensureDatabaseReady();
  const referenceCode = await generateReferenceCode();
  const lead = await prisma.quoteLead.create({
    data: { referenceCode, ...payload },
  });
  return NextResponse.json({ ok: true, lead }, { status: 201 });
}
