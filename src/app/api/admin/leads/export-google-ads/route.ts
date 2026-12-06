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

function formatGoogleAdsTimestamp(date: Date): string {
  // Google Ads Offline Conversions format: yyyy-MM-dd HH:mm:ss+00:00
  return date.toISOString().replace("T", " ").slice(0, 19) + "+00:00";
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

  const bookedAdLeads = leads.filter(
    (lead) =>
      Boolean(lead.gclid) &&
      (lead.status === "BOOKED" ||
        lead.status === "COMPLETED" ||
        lead.paymentStatus === "PAID")
  );

  const headers = [
    "Google Click ID",
    "Conversion Name",
    "Conversion Time",
    "Conversion Value",
    "Conversion Currency",
    "Order ID",
  ];

  const rows = bookedAdLeads.map((lead) => {
    const valueGbp =
      lead.totalQuoteGbp ?? lead.estimatedMaxGbp ?? lead.estimatedMinGbp ?? 0;
    return [
      lead.gclid,
      "Vectoremovals Booked Move",
      formatGoogleAdsTimestamp(lead.updatedAt),
      valueGbp.toFixed(2),
      "GBP",
      lead.referenceCode,
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  const csv = [headers.join(","), ...rows].join("\r\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vectoremovals-google-ads-conversions-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
    },
  });
}
