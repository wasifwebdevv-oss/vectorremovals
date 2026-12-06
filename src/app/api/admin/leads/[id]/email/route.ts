import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/server/auth/admin";
import {
  getLocalQuoteLeadById,
  isLocalDevJsonStoreEnabled,
  updateLocalQuoteLead,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";
import {
  createAdminPaymentLinkForLead,
  deliverMarketingEmail,
  renderTemplateMergeTags,
} from "@/server/services/marketingEmail";

const sendLeadEmailSchema = z.object({
  subject: z.string().trim().min(2).max(200),
  bodyText: z.string().trim().min(5).max(8000),
  templateSlug: z.string().trim().max(80).optional(),
  includePaymentLink: z.enum(["none", "deposit", "balance"]).default("none"),
  customTotalQuoteGbp: z.number().min(50).max(50000).optional(),
  markAsQuoted: z.boolean().optional().default(false),
});

function getRequestOrigin(request: Request): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl) return envUrl.replace(/\/$/, "");
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = sendLeadEmailSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Please provide a valid subject and message." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const localMode = isLocalDevJsonStoreEnabled();

  if (!localMode) {
    await ensureDatabaseReady();
  }

  let lead = localMode
    ? getLocalQuoteLeadById(id)
    : await prisma.quoteLead.findUnique({ where: { id } });

  if (!lead) {
    return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
  }

  const depositRate = lead.depositRate ?? 0.18;
  const depositPct = Math.round(depositRate * 100);
  const balancePct = 100 - depositPct;

  // Optional custom quote total override (e.g., for 4+ bed / commercial / piano custom quotes)
  if (data.customTotalQuoteGbp !== undefined) {
    const total = Math.round(data.customTotalQuoteGbp * 100) / 100;
    const deposit = Math.round(total * depositRate * 100) / 100;
    const balance = Math.round((total - deposit) * 100) / 100;
    const nextStatus = data.markAsQuoted ? "QUOTED" : lead.status;

    if (localMode) {
      lead =
        updateLocalQuoteLead(lead.id, {
          status: nextStatus,
          totalQuoteGbp: total,
          depositDueGbp: deposit,
          balanceDueGbp: balance,
          paymentStatus: lead.paymentStatus === "CUSTOM_PENDING" ? "UNPAID" : lead.paymentStatus,
        }) || lead;
    } else {
      lead = await prisma.quoteLead.update({
        where: { id: lead.id },
        data: {
          status: nextStatus,
          totalQuoteGbp: total,
          depositDueGbp: deposit,
          balanceDueGbp: balance,
          estimatedMinGbp: Math.round(total),
          estimatedMaxGbp: Math.round(total),
          paymentStatus:
            lead.paymentStatus === "CUSTOM_PENDING" ? "UNPAID" : lead.paymentStatus,
        },
      });
    }
  } else if (data.markAsQuoted && lead.status === "NEW") {
    lead = localMode
      ? updateLocalQuoteLead(lead.id, { status: "QUOTED" }) || lead
      : await prisma.quoteLead.update({
          where: { id: lead.id },
          data: { status: "QUOTED" },
        });
  }

  let paymentLinkUrl: string | null = null;
  let paymentButtonLabel = `Pre-Authorise ${depositPct}% Deposit Now`;

  if (data.includePaymentLink !== "none") {
    const total =
      lead.totalQuoteGbp ?? lead.estimatedMaxGbp ?? lead.estimatedMinGbp ?? 500;
    const deposit = lead.depositDueGbp ?? Math.round(total * depositRate * 100) / 100;
    const balance = lead.balanceDueGbp ?? Math.round((total - deposit) * 100) / 100;
    const amountGbp = data.includePaymentLink === "balance" ? balance : deposit;
    paymentButtonLabel =
      data.includePaymentLink === "balance"
        ? `Pay ${balancePct}% Remaining Balance (£${amountGbp.toFixed(2)})`
        : `Pre-Authorise ${depositPct}% Deposit Now (£${amountGbp.toFixed(2)})`;

    try {
      paymentLinkUrl = await createAdminPaymentLinkForLead({
        lead,
        paymentType: data.includePaymentLink,
        amountGbp,
        originUrl: getRequestOrigin(request),
      });
    } catch (stripeErr) {
      console.warn("[api/admin/leads/email] Payment link generation error:", stripeErr);
    }
  }

  const renderedSubject = renderTemplateMergeTags(data.subject, lead, {
    paymentLinkUrl: paymentLinkUrl || undefined,
  });
  const renderedBody = renderTemplateMergeTags(data.bodyText, lead, {
    paymentLinkUrl: paymentLinkUrl || undefined,
  });

  const emailLog = await deliverMarketingEmail({
    lead,
    subject: renderedSubject,
    bodyText: renderedBody,
    templateSlug: data.templateSlug ?? "direct-admin-email",
    paymentLinkUrl,
    paymentButtonLabel,
    isMarketingBroadcast: false,
  });

  return NextResponse.json({
    ok: true,
    emailLog,
    lead,
    paymentLinkUrl,
  });
}
