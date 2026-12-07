import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/server/auth/admin";
import {
  getAllLocalQuoteLeads,
  isLocalDevJsonStoreEnabled,
  listLocalEmailLogs,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";

export async function GET() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const local = isLocalDevJsonStoreEnabled();
  if (!local) await ensureDatabaseReady();

  const leads = local
    ? getAllLocalQuoteLeads()
    : await prisma.quoteLead.findMany({ orderBy: { createdAt: "desc" } });

  const emailLogs = local
    ? listLocalEmailLogs({ limit: 250 })
    : await prisma.emailLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 250,
      });

  const leadValue = (q: (typeof leads)[number]) =>
    q.totalQuoteGbp ?? q.estimatedMaxGbp ?? q.estimatedMinGbp ?? 0;

  const stageNames = [
    "NEW",
    "PRICE_CHECKED",
    "CONTACTED",
    "QUOTED",
    "BOOKED",
    "COMPLETED",
    "LOST",
  ] as const;
  const pipeline = stageNames.map((stage) => {
    const rows = leads.filter((l) => l.status === stage);
    const totalValueGbp = rows.reduce((acc, r) => acc + leadValue(r), 0);
    return {
      stage,
      count: rows.length,
      totalValueGbp: Math.round(totalValueGbp * 100) / 100,
    };
  });

  const bookedOrDone = leads.filter(
    (l) => l.status === "BOOKED" || l.status === "COMPLETED"
  );
  const confirmedRevenueGbp = bookedOrDone.reduce(
    (acc, r) => acc + leadValue(r),
    0
  );
  const depositsCollectedGbp = bookedOrDone.reduce((acc, r) => {
    if (r.paymentStatus === "BALANCE_PAID") {
      return acc + leadValue(r);
    }
    if (
      r.paymentStatus === "PAID" ||
      r.paymentStatus === "SIMULATED_PAID" ||
      r.paymentStatus === "PRE_AUTHORIZED"
    ) {
      return acc + (r.depositDueGbp ?? 0);
    }
    return acc;
  }, 0);

  // Source / Campaign ROI breakdown
  const sourceMap = new Map<
    string,
    { source: string; leads: number; booked: number; revenueGbp: number }
  >();
  for (const lead of leads) {
    const key = lead.utmCampaign
      ? `Campaign: ${lead.utmCampaign}`
      : lead.gclid || lead.gbraid || lead.wbraid
      ? "Google Ads (gclid/Auto)"
      : lead.utmSource
      ? `Source: ${lead.utmSource}`
      : "Direct / Organic";

    const entry = sourceMap.get(key) || {
      source: key,
      leads: 0,
      booked: 0,
      revenueGbp: 0,
    };
    entry.leads += 1;
    if (lead.status === "BOOKED" || lead.status === "COMPLETED") {
      entry.booked += 1;
      entry.revenueGbp += leadValue(lead);
    }
    sourceMap.set(key, entry);
  }

  const sourceBreakdown = Array.from(sourceMap.values())
    .sort((a, b) => b.leads - a.leads)
    .slice(0, 12);

  // Package tier distribution
  const packageCounts = {
    standard: leads.filter((l) => !l.packageTier || l.packageTier === "standard").length,
    plus: leads.filter((l) => l.packageTier === "plus").length,
    premium: leads.filter((l) => l.packageTier === "premium").length,
  };

  // Hot follow-up items
  const nowMs = Date.now();
  const hotQueue = {
    uncontactedNew: leads.filter((l) => l.status === "NEW").length,
    unpaidQuoted: leads.filter(
      (l) => l.status === "QUOTED" && l.paymentStatus === "UNPAID"
    ).length,
    customPending: leads.filter(
      (l) => l.isCustomQuote && l.status !== "BOOKED" && l.status !== "LOST"
    ).length,
    recentlyCreated24h: leads.filter(
      (l) => nowMs - l.createdAt.getTime() <= 86_400_000
    ).length,
  };

  // Move calendar entries (upcoming or booked dates)
  const calendar = leads
    .filter((l) => /^\d{4}-\d{2}-\d{2}$/.test(l.moveDate) && l.status !== "LOST")
    .sort((a, b) => a.moveDate.localeCompare(b.moveDate))
    .slice(0, 60)
    .map((l) => ({
      id: l.id,
      referenceCode: l.referenceCode,
      moveDate: l.moveDate,
      preferredTime: l.preferredTime,
      fullName: l.fullName,
      fromPostcode: l.fromPostcode,
      toPostcode: l.toPostcode,
      vehicleLabel: l.vehicleLabel || l.vanSize,
      status: l.status,
      paymentStatus: l.paymentStatus,
      totalQuoteGbp: leadValue(l),
    }));

  const volumes = leads
    .map((l) => l.inventoryVolumeM3)
    .filter((v): v is number => typeof v === "number" && v > 0);
  const avgVolumeM3 =
    volumes.length > 0
      ? Math.round(
          (volumes.reduce((sum, v) => sum + v, 0) / volumes.length) * 10
        ) / 10
      : 0;

  return NextResponse.json({
    ok: true,
    summary: {
      totalLeads: leads.length,
      bookedCount: bookedOrDone.length,
      conversionRatePct:
        leads.length > 0
          ? Math.round((bookedOrDone.length / leads.length) * 1000) / 10
          : 0,
      confirmedRevenueGbp: Math.round(confirmedRevenueGbp * 100) / 100,
      depositsCollectedGbp: Math.round(depositsCollectedGbp * 100) / 100,
      avgVolumeM3,
      emailsSentTotal: emailLogs.filter((e) => e.status !== "SKIPPED_UNSUBSCRIBED")
        .length,
    },
    pipeline,
    sourceBreakdown,
    packageCounts,
    hotQueue,
    calendar,
  });
}
