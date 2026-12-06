import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/server/auth/admin";
import {
  deleteLocalQuoteLead,
  isLocalDevJsonStoreEnabled,
  updateLocalQuoteLead,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";
import { leadUpdateSchema } from "@/server/validation/leads";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }
  const parsed = leadUpdateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid update payload" },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  const parsedBalancePaidAt =
    payload.balancePaidAt === undefined
      ? undefined
      : payload.balancePaidAt === null
      ? null
      : new Date(payload.balancePaidAt);

  if (isLocalDevJsonStoreEnabled()) {
    const updated = updateLocalQuoteLead(id, {
      ...payload,
      ...(parsedBalancePaidAt !== undefined
        ? { balancePaidAt: parsedBalancePaidAt }
        : {}),
    });
    if (!updated) {
      return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, lead: updated });
  }

  await ensureDatabaseReady();

  try {
    const updated = await prisma.quoteLead.update({
      where: { id },
      data: {
        ...(payload.status ? { status: payload.status } : {}),
        ...(payload.internalNotes !== undefined
          ? { internalNotes: payload.internalNotes }
          : {}),
        ...(payload.fullName !== undefined ? { fullName: payload.fullName } : {}),
        ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
        ...(payload.email !== undefined ? { email: payload.email } : {}),
        ...(payload.fromAddress !== undefined
          ? { fromAddress: payload.fromAddress }
          : {}),
        ...(payload.fromPostcode !== undefined
          ? { fromPostcode: payload.fromPostcode }
          : {}),
        ...(payload.fromFloor !== undefined ? { fromFloor: payload.fromFloor } : {}),
        ...(payload.fromLift !== undefined ? { fromLift: payload.fromLift } : {}),
        ...(payload.toAddress !== undefined ? { toAddress: payload.toAddress } : {}),
        ...(payload.toPostcode !== undefined ? { toPostcode: payload.toPostcode } : {}),
        ...(payload.toFloor !== undefined ? { toFloor: payload.toFloor } : {}),
        ...(payload.toLift !== undefined ? { toLift: payload.toLift } : {}),
        ...(payload.moveType !== undefined ? { moveType: payload.moveType } : {}),
        ...(payload.pickupPropertyType !== undefined
          ? { pickupPropertyType: payload.pickupPropertyType }
          : {}),
        ...(payload.dropoffPropertyType !== undefined
          ? { dropoffPropertyType: payload.dropoffPropertyType }
          : {}),
        ...(payload.vanSize !== undefined ? { vanSize: payload.vanSize } : {}),
        ...(payload.vehicleLabel !== undefined
          ? { vehicleLabel: payload.vehicleLabel }
          : {}),
        ...(payload.helpers !== undefined ? { helpers: payload.helpers } : {}),
        ...(payload.largeItems !== undefined ? { largeItems: payload.largeItems } : {}),
        ...(payload.inventoryItemCount !== undefined
          ? { inventoryItemCount: payload.inventoryItemCount }
          : {}),
        ...(payload.inventoryVolumeM3 !== undefined
          ? { inventoryVolumeM3: payload.inventoryVolumeM3 }
          : {}),
        ...(payload.inventoryJson !== undefined
          ? { inventoryJson: payload.inventoryJson }
          : {}),
        ...(payload.needsPacking !== undefined
          ? { needsPacking: payload.needsPacking }
          : {}),
        ...(payload.estimatedMinGbp !== undefined
          ? { estimatedMinGbp: payload.estimatedMinGbp }
          : {}),
        ...(payload.estimatedMaxGbp !== undefined
          ? { estimatedMaxGbp: payload.estimatedMaxGbp }
          : {}),
        ...(payload.distanceMiles !== undefined
          ? { distanceMiles: payload.distanceMiles }
          : {}),
        ...(payload.pickupLongCarry !== undefined
          ? { pickupLongCarry: payload.pickupLongCarry }
          : {}),
        ...(payload.dropoffLongCarry !== undefined
          ? { dropoffLongCarry: payload.dropoffLongCarry }
          : {}),
        ...(payload.dismantleCount !== undefined
          ? { dismantleCount: payload.dismantleCount }
          : {}),
        ...(payload.hasSpecialtyItems !== undefined
          ? { hasSpecialtyItems: payload.hasSpecialtyItems }
          : {}),
        ...(payload.hasOverloadSpaces !== undefined
          ? { hasOverloadSpaces: payload.hasOverloadSpaces }
          : {}),
        ...(payload.isCustomQuote !== undefined
          ? { isCustomQuote: payload.isCustomQuote }
          : {}),
        ...(payload.circuitBreakerReasons !== undefined
          ? { circuitBreakerReasons: payload.circuitBreakerReasons }
          : {}),
        ...(payload.regionalMultiplier !== undefined
          ? { regionalMultiplier: payload.regionalMultiplier }
          : {}),
        ...(payload.depositRate !== undefined
          ? { depositRate: payload.depositRate }
          : {}),
        ...(payload.peakMultiplier !== undefined
          ? { peakMultiplier: payload.peakMultiplier }
          : {}),
        ...(payload.peakReason !== undefined ? { peakReason: payload.peakReason } : {}),
        ...(payload.followUpDate !== undefined
          ? { followUpDate: payload.followUpDate }
          : {}),
        ...(payload.totalQuoteGbp !== undefined
          ? { totalQuoteGbp: payload.totalQuoteGbp }
          : {}),
        ...(payload.depositDueGbp !== undefined
          ? { depositDueGbp: payload.depositDueGbp }
          : {}),
        ...(payload.balanceDueGbp !== undefined
          ? { balanceDueGbp: payload.balanceDueGbp }
          : {}),
        ...(payload.paymentStatus ? { paymentStatus: payload.paymentStatus } : {}),
        ...(payload.paymentMethod !== undefined
          ? { paymentMethod: payload.paymentMethod }
          : {}),
        ...(parsedBalancePaidAt !== undefined
          ? { balancePaidAt: parsedBalancePaidAt }
          : {}),
        ...(payload.assignedDriver !== undefined
          ? { assignedDriver: payload.assignedDriver }
          : {}),
        ...(payload.assignedVan !== undefined
          ? { assignedVan: payload.assignedVan }
          : {}),
        ...(payload.checklistJson !== undefined
          ? { checklistJson: payload.checklistJson }
          : {}),
        ...(payload.lostReason !== undefined ? { lostReason: payload.lostReason } : {}),
        ...(payload.moveDate ? { moveDate: payload.moveDate } : {}),
        ...(payload.preferredTime ? { preferredTime: payload.preferredTime } : {}),
        ...(payload.packageTier ? { packageTier: payload.packageTier } : {}),
        ...(payload.needsClearanceCrossSell !== undefined
          ? { needsClearanceCrossSell: payload.needsClearanceCrossSell }
          : {}),
        ...(payload.hasUnreadReply !== undefined
          ? { hasUnreadReply: payload.hasUnreadReply }
          : {}),
        ...(payload.marketingOptIn !== undefined
          ? { marketingOptIn: payload.marketingOptIn }
          : {}),
      },
    });
    return NextResponse.json({ ok: true, lead: updated });
  } catch {
    return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  if (isLocalDevJsonStoreEnabled()) {
    const deleted = deleteLocalQuoteLead(id);
    if (!deleted) {
      return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  }

  await ensureDatabaseReady();

  try {
    await prisma.quoteLead.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
  }
}
