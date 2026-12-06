import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/server/auth/admin";
import {
  createLocalQuoteLead,
  generateLocalReferenceCode,
  getLocalCallbackById,
  isLocalDevJsonStoreEnabled,
  updateLocalCallbackStatus,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";
import { generateReferenceCode } from "@/server/services/reference";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const local = isLocalDevJsonStoreEnabled();
  if (!local) await ensureDatabaseReady();

  const cb = local
    ? getLocalCallbackById(id)
    : await prisma.callbackLead.findUnique({ where: { id } });

  if (!cb) {
    return NextResponse.json({ ok: false, error: "Callback not found" }, { status: 404 });
  }

  const noteText = [cb.topic ? `Topic: ${cb.topic}` : null, cb.message || null]
    .filter(Boolean)
    .join(" — ");

  const leadPayload = {
    status: "NEW",
    internalNotes: noteText || null,
    fullName: cb.name,
    phone: cb.phone,
    email: cb.email || "callback@vectoremovals.local",
    moveDate: "To be confirmed",
    preferredTime: "Flexible",
    fromAddress: "To be confirmed",
    fromPostcode: "TBC",
    fromFloor: "ground-or-lift",
    fromLift: "standard",
    toAddress: "To be confirmed",
    toPostcode: "TBC",
    toFloor: "ground-or-lift",
    toLift: "standard",
    moveType: "2bed",
    pickupPropertyType: "2-Bed Flat / House",
    dropoffPropertyType: "2-Bed Flat / House",
    vanSize: "luton-van",
    vehicleLabel: "2–3 Crew + Luton / Maxi Van",
    helpers: "driver-2-helpers",
    isCustomQuote: false,
    paymentStatus: "UNPAID",
    gclid: cb.gclid,
    gbraid: cb.gbraid,
    wbraid: cb.wbraid,
    utmSource: cb.utmSource || "callback-converted",
    utmMedium: cb.utmMedium,
    utmCampaign: cb.utmCampaign,
    landingPage: cb.landingPage,
    referrer: cb.referrer,
  };

  if (local) {
    const referenceCode = generateLocalReferenceCode();
    const lead = createLocalQuoteLead({ referenceCode, ...leadPayload });
    updateLocalCallbackStatus(cb.id, "CONVERTED");
    return NextResponse.json({ ok: true, lead }, { status: 201 });
  }

  const referenceCode = await generateReferenceCode();
  const lead = await prisma.quoteLead.create({
    data: { referenceCode, ...leadPayload },
  });
  await prisma.callbackLead.update({
    where: { id: cb.id },
    data: { status: "CONVERTED" },
  });

  return NextResponse.json({ ok: true, lead }, { status: 201 });
}
