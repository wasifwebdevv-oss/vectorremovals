import { NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import {
  createLocalQuoteLead,
  generateLocalReferenceCode,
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
import {
  PROPERTY_OPTIONS,
  type AccessLevelId,
  type PropertySizeId,
} from "@/config/quotePricing";

const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name").max(120),
  phone: z.string().trim().min(7, "Please enter a valid UK phone number").max(30),
  email: z.string().trim().email("Please enter a valid email address").max(160),
  fromAddress: z.string().trim().min(3, "Please enter your pickup street address").max(250),
  toAddress: z.string().trim().min(3, "Please enter your drop-off street address").max(250),

  fromPostcode: z.string().trim().min(2).max(15),
  toPostcode: z.string().trim().min(2).max(15),
  distanceMiles: z.number().min(0).max(1500),
  propertySize: z.enum(["studio-1bed", "2bed", "3bed", "4bed-plus", "commercial"]),
  pickupAccess: z.enum(["ground-or-lift", "stairs-1-2", "stairs-3-plus"]),
  pickupLongCarry: z.boolean(),
  dropoffAccess: z.enum(["ground-or-lift", "stairs-1-2", "stairs-3-plus"]),
  dropoffLongCarry: z.boolean(),
  fullPacking: z.boolean(),
  dismantleCount: z.number().int().min(0).max(10),
  hasSpecialtyItems: z.boolean(),
  moveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please choose a valid moving date"),
  preferredTime: z.string().trim().min(1).max(60),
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
  try {
    const body = await request.json();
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

    // Recompute all pricing strictly on the server
    const calc = calculateFunnelQuote({
      fromPostcode,
      toPostcode,
      distanceMiles: data.distanceMiles,
      propertySize: data.propertySize as PropertySizeId,
      pickupAccess: data.pickupAccess as AccessLevelId,
      pickupLongCarry: data.pickupLongCarry,
      dropoffAccess: data.dropoffAccess as AccessLevelId,
      dropoffLongCarry: data.dropoffLongCarry,
      fullPacking: data.fullPacking,
      dismantleCount: data.dismantleCount,
      hasSpecialtyItems: data.hasSpecialtyItems,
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
      internalNotes: [
        `Automated 6-Step Funnel Quote`,
        `Total: ${formatGbp(calc.totalQuote)} | 25% Deposit: ${formatGbp(calc.depositDueNow)}`,
        `Base (${propertyLabel}): ${formatGbp(calc.baseRate)}, Distance (${data.distanceMiles} mi): ${formatGbp(calc.distanceFee)}`,
        `Access: Pickup ${formatGbp(calc.pickupAccessFee)} / Drop-off ${formatGbp(calc.dropoffAccessFee)}`,
        `Extras: Packing ${formatGbp(calc.packingFee)}, Dismantling (${data.dismantleCount}): ${formatGbp(calc.dismantleFee)}`,
        `Multiplier: ${calc.peakReason} (${calc.peakAdjustment >= 0 ? "+" : ""}${formatGbp(calc.peakAdjustment)})`,
      ].join(" | "),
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
      vanSize: "luton-van",
      helpers: "driver-1-helper",
      largeItems: data.dismantleCount
        ? `${data.dismantleCount} item(s) to dismantle/reassemble`
        : undefined,
      needsPacking: data.fullPacking,
      needsStorage: false,
      specialInstructions: `Distance: ${data.distanceMiles} mi | Peak rule: ${calc.peakReason}`,
      estimatedMinGbp: Math.round(calc.totalQuote),
      estimatedMaxGbp: Math.round(calc.totalQuote),
      distanceMiles: data.distanceMiles,
      pickupLongCarry: data.pickupLongCarry,
      dropoffLongCarry: data.dropoffLongCarry,
      dismantleCount: data.dismantleCount,
      hasSpecialtyItems: data.hasSpecialtyItems,
      isCustomQuote: false,
      peakMultiplier: calc.peakMultiplier,
      peakReason: calc.peakReason,
      totalQuoteGbp: calc.totalQuote,
      depositDueGbp: calc.depositDueNow,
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
        referenceCode = generateLocalReferenceCode();
        const lead = createLocalQuoteLead({
          referenceCode,
          ...quoteLeadData,
        });
        leadId = lead.id;
        await notifyNewQuoteLead(lead);
      } else {
        await ensureDatabaseReady();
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
    } catch (dbErr) {
      console.warn("[api/stripe/checkout] Non-fatal DB save error:", dbErr);
    }

    const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim();
    const origin = getOrigin(request);

    if (!stripeSecret) {
      const useDevSimulator =
        process.env.STRIPE_TEST_MODE === "true" ||
        process.env.NODE_ENV !== "production";

      if (useDevSimulator) {
        const desc = `${propertyLabel} • ${fromPostcode} → ${toPostcode} on ${data.moveDate}`;
        const devCheckoutUrl = `/checkout-test?ref=${encodeURIComponent(
          referenceCode
        )}&total=${calc.totalQuote}&deposit=${calc.depositDueNow}&desc=${encodeURIComponent(
          desc
        )}&email=${encodeURIComponent(data.email)}`;

        return NextResponse.json({
          ok: true,
          mode: "stripe_dev_simulator",
          referenceCode,
          totalQuote: calc.totalQuote,
          depositDueNow: calc.depositDueNow,
          redirectUrl: devCheckoutUrl,
        });
      }

      const pendingUrl = `/thank-you?ref=${encodeURIComponent(referenceCode)}&stripe=pending&total=${calc.totalQuote}&deposit=${calc.depositDueNow}`;
      return NextResponse.json({
        ok: true,
        mode: "stripe_unconfigured",
        referenceCode,
        totalQuote: calc.totalQuote,
        depositDueNow: calc.depositDueNow,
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
              name: `Vectoremovals 25% Booking Deposit (${referenceCode})`,
              description: `${propertyLabel} • ${fromPostcode} → ${toPostcode} on ${data.moveDate} (Total quote ${formatGbp(calc.totalQuote)})`,
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        referenceCode,
        leadId,
        totalQuoteGbp: String(calc.totalQuote),
        depositDueGbp: String(calc.depositDueNow),
        moveDate: data.moveDate,
      },
      success_url: `${origin}/thank-you?ref=${encodeURIComponent(referenceCode)}&paid=1&total=${calc.totalQuote}&deposit=${calc.depositDueNow}&session_id={CHECKOUT_SESSION_ID}`,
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
