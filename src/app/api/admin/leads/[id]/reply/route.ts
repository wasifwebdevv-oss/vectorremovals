import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/server/auth/admin";
import {
  createLocalEmailLog,
  getLocalQuoteLeadById,
  isLocalDevJsonStoreEnabled,
  updateLocalQuoteLead,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";

const logReplySchema = z.object({
  direction: z.enum(["INBOUND", "NOTE"]).default("NOTE"),
  channel: z.enum(["Phone", "WhatsApp", "Email"]).default("WhatsApp"),
  message: z.string().trim().min(1, "Please type the message or call summary").max(3000),
});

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
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }

  const parsed = logReplySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Please write a message first." },
      { status: 400 }
    );
  }

  const { direction, channel, message } = parsed.data;
  const subject =
    direction === "INBOUND"
      ? `Customer Reply (${channel})`
      : `${channel} Call / Chat Note`;

  if (isLocalDevJsonStoreEnabled()) {
    const lead = getLocalQuoteLeadById(id);
    if (!lead) {
      return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
    }

    const log = createLocalEmailLog({
      leadId: lead.id,
      referenceCode: lead.referenceCode,
      toEmail: lead.email,
      toName: lead.fullName,
      templateSlug: `manual-${channel.toLowerCase()}`,
      subject,
      bodyPreview: message,
      direction,
      status: direction === "INBOUND" ? "RECEIVED" : "LOGGED",
    });

    if (direction === "INBOUND") {
      updateLocalQuoteLead(lead.id, {
        lastRepliedAt: new Date(),
        ...(lead.status === "NEW" ? { status: "CONTACTED" } : {}),
      });
    }

    return NextResponse.json({ ok: true, log }, { status: 201 });
  }

  await ensureDatabaseReady();
  const lead = await prisma.quoteLead.findUnique({ where: { id } });
  if (!lead) {
    return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
  }

  const log = await prisma.emailLog.create({
    data: {
      leadId: lead.id,
      referenceCode: lead.referenceCode,
      toEmail: lead.email,
      toName: lead.fullName,
      templateSlug: `manual-${channel.toLowerCase()}`,
      subject,
      bodyPreview: message,
      direction,
      status: direction === "INBOUND" ? "RECEIVED" : "LOGGED",
    },
  });

  if (direction === "INBOUND") {
    await prisma.quoteLead.update({
      where: { id: lead.id },
      data: {
        lastRepliedAt: new Date(),
        ...(lead.status === "NEW" ? { status: "CONTACTED" } : {}),
      },
    });
  }

  return NextResponse.json({ ok: true, log }, { status: 201 });
}
