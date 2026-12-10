import { NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import {
  getNormalizedStripeSecret,
  isStripeSimulatorEnabledServer,
} from "@/server/config/runtimeFlags";
import {
  createLocalQuoteLead,
  generateLocalReferenceCode,
  getLocalQuoteLeadById,
  isLocalDevJsonStoreEnabled,
  updateLocalQuoteLead,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";
import { notifyNewQuoteLead } from "@/server/integrations/notifications";
import { generateReferenceCode } from "@/server/services/reference";
import { attributionSchema } from "@/server/validation/leads";
import {
  calculateFunnelQuote,
  formatGbp,
  isPickupInServiceArea,
  isValidUkPostcodeOrOutcode,
  normalizeUkPostcode,
} from "@/lib/quoteCalculator";
import { summarizeInventoryJsonForPricing } from "@/config/inventoryCatalog";
import {
  PROPERTY_OPTIONS,
  type AccessLevelId,
  type PropertySizeId,
} from "@/config/quotePricing";

const checkoutSchema = z.object({
  existingLeadId: z.string().trim().max(80).optional(),
  fullName: z.string().trim().min(2, "Please enter your full name").max(120),
  phone: z.string().trim().min(7, "Please enter a valid UK phone number").max(30),
  email: z.string().trim().email("Please enter a valid email address").max(160),
  fromAddress: z.string().trim().min(3, "Please enter your pickup street address").max(250),
  toAddress: z.string().trim().min(3, "Please enter your drop-off street address").max(250),

  fromPostcode: z.string().trim().min(2).max(15),
  toPostcode: z.string().trim().min(2).max(15),
  distanceMiles: z.number().min(0).max(1500),
  propertySize: z.enum(["studio-1bed", "2bed", "3bed", "4bed-plus", "commercial"]),
  pickupPropertyType: z.string().trim().max(80).optional(),
  dropoffPropertyType: z.string().trim().max(80).optional(),
  pickupAccess: z.enum(["ground-or-lift", "stairs-1-2", "stairs-3-plus"]),
  pickupLongCarry: z.boolean(),
  dropoffAccess: z.enum(["ground-or-lift", "stairs-1-2", "stairs-3-plus"]),
  dropoffLongCarry: z.boolean(),
  fullPacking: z.boolean(),
  packageTier: z.enum(["standard", "plus", "premium"]).optional(),
  dismantleCount: z.number().int().min(0).max(15),
  hasSpecialtyItems: z.boolean(),
  hasOverloadSpaces: z.boolean().optional().default(false),
  needsClearanceCrossSell: z.boolean().optional().default(false),
  moveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please choose a valid moving date"),
  preferredTime: z.string().trim().min(1).max(60),
  inventoryItemCount: z.number().int().min(0).max(500).optional(),
  inventoryVolumeM3: z.number().min(0).max(500).optional(),
  inventorySummary: z.string().trim().max(4000).optional(),
  inventoryJson: z.string().max(15000).optional(),
  pricingMode: z.enum(["fixed", "manual"]).optional().default("fixed"),
  roomCount: z.number().int().min(0).max(30).optional(),
  extraVans: z.number().int().min(0).max(3).optional().default(0),
  bulkyItemCount: z.number().int().min(0).max(200).optional(),
  largeBoxCount: z.number().int().min(0).max(500).optional(),
  mediumBoxCount: z.number().int().min(0).max(500).optional(),
  smallBoxOrItemCount: z.number().int().min(0).max(500).optional(),
  totalBoxCount: z.number().int().min(0).max(500).optional(),
  termsAccepted: z.literal(true, {
    errorMap: () => ({
      message: "Please confirm your property size and access details are accurate.",
    }),
  }),
  attribution: attributionSchema.optional(),
});

function getOrigin(request: Request): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl) return envUrl.replace(/\/$/, "");
  const forwardedHost = request.headers.get("x-forwarded-host")?.trim();
  const hostHeader = forwardedHost || request.headers.get("host")?.trim();
  const protoHeader = request.headers.get("x-forwarded-proto")?.trim();
  if (hostHeader) {
    const protocol = protoHeader || (hostHeader.includes("localhost") ? "http" : "https");
    return `${protocol}://${hostHeader}`;
  }
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  try {
    const parsed = checkoutSchema.safeParse(body);

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const firstMessage =
        Object.values(fieldErrors).flat().find(Boolean) ||
        "Please check all required fields before checkout.";
      return NextResponse.json(
        { ok: false, error: firstMessage, issues: fieldErrors },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (
      !isValidUkPostcodeOrOutcode(data.fromPostcode) ||
      !isValidUkPostcodeOrOutcode(data.toPostcode)
    ) {
      return NextResponse.json(
        { ok: false, error: "Please enter valid UK postcodes." },
        { status: 400 }
      );
    }

    const fromPostcode = normalizeUkPostcode(data.fromPostcode);
    const toPostcode = normalizeUkPostcode(data.toPostcode);

    if (!isPickupInServiceArea(fromPostcode)) {
      return NextResponse.json(
        {
          ok: false,
          error: "Pickup postcode is currently outside our automated booking area.",
        },
        { status: 400 }
      );
    }

    // Recompute all pricing strictly on the server from inventory & v2.1 rules
    const parsedCounts = summarizeInventoryJsonForPricing(data.inventoryJson);
    const resolvedPackageTier =
      data.packageTier ?? (data.fullPacking ? "premium" : "standard");
    const calc = calculateFunnelQuote({
      fromPostcode,
      toPostcode,
      distanceMiles: data.distanceMiles,
      propertySize: data.propertySize as PropertySizeId,
      pricingMode: data.pricingMode,
      roomCount: data.roomCount,
      extraVans: data.extraVans,
      bulkyItemCount: parsedCounts?.bulkyItemCount ?? data.bulkyItemCount,
      largeBoxCount: parsedCounts?.largeBoxCount ?? data.largeBoxCount,
      mediumBoxCount: parsedCounts?.mediumBoxCount ?? data.mediumBoxCount,
      smallBoxOrItemCount:
        parsedCounts?.smallBoxOrItemCount ?? data.smallBoxOrItemCount,
      totalBoxCount: parsedCounts?.totalBoxCount ?? data.totalBoxCount,
      pickupAccess: data.pickupAccess as AccessLevelId,
      pickupLongCarry: data.pickupLongCarry,
      dropoffAccess: data.dropoffAccess as AccessLevelId,
      dropoffLongCarry: data.dropoffLongCarry,
      fullPacking: resolvedPackageTier === "premium",
      packageTier: resolvedPackageTier,
      totalVolumeM3:
        data.inventoryVolumeM3 && data.inventoryVolumeM3 > 0
          ? data.inventoryVolumeM3
          : undefined,
      dismantleCount: data.dismantleCount,
      hasSpecialtyItems: data.hasSpecialtyItems,
      hasOverloadSpaces: data.hasOverloadSpaces,
      needsClearanceCrossSell: data.needsClearanceCrossSell,
      moveDate: data.moveDate,
    });

    if (calc.isCircuitBreaker) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "This move requires a bespoke assessment — please submit as a custom quote.",
          reasons: calc.circuitBreakerReasons,
        },
        { status: 400 }
      );
    }

    const propertyLabel =
      PROPERTY_OPTIONS.find((p) => p.id === data.propertySize)?.label ||
      data.propertySize;
    const attr = data.attribution ?? {};
    let referenceCode = `VR-${Math.floor(1000 + Math.random() * 9000)}`;
    let leadId = "";

    const quoteLeadData = {
      status: "QUOTED",
      internalNotes: null as string | null,
      fullName: data.fullName,
      phone: data.phone,
      email: data.email,
      moveDate: data.moveDate,
      preferredTime: data.preferredTime,
      fromAddress: data.fromAddress,
      fromPostcode,
      fromFloor: data.pickupAccess,
      fromLift: data.pickupLongCarry ? "long-carry" : "standard",
      toAddress: data.toAddress,
      toPostcode,
      toFloor: data.dropoffAccess,
      toLift: data.dropoffLongCarry ? "long-carry" : "standard",
      moveType: data.propertySize,
      pickupPropertyType: data.pickupPropertyType ?? propertyLabel,
      dropoffPropertyType: data.dropoffPropertyType ?? propertyLabel,
      vanSize: calc.vanSizeSlug,
      vehicleLabel: calc.vehicleLabel,
      helpers: calc.helpersSlug,
      largeItems:
        data.inventorySummary ||
        (data.dismantleCount
          ? `${data.dismantleCount} item(s) to dismantle/reassemble`
          : undefined),
      inventoryItemCount: data.inventoryItemCount ?? 0,
      inventoryVolumeM3: calc.effectiveVolumeM3,
      inventoryJson: data.inventoryJson ?? null,
      needsPacking: data.fullPacking || resolvedPackageTier === "premium",
      needsStorage: false,
      specialInstructions: [
        `Distance: ${data.distanceMiles} mi | Peak rule: ${calc.peakReason}`,
        calc.extraVans > 0
          ? `Extra Vans Added: +${calc.extraVans} Luton van & mover (+£${calc.extraVanFee})`
          : null,
        data.inventoryItemCount !== undefined
          ? `Inventory: ${data.inventoryItemCount} items (~${data.inventoryVolumeM3 ?? calc.effectiveVolumeM3} m³)`
          : null,
        data.dismantleCount
          ? `Dismantling: ${data.dismantleCount} item(s)`
          : null,
        data.needsClearanceCrossSell
          ? "Cross-Sell: Customer also interested in pre-move furniture clearance quote"
          : null,
      ]
        .filter(Boolean)
        .join(" | "),
      estimatedMinGbp: Math.round(calc.totalQuote),
      estimatedMaxGbp: Math.round(calc.totalQuote),
      distanceMiles: data.distanceMiles,
      pickupLongCarry: data.pickupLongCarry,
      dropoffLongCarry: data.dropoffLongCarry,
      dismantleCount: data.dismantleCount,
      hasSpecialtyItems: data.hasSpecialtyItems,
      hasOverloadSpaces: data.hasOverloadSpaces,
      isCustomQuote: false,
      packageTier: calc.packageTier,
      congestionFeeGbp: 0,
      midweekSavingsGbp: 0,
      regionalMultiplier: calc.regionalMultiplier,
      depositRate: calc.commissionRate,
      needsClearanceCrossSell: data.needsClearanceCrossSell,
      peakMultiplier: calc.peakMultiplier,
      peakReason: calc.peakReason,
      totalQuoteGbp: calc.totalQuote,
      depositDueGbp: calc.depositDueNow,
      balanceDueGbp: calc.balanceDue,
      paymentStatus: "UNPAID",
      gclid: attr.gclid,
      gbraid: attr.gbraid,
      wbraid: attr.wbraid,
      utmSource: attr.utmSource,
      utmMedium: attr.utmMedium,
      utmCampaign: attr.utmCampaign,
      utmTerm: attr.utmTerm,
      utmContent: attr.utmContent,
      landingPage: attr.landingPage,
      referrer: attr.referrer,
    };

    try {
      if (isLocalDevJsonStoreEnabled()) {
        const existingLocal = data.existingLeadId
          ? getLocalQuoteLeadById(data.existingLeadId)
          : null;
        if (existingLocal) {
          const updatedLocal = updateLocalQuoteLead(existingLocal.id, quoteLeadData);
          if (updatedLocal) {
            referenceCode = updatedLocal.referenceCode;
            leadId = updatedLocal.id;
            if (existingLocal.status === "PRICE_CHECKED") {
              await notifyNewQuoteLead(updatedLocal);
            }
          } else {
            referenceCode = existingLocal.referenceCode;
            leadId = existingLocal.id;
          }
        } else {
          referenceCode = generateLocalReferenceCode();
          const lead = createLocalQuoteLead({
            referenceCode,
            ...quoteLeadData,
          });
          leadId = lead.id;
          await notifyNewQuoteLead(lead);
        }
      } else {
        await ensureDatabaseReady();
        const existingRemote = data.existingLeadId
          ? await prisma.quoteLead.findUnique({
              where: { id: data.existingLeadId },
            })
          : null;
        if (existingRemote) {
          const updatedRemote = await prisma.quoteLead.update({
            where: { id: existingRemote.id },
            data: quoteLeadData,
          });
          referenceCode = updatedRemote.referenceCode;
          leadId = updatedRemote.id;
          if (existingRemote.status === "PRICE_CHECKED") {
            await notifyNewQuoteLead(updatedRemote);
          }
        } else {
          referenceCode = await generateReferenceCode();
          const lead = await prisma.quoteLead.create({
            data: {
              referenceCode,
              ...quoteLeadData,
            },
          });
          leadId = lead.id;
          await notifyNewQuoteLead(lead);
        }
      }
    } catch (dbErr) {
      console.warn("[api/stripe/checkout] Non-fatal DB save error:", dbErr);
    }

    const stripeSecret = getNormalizedStripeSecret();
    const origin = getOrigin(request);

    if (!stripeSecret) {
      const useDevSimulator = isStripeSimulatorEnabledServer();

      if (useDevSimulator) {
        const desc = `${propertyLabel} • ${fromPostcode} → ${toPostcode} on ${data.moveDate}`;
        const devCheckoutUrl = `/checkout-test?ref=${encodeURIComponent(
          referenceCode
        )}&paymentType=deposit&total=${calc.totalQuote}&deposit=${calc.depositDueNow}&depositPct=${calc.depositPercent}&preauth=0&desc=${encodeURIComponent(
          desc
        )}&email=${encodeURIComponent(data.email)}`;

        return NextResponse.json({
          ok: true,
          mode: "stripe_dev_simulator",
          referenceCode,
          totalQuote: calc.totalQuote,
          depositDueNow: calc.depositDueNow,
          depositPercent: calc.depositPercent,
          balanceDue: calc.balanceDue,
          redirectUrl: devCheckoutUrl,
        });
      }

      const pendingUrl = `/thank-you?ref=${encodeURIComponent(referenceCode)}&stripe=pending&total=${calc.totalQuote}&deposit=${calc.depositDueNow}&depositPct=${calc.depositPercent}`;
      return NextResponse.json({
        ok: true,
        mode: "stripe_unconfigured",
        referenceCode,
        totalQuote: calc.totalQuote,
        depositDueNow: calc.depositDueNow,
        depositPercent: calc.depositPercent,
        balanceDue: calc.balanceDue,
        redirectUrl: pendingUrl,
      });
    }

    const stripe = new Stripe(stripeSecret);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: data.email,
      line_items: [
        {
          price_data: {
            currency: "gbp",
            unit_amount: calc.depositPence,
            product_data: {
              name: `Vectoremovals ${calc.depositPercent}% Booking Deposit (${referenceCode})`,
              description: `${propertyLabel} • ${fromPostcode} → ${toPostcode} on ${data.moveDate} (Total ${formatGbp(calc.totalQuote)}; ${calc.balancePercent}% crew balance ${formatGbp(calc.balanceDue)} on move day)`,
            },
          },
          quantity: 1,
        },
      ],
      payment_intent_data: {
        capture_method: "automatic",
        metadata: {
          referenceCode,
          leadId,
          totalQuoteGbp: String(calc.totalQuote),
          depositDueGbp: String(calc.depositDueNow),
          depositPercent: String(calc.depositPercent),
          balanceDueGbp: String(calc.balanceDue),
          moveDate: data.moveDate,
          needsClearanceCrossSell: String(Boolean(data.needsClearanceCrossSell)),
        },
      },
      metadata: {
        referenceCode,
        leadId,
        totalQuoteGbp: String(calc.totalQuote),
        depositDueGbp: String(calc.depositDueNow),
        depositPercent: String(calc.depositPercent),
        moveDate: data.moveDate,
      },
      success_url: `${origin}/thank-you?ref=${encodeURIComponent(referenceCode)}&paid=1&total=${calc.totalQuote}&deposit=${calc.depositDueNow}&depositPct=${calc.depositPercent}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/quote?cancelled=1&ref=${encodeURIComponent(referenceCode)}`,
    });

    if (leadId) {
      try {
        if (isLocalDevJsonStoreEnabled()) {
          updateLocalQuoteLead(leadId, { stripeSessionId: session.id });
        } else {
          await prisma.quoteLead.update({
            where: { id: leadId },
            data: { stripeSessionId: session.id },
          });
        }
      } catch (sessionSaveErr) {
        console.warn("[api/stripe/checkout] Failed saving stripeSessionId:", sessionSaveErr);
      }
    }

    return NextResponse.json({
      ok: true,
      mode: "stripe_checkout",
      referenceCode,
      totalQuote: calc.totalQuote,
      depositDueNow: calc.depositDueNow,
      depositPercent: calc.depositPercent,
      balanceDue: calc.balanceDue,
      checkoutUrl: session.url,
    });
  } catch (error) {
    console.error("[api/stripe/checkout] Error:", error);
    return NextResponse.json(
      {
        ok: false,
        error:
          "Unable to initiate deposit checkout right now. Please call or WhatsApp us.",
      },
      { status: 500 }
    );
  }
}
