import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/server/auth/admin";
import {
  getAllLocalQuoteLeads,
  isLocalDevJsonStoreEnabled,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const leads = isLocalDevJsonStoreEnabled()
    ? getAllLocalQuoteLeads()
    : (await ensureDatabaseReady(),
      await prisma.quoteLead.findMany({
        orderBy: { createdAt: "desc" },
      }));

  const headers = [
    "referenceCode",
    "createdAt",
    "status",
    "fullName",
    "phone",
    "email",
    "moveType",
    "pickupPropertyType",
    "dropoffPropertyType",
    "vanSize",
    "vehicleLabel",
    "packageTier",
    "inventoryItemCount",
    "inventoryVolumeM3",
    "helpers",
    "moveDate",
    "fromPostcode",
    "toPostcode",
    "distanceMiles",
    "congestionFeeGbp",
    "midweekSavingsGbp",
    "estimatedMinGbp",
    "estimatedMaxGbp",
    "totalQuoteGbp",
    "depositDueGbp",
    "balanceDueGbp",
    "paymentStatus",
    "paymentMethod",
    "assignedDriver",
    "assignedVan",
    "lostReason",
    "needsClearanceCrossSell",
    "peakMultiplier",
    "isCustomQuote",
    "dismantleCount",
    "hasSpecialtyItems",
    "marketingOptIn",
    "stripeSessionId",
    "gclid",
    "gbraid",
    "wbraid",
    "utmSource",
    "utmMedium",
    "utmCampaign",
    "utmTerm",
    "landingPage",
  ];

  const rows = leads.map((lead) =>
    [
      lead.referenceCode,
      lead.createdAt.toISOString(),
      lead.status,
      lead.fullName,
      lead.phone,
      lead.email,
      lead.moveType,
      lead.pickupPropertyType,
      lead.dropoffPropertyType,
      lead.vanSize,
      lead.vehicleLabel,
      lead.packageTier,
      lead.inventoryItemCount,
      lead.inventoryVolumeM3,
      lead.helpers,
      lead.moveDate,
      lead.fromPostcode,
      lead.toPostcode,
      lead.distanceMiles,
      lead.congestionFeeGbp,
      lead.midweekSavingsGbp,
      lead.estimatedMinGbp,
      lead.estimatedMaxGbp,
      lead.totalQuoteGbp,
      lead.depositDueGbp,
      lead.balanceDueGbp,
      lead.paymentStatus,
      lead.paymentMethod,
      lead.assignedDriver,
      lead.assignedVan,
      lead.lostReason,
      lead.needsClearanceCrossSell,
      lead.peakMultiplier,
      lead.isCustomQuote,
      lead.dismantleCount,
      lead.hasSpecialtyItems,
      lead.marketingOptIn,
      lead.stripeSessionId,
      lead.gclid,
      lead.gbraid,
      lead.wbraid,
      lead.utmSource,
      lead.utmMedium,
      lead.utmCampaign,
      lead.utmTerm,
      lead.landingPage,
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  const csv = [headers.join(","), ...rows].join("\r\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vectoremovals-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
