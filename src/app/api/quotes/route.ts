import { NextResponse } from "next/server";
import {
  createLocalQuoteLead,
  generateLocalReferenceCode,
  isLocalDevJsonStoreEnabled,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";
import { notifyNewQuoteLead } from "@/server/integrations/notifications";
import { calculateBallparkEstimate } from "@/server/services/estimator";
import { resolveRegionalPricing } from "@/lib/quoteCalculator";
import { generateReferenceCode } from "@/server/services/reference";
import { quoteSubmissionSchema } from "@/server/validation/leads";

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
    const parsed = quoteSubmissionSchema.safeParse(body);

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const firstMessage =
        Object.values(fieldErrors).flat().find(Boolean) ||
        "Please check your quote details and try again.";

      return NextResponse.json(
        {
          ok: false,
          error: firstMessage,
          issues: fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const estimate = calculateBallparkEstimate({
      vanSize: data.vanSize,
      helpers: data.helpers,
      moveType: data.moveType,
      fromFloor: data.fromFloor,
      fromLift: data.fromLift,
      toFloor: data.toFloor,
      toLift: data.toLift,
      needsPacking: data.needsPacking,
      needsStorage: data.needsStorage,
    });

    const attr = data.attribution ?? {};
    const region = resolveRegionalPricing(data.fromPostcode);
    const customSummary = [
      data.isCustomQuote ? "Custom Quote (Circuit Breaker)" : null,
      data.distanceMiles !== undefined ? `Distance: ${data.distanceMiles} mi` : null,
      data.roomCount !== undefined ? `Rooms: ${data.roomCount} (£0/room)` : null,
      data.circuitBreakerReasons?.length
        ? `Triggers: ${data.circuitBreakerReasons.join("; ")}`
        : null,
      data.hasOverloadSpaces ? "Includes loft/garage/shed contents" : null,
      data.needsClearanceCrossSell ? "[CLEARANCE CROSS-SELL REQUESTED]" : null,
    ]
      .filter(Boolean)
      .join(" | ");

    const mergedInstructions = [customSummary, data.specialInstructions]
      .filter(Boolean)
      .join("\n");

    const leadPayload = {
      internalNotes: data.isCustomQuote ? customSummary || "Custom Quote" : undefined,
      fullName: data.fullName,
      phone: data.phone,
      email: data.email,
      moveDate: data.moveDate,
      preferredTime: data.preferredTime,
      fromAddress: data.fromAddress,
      fromPostcode: data.fromPostcode.toUpperCase(),
      fromFloor: data.fromFloor,
      fromLift: data.fromLift,
      toAddress: data.toAddress,
      toPostcode: data.toPostcode.toUpperCase(),
      toFloor: data.toFloor,
      toLift: data.toLift,
      moveType: data.moveType,
      pickupPropertyType: data.pickupPropertyType ?? null,
      dropoffPropertyType: data.dropoffPropertyType ?? null,
      vanSize: data.vanSize,
      vehicleLabel: data.vehicleLabel ?? null,
      helpers: data.helpers,
      largeItems: data.largeItems,
      approxBoxes: data.approxBoxes,
      inventoryItemCount: data.inventoryItemCount ?? 0,
      inventoryVolumeM3: data.inventoryVolumeM3 ?? null,
      inventoryJson: data.inventoryJson ?? null,
      needsStorage: data.needsStorage,
      needsPacking: data.needsPacking,
      specialInstructions: mergedInstructions || undefined,
      estimatedMinGbp: data.isCustomQuote ? null : estimate?.minGbp,
      estimatedMaxGbp: data.isCustomQuote ? null : estimate?.maxGbp,
      distanceMiles: data.distanceMiles ?? null,
      pickupLongCarry: data.pickupLongCarry,
      dropoffLongCarry: data.dropoffLongCarry,
      dismantleCount: data.dismantleCount,
      hasSpecialtyItems: data.hasSpecialtyItems,
      hasOverloadSpaces: data.hasOverloadSpaces,
      isCustomQuote: data.isCustomQuote,
      circuitBreakerReasons: data.circuitBreakerReasons?.length
        ? data.circuitBreakerReasons.join("; ")
        : null,
      packageTier: data.packageTier ?? "standard",
      regionalMultiplier: region.multiplier,
      needsClearanceCrossSell: data.needsClearanceCrossSell ?? false,
      paymentStatus: data.isCustomQuote ? "CUSTOM_PENDING" : "UNPAID",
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

    if (isLocalDevJsonStoreEnabled()) {
      const referenceCode = generateLocalReferenceCode();
      const lead = createLocalQuoteLead({
        referenceCode,
        ...leadPayload,
      });

      await notifyNewQuoteLead(lead);

      return NextResponse.json(
        {
          ok: true,
          id: lead.id,
          referenceCode: lead.referenceCode,
          estimate,
          mode: "local_dev_json",
        },
        { status: 201 }
      );
    }

    await ensureDatabaseReady();
    const referenceCode = await generateReferenceCode();
    const lead = await prisma.quoteLead.create({
      data: {
        referenceCode,
        ...leadPayload,
      },
    });

    await notifyNewQuoteLead(lead);

    return NextResponse.json(
      {
        ok: true,
        id: lead.id,
        referenceCode: lead.referenceCode,
        estimate,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[api/quotes] Failed to create quote lead:", error);

    const code =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      typeof (error as { code?: unknown }).code === "string"
        ? (error as { code: string }).code
        : undefined;

    return NextResponse.json(
      {
        ok: false,
        error:
          "Unable to submit your quote right now. Please call or WhatsApp us.",
        ...(code ? { code } : {}),
      },
      { status: 500 }
    );
  }
}
