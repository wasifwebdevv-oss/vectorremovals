import { NextResponse } from "next/server";
import { summarizeInventoryJsonForPricing } from "@/config/inventoryCatalog";
import type { AccessLevelId, PropertySizeId } from "@/config/quotePricing";
import {
  calculateFunnelQuote,
  normalizeUkPostcode,
  resolveRegionalPricing,
} from "@/lib/quoteCalculator";
import {
  createLocalQuoteLead,
  generateLocalReferenceCode,
  getLocalQuoteLeadById,
  isLocalDevJsonStoreEnabled,
  updateLocalQuoteLead,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";
import { notifyNewQuoteLead } from "@/server/integrations/notifications";
import { calculateBallparkEstimate } from "@/server/services/estimator";
import { generateReferenceCode } from "@/server/services/reference";
import { quoteSubmissionSchema } from "@/server/validation/leads";

function resolveValidPropertySize(raw: string): PropertySizeId {
  if (
    raw === "studio-1bed" ||
    raw === "2bed" ||
    raw === "3bed" ||
    raw === "4bed-plus" ||
    raw === "commercial"
  ) {
    return raw;
  }
  return "2bed";
}

function resolveValidAccessLevel(raw: string): AccessLevelId {
  if (raw === "ground-or-lift" || raw === "stairs-1-2" || raw === "stairs-3-plus") {
    return raw;
  }
  return "ground-or-lift";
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
    const normalizedFromPostcode = normalizeUkPostcode(data.fromPostcode);
    const normalizedToPostcode = normalizeUkPostcode(data.toPostcode);
    const region = resolveRegionalPricing(normalizedFromPostcode);

    let priceUnlockCalc: ReturnType<typeof calculateFunnelQuote> | null = null;
    if (data.isPriceUnlockLead) {
      const parsedCounts = summarizeInventoryJsonForPricing(data.inventoryJson);
      const resolvedTier = data.packageTier ?? (data.needsPacking ? "premium" : "standard");
      priceUnlockCalc = calculateFunnelQuote({
        fromPostcode: normalizedFromPostcode,
        toPostcode: normalizedToPostcode,
        distanceMiles: data.distanceMiles ?? 0,
        propertySize: resolveValidPropertySize(data.moveType),
        pricingMode: data.pricingMode,
        roomCount: data.roomCount,
        extraVans: data.extraVans,
        bulkyItemCount: parsedCounts?.bulkyItemCount ?? data.bulkyItemCount,
        largeBoxCount: parsedCounts?.largeBoxCount ?? data.largeBoxCount,
        mediumBoxCount: parsedCounts?.mediumBoxCount ?? data.mediumBoxCount,
        smallBoxOrItemCount:
          parsedCounts?.smallBoxOrItemCount ?? data.smallBoxOrItemCount,
        totalBoxCount: parsedCounts?.totalBoxCount ?? data.totalBoxCount,
        pickupAccess: resolveValidAccessLevel(data.fromFloor),
        pickupLongCarry: data.pickupLongCarry,
        dropoffAccess: resolveValidAccessLevel(data.toFloor),
        dropoffLongCarry: data.dropoffLongCarry,
        fullPacking: data.needsPacking || resolvedTier === "premium",
        packageTier: resolvedTier,
        totalVolumeM3:
          data.inventoryVolumeM3 && data.inventoryVolumeM3 > 0
            ? data.inventoryVolumeM3
            : undefined,
        dismantleCount: data.dismantleCount,
        hasSpecialtyItems: data.hasSpecialtyItems,
        hasOverloadSpaces: data.hasOverloadSpaces,
        needsClearanceCrossSell: data.needsClearanceCrossSell,
        moveDate: /^\d{4}-\d{2}-\d{2}$/.test(data.moveDate) ? data.moveDate : "",
      });
    }

    const customSummary = [
      data.isCustomQuote ? "Custom Quote (Circuit Breaker)" : null,
      data.isPriceUnlockLead
        ? "Unlocked instant prices on /quote (follow up if not booked)"
        : null,
      data.distanceMiles !== undefined ? `Distance: ${data.distanceMiles} mi` : null,
      data.roomCount !== undefined ? `Rooms: ${data.roomCount} (£0/room)` : null,
      data.extraVans > 0
        ? `Extra Vans Added: +${data.extraVans} Luton van & mover`
        : null,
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

    const leadStatus = data.isPriceUnlockLead ? "PRICE_CHECKED" : "NEW";

    const leadPayload = {
      status: leadStatus,
      internalNotes: data.isCustomQuote
        ? customSummary || "Custom Quote"
        : data.isPriceUnlockLead
        ? "Price checked on /quote — customer unlocked quote before completing booking"
        : undefined,
      fullName: data.fullName,
      phone: data.phone,
      email: data.email,
      moveDate: data.moveDate,
      preferredTime: data.preferredTime,
      fromAddress: data.fromAddress,
      fromPostcode: normalizedFromPostcode,
      fromFloor: data.fromFloor,
      fromLift: data.fromLift,
      toAddress: data.toAddress,
      toPostcode: normalizedToPostcode,
      toFloor: data.toFloor,
      toLift: data.toLift,
      moveType: data.moveType,
      pickupPropertyType: data.pickupPropertyType ?? null,
      dropoffPropertyType: data.dropoffPropertyType ?? null,
      vanSize: priceUnlockCalc?.vanSizeSlug ?? data.vanSize,
      vehicleLabel: priceUnlockCalc?.vehicleLabel ?? data.vehicleLabel ?? null,
      helpers: priceUnlockCalc?.helpersSlug ?? data.helpers,
      largeItems: data.largeItems,
      approxBoxes: data.approxBoxes,
      inventoryItemCount: data.inventoryItemCount ?? 0,
      inventoryVolumeM3: data.inventoryVolumeM3 ?? null,
      inventoryJson: data.inventoryJson ?? null,
      needsStorage: data.needsStorage,
      needsPacking: data.needsPacking,
      specialInstructions: mergedInstructions || undefined,
      estimatedMinGbp: priceUnlockCalc
        ? Math.round(priceUnlockCalc.totalQuote)
        : data.isCustomQuote
        ? null
        : estimate?.minGbp,
      estimatedMaxGbp: priceUnlockCalc
        ? Math.round(priceUnlockCalc.totalQuote)
        : data.isCustomQuote
        ? null
        : estimate?.maxGbp,
      distanceMiles: data.distanceMiles ?? null,
      pickupLongCarry: data.pickupLongCarry,
      dropoffLongCarry: data.dropoffLongCarry,
      dismantleCount: data.dismantleCount,
      hasSpecialtyItems: data.hasSpecialtyItems,
      hasOverloadSpaces: data.hasOverloadSpaces,
      isCustomQuote: data.isPriceUnlockLead ? false : data.isCustomQuote,
      circuitBreakerReasons: data.circuitBreakerReasons?.length
        ? data.circuitBreakerReasons.join("; ")
        : null,
      packageTier: data.packageTier ?? "standard",
      regionalMultiplier: region.multiplier,
      needsClearanceCrossSell: data.needsClearanceCrossSell ?? false,
      ...(priceUnlockCalc
        ? {
            depositRate: priceUnlockCalc.commissionRate,
            peakMultiplier: priceUnlockCalc.peakMultiplier,
            peakReason: priceUnlockCalc.peakReason,
            totalQuoteGbp: priceUnlockCalc.totalQuote,
            depositDueGbp: priceUnlockCalc.depositDueNow,
            balanceDueGbp: priceUnlockCalc.balanceDue,
          }
        : {}),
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
      if (data.existingLeadId) {
        const existing = getLocalQuoteLeadById(data.existingLeadId);
        if (existing) {
          const updated = updateLocalQuoteLead(existing.id, leadPayload);
          if (updated) {
            if (!data.isPriceUnlockLead && existing.status === "PRICE_CHECKED") {
              await notifyNewQuoteLead(updated);
            }
            return NextResponse.json(
              {
                ok: true,
                id: updated.id,
                referenceCode: updated.referenceCode,
                estimate,
                updated: true,
                mode: "local_dev_json",
              },
              { status: 200 }
            );
          }
        }
      }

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

    if (data.existingLeadId) {
      const existing = await prisma.quoteLead.findUnique({
        where: { id: data.existingLeadId },
      });
      if (existing) {
        const updated = await prisma.quoteLead.update({
          where: { id: existing.id },
          data: leadPayload,
        });
        if (!data.isPriceUnlockLead && existing.status === "PRICE_CHECKED") {
          await notifyNewQuoteLead(updated);
        }
        return NextResponse.json(
          {
            ok: true,
            id: updated.id,
            referenceCode: updated.referenceCode,
            estimate,
            updated: true,
          },
          { status: 200 }
        );
      }
    }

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
