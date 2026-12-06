import type { QuoteLead } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/server/auth/admin";
import {
  getAllLocalQuoteLeads,
  isLocalDevJsonStoreEnabled,
  listLocalEmailLogs,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";
import {
  deliverMarketingEmail,
  renderTemplateMergeTags,
} from "@/server/services/marketingEmail";

export type SegmentKey =
  | "ALL_OPTED_IN"
  | "UNPAID_QUOTES"
  | "CUSTOM_PENDING"
  | "BOOKED_UPCOMING"
  | "COMPLETED_REVIEW"
  | "GOOGLE_ADS_LEADS";

const broadcastSchema = z.object({
  segment: z.enum([
    "ALL_OPTED_IN",
    "UNPAID_QUOTES",
    "CUSTOM_PENDING",
    "BOOKED_UPCOMING",
    "COMPLETED_REVIEW",
    "GOOGLE_ADS_LEADS",
  ]),
  campaignName: z.string().trim().min(2).max(100),
  templateSlug: z.string().trim().max(80).optional(),
  subject: z.string().trim().min(2).max(200),
  bodyText: z.string().trim().min(5).max(8000),
  promoCode: z.string().trim().max(40).optional(),
  postcodePrefix: z.string().trim().max(6).optional(),
});

function filterLeadsBySegment(
  leads: QuoteLead[],
  segment: SegmentKey,
  postcodePrefix?: string
): QuoteLead[] {
  const prefix = postcodePrefix?.trim().toUpperCase();
  const optedIn = leads.filter((l) => {
    if (!l.marketingOptIn || l.unsubscribedAt) return false;
    if (prefix && !l.fromPostcode.toUpperCase().startsWith(prefix)) return false;
    return true;
  });

  switch (segment) {
    case "UNPAID_QUOTES":
      return optedIn.filter(
        (l) =>
          (l.status === "QUOTED" || l.status === "NEW" || l.status === "CONTACTED") &&
          l.paymentStatus === "UNPAID"
      );
    case "CUSTOM_PENDING":
      return optedIn.filter(
        (l) => l.isCustomQuote || l.paymentStatus === "CUSTOM_PENDING"
      );
    case "BOOKED_UPCOMING":
      return optedIn.filter((l) => l.status === "BOOKED");
    case "COMPLETED_REVIEW":
      return optedIn.filter((l) => l.status === "COMPLETED");
    case "GOOGLE_ADS_LEADS":
      return optedIn.filter((l) => Boolean(l.gclid || l.gbraid || l.wbraid));
    case "ALL_OPTED_IN":
    default:
      return optedIn;
  }
}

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

  const logs = local
    ? listLocalEmailLogs({ limit: 100 })
    : await prisma.emailLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
      });

  const segmentCounts: Record<SegmentKey, number> = {
    ALL_OPTED_IN: filterLeadsBySegment(leads, "ALL_OPTED_IN").length,
    UNPAID_QUOTES: filterLeadsBySegment(leads, "UNPAID_QUOTES").length,
    CUSTOM_PENDING: filterLeadsBySegment(leads, "CUSTOM_PENDING").length,
    BOOKED_UPCOMING: filterLeadsBySegment(leads, "BOOKED_UPCOMING").length,
    COMPLETED_REVIEW: filterLeadsBySegment(leads, "COMPLETED_REVIEW").length,
    GOOGLE_ADS_LEADS: filterLeadsBySegment(leads, "GOOGLE_ADS_LEADS").length,
  };

  return NextResponse.json({
    ok: true,
    segmentCounts,
    logs,
    unsubscribedCount: leads.filter((l) => !l.marketingOptIn || l.unsubscribedAt)
      .length,
  });
}

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const rawBody = await request.json();
  const parsed = broadcastSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Please check campaign fields and try again." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const local = isLocalDevJsonStoreEnabled();
  if (!local) await ensureDatabaseReady();

  const leads = local
    ? getAllLocalQuoteLeads()
    : await prisma.quoteLead.findMany({ orderBy: { createdAt: "desc" } });

  const recipients = filterLeadsBySegment(
    leads,
    data.segment,
    data.postcodePrefix
  );

  // Deduplicate by lowercase email so a customer with multiple quotes isn't emailed twice in 1 blast
  const seenEmails = new Set<string>();
  const uniqueRecipients = recipients.filter((lead) => {
    const key = lead.email.trim().toLowerCase();
    if (seenEmails.has(key)) return false;
    seenEmails.add(key);
    return true;
  });

  let sentCount = 0;
  let loggedDevCount = 0;
  let failedCount = 0;

  for (const lead of uniqueRecipients.slice(0, 100)) {
    const renderedSubject = renderTemplateMergeTags(data.subject, lead, {
      promoCode: data.promoCode,
    });
    const renderedBody = renderTemplateMergeTags(data.bodyText, lead, {
      promoCode: data.promoCode,
    });

    const result = await deliverMarketingEmail({
      lead,
      subject: renderedSubject,
      bodyText: renderedBody,
      templateSlug: data.templateSlug ?? "campaign-broadcast",
      campaignName: data.campaignName,
      isMarketingBroadcast: true,
    });

    if (result.status === "SENT") sentCount += 1;
    else if (result.status === "LOGGED_DEV") loggedDevCount += 1;
    else if (result.status === "FAILED") failedCount += 1;
  }

  return NextResponse.json({
    ok: true,
    targetedCount: uniqueRecipients.length,
    sentCount,
    loggedDevCount,
    failedCount,
  });
}
