import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/server/auth/admin";
import {
  isLocalDevJsonStoreEnabled,
  listLocalLeads,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";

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
    return NextResponse.json({
      ok: true,
      ...localData,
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
          ],
        }
      : {}),
  };

  const [quotes, callbacks, allQuotes] = await Promise.all([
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
  ]);

  const stats = {
    totalQuotes: allQuotes.length,
    newQuotes: allQuotes.filter((q) => q.status === "NEW").length,
    bookedQuotes: allQuotes.filter((q) => q.status === "BOOKED").length,
    googleAdsLeads: allQuotes.filter((q) => q.gclid || q.wbraid || q.gbraid).length,
    totalCallbacks: callbacks.length,
  };

  return NextResponse.json({
    ok: true,
    quotes,
    callbacks,
    stats,
    storageMode: "mysql",
  });
}
