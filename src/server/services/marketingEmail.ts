import nodemailer from "nodemailer";
import Stripe from "stripe";
import type { EmailLog, EmailTemplate, QuoteLead } from "@prisma/client";
import { BRAND, getWhatsAppUrl } from "@/config/brand";
import {
  getNormalizedStripeSecret,
  isStripeSimulatorEnabledServer,
  stripWrappingQuotes,
} from "@/server/config/runtimeFlags";
import {
  createLocalEmailLog,
  findLocalLeadByRefOrEmail,
  findLocalRecentInboundMatch,
  isLocalDevJsonStoreEnabled,
  listLocalEmailLogs,
  listLocalTemplates,
  updateLocalQuoteLead,
  upsertLocalTemplate,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";

export interface SeedEmailTemplate {
  slug: string;
  name: string;
  category: "LIFECYCLE" | "SALES" | "PROMO" | "REVIEW";
  subject: string;
  bodyText: string;
}

export const DEFAULT_EMAIL_TEMPLATES: SeedEmailTemplate[] = [
  {
    slug: "abandoned-deposit-1",
    name: "Abandoned Deposit Recovery (+1h)",
    category: "LIFECYCLE",
    subject: "Your Vectoremovals fixed quote {{referenceCode}} ({{totalQuote}}) is held",
    bodyText: `Hi {{firstName}},

Thanks for calculating your UK move from {{fromPostcode}} to {{toPostcode}} for {{moveDate}}.

We have saved your {{vehicleLabel}} slot at {{totalQuote}} fixed price ({{inventorySummary}}). You can lock in this crew and £50,000 complimentary cover anytime with a refundable {{depositDue}} booking deposit.

Click the button below to confirm your booking in under 60 seconds, or reply to this email / WhatsApp us if you have any questions about access or items.

Warm regards,
The Vectoremovals Team
{{phoneDisplay}}`,
  },
  {
    slug: "custom-quote-offer",
    name: "Custom / Bespoke Quote Offer",
    category: "SALES",
    subject: "Your Tailored Vectoremovals Quote ({{referenceCode}}) — {{totalQuote}}",
    bodyText: `Hi {{firstName}},

Thank you for sending your bespoke removal requirements for {{fromPostcode}} to {{toPostcode}} ({{moveDate}}).

Our senior move coordinator has reviewed your property details ({{inventorySummary}}) and prepared a guaranteed fixed quote of {{totalQuote}}.

• Vehicle & Crew: {{vehicleLabel}}
• Booking Deposit Due Now: {{depositDue}}
• Balance Payable on Move Day: {{balanceDue}}
• Complimentary Cover: £50,000 Goods in Transit included

Click the payment link below to lock in your crew and moving date immediately.

Warm regards,
Vectoremovals Coordinator Desk`,
  },
  {
    slug: "booking-confirmed",
    name: "Booking Receipt & Confirmation",
    category: "LIFECYCLE",
    subject: "Booking Confirmed ({{referenceCode}}) — {{moveDate}} Move Reserved",
    bodyText: `Hi {{firstName}},

Great news — your move with Vectoremovals ({{referenceCode}}) is officially booked and your Luton crew is assigned!

• Route: {{fromPostcode}} → {{toPostcode}}
• Move Date: {{moveDate}}
• Fixed Total Quote: {{totalQuote}}
• Booking Deposit Paid / Held: {{depositDue}}
• Balance Payable on Completion: {{balanceDue}}

We will send your pre-move checklist 7 days before moving day. Need to update any inventory items or send hallway photos? Just reply here or message us on WhatsApp.

Best regards,
Vectoremovals Operations`,
  },
  {
    slug: "pre-move-7day",
    name: "7-Day Pre-Move UK Checklist & Packing Upsell",
    category: "LIFECYCLE",
    subject: "7 Days To Go: Moving Checklist for {{moveDate}} ({{referenceCode}})",
    bodyText: `Hi {{firstName}},

Your move from {{fromPostcode}} to {{toPostcode}} is just 7 days away! Here is a quick UK checklist so move morning runs like clockwork:

1. Reserve street parking or council bay suspension outside both addresses where needed.
2. Keep keys, medication, chargers, and passports in one clearly labelled overnight bag.
3. Defrost fridge-freezers 24 hours before collection.
4. Need last-minute double-walled boxes, fragile packing, or wardrobe dismantling? Reply or WhatsApp us at least 48 hours ahead and we can add it directly to {{referenceCode}}.

See you soon!
The Vectoremovals Team`,
  },
  {
    slug: "pre-move-48h-balance",
    name: "48h Dispatch Reminder & Balance Link",
    category: "LIFECYCLE",
    subject: "48 Hours To Go: Dispatch Summary & Optional Balance Link ({{referenceCode}})",
    bodyText: `Hi {{firstName}},

Your Vectoremovals team is scheduled for your {{fromPostcode}} → {{toPostcode}} move on {{moveDate}}.

For convenience, you can settle the remaining move-day balance ({{balanceDue}}) online ahead of arrival using the secure link below (or pay the crew on completion as agreed).

Please keep the driveway or loading space clear before our arrival window, and reply if access codes or key pickup times have changed.

Warm regards,
Vectoremovals Dispatch`,
  },
  {
    slug: "post-move-review",
    name: "Day +1 Feedback & Google Review Request",
    category: "REVIEW",
    subject: "Thank you for moving with Vectoremovals! Quick favour ({{referenceCode}})",
    bodyText: `Hi {{firstName}},

We hope you are settling into your new home around {{toPostcode}}!

As a growing UK removals company, every 5-star review helps local families choose a crew they can trust. Could you spare 30 seconds to share how our team performed on {{moveDate}}?

Just reply to this email with any feedback, or tap our WhatsApp button if we can help with anything else (including short-term storage or family referrals).

Thank you again for choosing Vectoremovals!`,
  },
  {
    slug: "midweek-promo",
    name: "Midweek Saver & Seasonal Offer Broadcast",
    category: "PROMO",
    subject: "Save on your UK move — Midweek Saver & Priority Slots Open",
    bodyText: `Hi {{firstName}},

Still planning your move from {{fromPostcode}} to {{toPostcode}}? We still have crew capacity available and can lock in an extra 8% Midweek Saver discount on Tuesday and Wednesday moves!

Your saved reference {{referenceCode}} can be updated anytime with zero re-quoting hassle. Hit reply or click the link below to check current slot availability.

Warm regards,
Vectoremovals Bookings Team`,
  },
];

function stripHtmlEscape(val: unknown): string {
  if (val === null || val === undefined) return "";
  return String(val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSmtpConfig() {
  const host = stripWrappingQuotes(process.env.SMTP_HOST);
  const user = stripWrappingQuotes(process.env.SMTP_USER);
  const pass = stripWrappingQuotes(process.env.SMTP_PASS);
  if (!host || !user || !pass) return null;
  const port = Number(stripWrappingQuotes(process.env.SMTP_PORT) || "465");
  return {
    host,
    port: Number.isFinite(port) ? port : 465,
    secure: port === 465,
    user,
    pass,
    from: stripWrappingQuotes(process.env.SMTP_FROM) || `${BRAND.name} <${user}>`,
    replyTo: stripWrappingQuotes(process.env.SMTP_REPLY_TO) || user,
  };
}

export async function ensureDefaultTemplates(): Promise<EmailTemplate[]> {
  if (isLocalDevJsonStoreEnabled()) {
    const existing = listLocalTemplates();
    if (existing.length > 0) return existing;
    for (const seed of DEFAULT_EMAIL_TEMPLATES) {
      upsertLocalTemplate(seed);
    }
    return listLocalTemplates();
  }

  await ensureDatabaseReady();
  const count = await prisma.emailTemplate.count();
  if (count === 0) {
    for (const seed of DEFAULT_EMAIL_TEMPLATES) {
      await prisma.emailTemplate.upsert({
        where: { slug: seed.slug },
        update: {},
        create: seed,
      });
    }
  }
  return prisma.emailTemplate.findMany({ orderBy: { name: "asc" } });
}

export function getSiteBaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || "").trim();
  const unquoted = raw.replace(/^["']|["']$/g, "");
  if (unquoted) return unquoted.replace(/\/$/, "");
  return "https://vectoremovals.co.uk";
}

function formatMoney(val: number | null | undefined, fallback = "TBC"): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return fallback;
  return `£${val.toFixed(2)}`;
}

export function renderTemplateMergeTags(
  template: string,
  lead: Partial<QuoteLead>,
  extras?: { paymentLinkUrl?: string; promoCode?: string }
): string {
  const firstName = (lead.fullName || "there").trim().split(/\s+/)[0] || "there";
  const totalVal =
    lead.totalQuoteGbp ?? lead.estimatedMaxGbp ?? lead.estimatedMinGbp ?? null;
  const depositVal =
    lead.depositDueGbp ?? (totalVal ? Math.round(totalVal * 25) / 100 : null);
  const balanceVal =
    lead.balanceDueGbp ??
    (totalVal !== null && depositVal !== null
      ? Math.round((totalVal - depositVal) * 100) / 100
      : null);

  const inventorySummary = lead.inventoryItemCount
    ? `${lead.inventoryItemCount} items (${lead.inventoryVolumeM3 ?? 0} m³)`
    : lead.largeItems || lead.pickupPropertyType || lead.moveType || "Standard load";

  const replacements: Record<string, string> = {
    fullName: lead.fullName || "Valued Customer",
    firstName,
    referenceCode: lead.referenceCode || "VR-1000",
    fromPostcode: lead.fromPostcode || "Origin",
    toPostcode: lead.toPostcode || "Destination",
    moveDate: lead.moveDate || "TBC",
    vehicleLabel: lead.vehicleLabel || lead.vanSize || "Luton Van + 2 Crew",
    totalQuote: formatMoney(totalVal),
    depositDue: formatMoney(depositVal),
    balanceDue: formatMoney(balanceVal),
    inventorySummary,
    phoneDisplay: BRAND.phoneDisplay,
    paymentLink: extras?.paymentLinkUrl || `${getSiteBaseUrl()}/quote`,
    promoCode: extras?.promoCode || "",
  };

  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, key: string) => {
    return replacements[key] ?? "";
  });
}

export function buildBrandedMarketingHtml(params: {
  subject: string;
  bodyText: string;
  lead: Partial<QuoteLead>;
  paymentLinkUrl?: string | null;
  paymentButtonLabel?: string;
}): string {
  const baseUrl = getSiteBaseUrl();
  const unsubscribeUrl = `${baseUrl}/api/unsubscribe?email=${encodeURIComponent(
    params.lead.email || ""
  )}&ref=${encodeURIComponent(params.lead.referenceCode || "")}`;

  const whatsappUrl = getWhatsAppUrl(
    `Hi Vectoremovals, regarding my move ${params.lead.referenceCode || ""}`
  );

  const paragraphs = params.bodyText
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map(
      (block) =>
        `<p style="margin: 0 0 14px; line-height: 1.65; color: #1e293b;">${stripHtmlEscape(
          block
        ).replace(/\n/g, "<br/>")}</p>`
    )
    .join("");

  const paymentSection = params.paymentLinkUrl
    ? `<div style="margin: 22px 0; text-align: center;">
         <a href="${stripHtmlEscape(
           params.paymentLinkUrl
         )}" style="display: inline-block; background: #FF6328; color: #ffffff; text-decoration: none; font-weight: bold; padding: 14px 26px; border-radius: 10px; font-size: 15px;">
           ${stripHtmlEscape(params.paymentButtonLabel || "Pay Securely Online")}
         </a>
       </div>`
    : "";

  return `
    <div style="font-family: Arial, Helvetica, sans-serif; background: #f8fafc; padding: 24px 12px;">
      <div style="max-width: 620px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden;">
        <div style="background: #2B0B3F; color: #ffffff; padding: 22px 26px;">
          <p style="margin: 0; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: #FF6328; font-weight: bold;">
            ${stripHtmlEscape(BRAND.name)} • ${stripHtmlEscape(BRAND.tagline)}
          </p>
          <h1 style="margin: 6px 0 0; font-size: 20px; line-height: 1.3;">
            ${stripHtmlEscape(params.subject)}
          </h1>
          ${
            params.lead.referenceCode
              ? `<p style="margin: 6px 0 0; font-size: 12px; color: #cbd5e1;">Reference: <strong>${stripHtmlEscape(
                  params.lead.referenceCode
                )}</strong></p>`
              : ""
          }
        </div>
        <div style="padding: 26px; font-size: 14px;">
          ${paragraphs}
          ${paymentSection}
          <div style="margin-top: 22px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #475569;">
            Questions or photos to share? Call <a href="${stripHtmlEscape(
              BRAND.phoneHref
            )}" style="color: #2B0B3F; font-weight: bold;">${stripHtmlEscape(
    BRAND.phoneDisplay
  )}</a> or <a href="${stripHtmlEscape(
    whatsappUrl
  )}" style="color: #16a34a; font-weight: bold;">Message on WhatsApp</a>.
          </div>
        </div>
        <div style="background: #f1f5f9; padding: 14px 26px; font-size: 11px; color: #64748b; text-align: center;">
          ${stripHtmlEscape(BRAND.name)} • Insured UK House Removals &amp; Storage • £50,000 Cover Included<br/>
          <a href="${stripHtmlEscape(
            unsubscribeUrl
          )}" style="color: #64748b; text-decoration: underline;">Unsubscribe from marketing updates</a>
        </div>
      </div>
    </div>
  `;
}

export async function createAdminPaymentLinkForLead(params: {
  lead: QuoteLead;
  paymentType: "deposit" | "balance";
  amountGbp: number;
  originUrl?: string;
}): Promise<string> {
  const { lead, paymentType, amountGbp } = params;
  const origin = (params.originUrl || getSiteBaseUrl()).replace(/\/$/, "");
  const cleanAmount = Math.max(1, Math.round(amountGbp * 100) / 100);
  const depositPct = Math.round((lead.depositRate ?? 0.18) * 100);
  const balancePct = 100 - depositPct;
  const label =
    paymentType === "balance"
      ? `${balancePct}% Crew Balance Payment (${lead.referenceCode})`
      : `${depositPct}% Booking Deposit (${lead.referenceCode})`;
  const desc = `${lead.fromPostcode} → ${lead.toPostcode} on ${lead.moveDate}`;

  const stripeSecret = getNormalizedStripeSecret();
  if (!stripeSecret) {
    if (isStripeSimulatorEnabledServer()) {
      return `${origin}/checkout-test?ref=${encodeURIComponent(
        lead.referenceCode
      )}&paymentType=${paymentType}&total=${lead.totalQuoteGbp ?? cleanAmount}&deposit=${cleanAmount}&depositPct=${
        paymentType === "balance" ? balancePct : depositPct
      }&preauth=0&desc=${encodeURIComponent(
        desc
      )}&email=${encodeURIComponent(lead.email)}`;
    }
    return `${origin}/quote?ref=${encodeURIComponent(lead.referenceCode)}`;
  }

  const stripe = new Stripe(stripeSecret);
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: lead.email,
    line_items: [
      {
        price_data: {
          currency: "gbp",
          unit_amount: Math.round(cleanAmount * 100),
          product_data: {
            name: `${BRAND.name} ${label}`,
            description: desc,
          },
        },
        quantity: 1,
      },
    ],
    payment_intent_data: {
      capture_method: "automatic" as const,
      metadata: {
        referenceCode: lead.referenceCode,
        leadId: lead.id,
        paymentType,
        amountGbp: String(cleanAmount),
      },
    },
    metadata: {
      referenceCode: lead.referenceCode,
      leadId: lead.id,
      paymentType,
      amountGbp: String(cleanAmount),
    },
    success_url: `${origin}/thank-you?ref=${encodeURIComponent(
      lead.referenceCode
    )}&paid=1&paymentType=${paymentType}&total=${
      lead.totalQuoteGbp ?? cleanAmount
    }&deposit=${cleanAmount}&depositPct=${
      paymentType === "balance" ? balancePct : depositPct
    }&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/quote?cancelled=1&ref=${encodeURIComponent(
      lead.referenceCode
    )}`,
  });

  return session.url || `${origin}/quote`;
}

async function persistEmailLogAndStampLead(params: {
  leadId?: string | null;
  referenceCode?: string | null;
  toEmail: string;
  toName?: string | null;
  templateSlug?: string | null;
  subject: string;
  bodyPreview: string;
  direction?: "OUTBOUND" | "INBOUND" | "NOTE";
  status: string;
  campaignName?: string | null;
  paymentLinkUrl?: string | null;
  errorMessage?: string | null;
}): Promise<EmailLog> {
  const now = new Date();
  const direction = params.direction ?? "OUTBOUND";

  if (isLocalDevJsonStoreEnabled()) {
    const log = createLocalEmailLog({ ...params, direction });
    if (params.leadId && params.status !== "SKIPPED_UNSUBSCRIBED" && direction === "OUTBOUND") {
      updateLocalQuoteLead(params.leadId, { lastEmailedAt: now });
    }
    return log;
  }

  await ensureDatabaseReady();
  const log = await prisma.emailLog.create({
    data: {
      leadId: params.leadId ?? null,
      referenceCode: params.referenceCode ?? null,
      toEmail: params.toEmail,
      toName: params.toName ?? null,
      templateSlug: params.templateSlug ?? null,
      subject: params.subject,
      bodyPreview: params.bodyPreview,
      direction,
      status: params.status,
      campaignName: params.campaignName ?? null,
      paymentLinkUrl: params.paymentLinkUrl ?? null,
      errorMessage: params.errorMessage ?? null,
    },
  });

  if (params.leadId && params.status !== "SKIPPED_UNSUBSCRIBED" && direction === "OUTBOUND") {
    await prisma.quoteLead
      .update({
        where: { id: params.leadId },
        data: { lastEmailedAt: now },
      })
      .catch(() => {});
  }

  return log;
}

async function sendViaResendOrSmtp(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ status: "SENT" | "LOGGED_DEV" | "FAILED"; provider: string; errorMessage: string | null }> {
  const resendKey = stripWrappingQuotes(process.env.RESEND_API_KEY);
  const smtp = getSmtpConfig();

  if (resendKey) {
    const fromAddr =
      stripWrappingQuotes(process.env.RESEND_FROM) ||
      stripWrappingQuotes(process.env.SMTP_FROM) ||
      `${BRAND.name} <onboarding@resend.dev>`;
    const replyTo =
      stripWrappingQuotes(process.env.SMTP_REPLY_TO) ||
      stripWrappingQuotes(process.env.SMTP_USER) ||
      BRAND.email;
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddr,
          to: [params.to],
          reply_to: replyTo,
          subject: params.subject,
          html: params.html,
          text: params.text,
        }),
        signal: AbortSignal.timeout(7000),
      });
      if (res.ok) {
        return { status: "SENT", provider: "resend", errorMessage: null };
      }
      const errText = await res.text().catch(() => "");
      return {
        status: "FAILED",
        provider: "resend",
        errorMessage: `Resend HTTP ${res.status} ${errText.slice(0, 120)}`.trim(),
      };
    } catch (err) {
      return {
        status: "FAILED",
        provider: "resend",
        errorMessage: err instanceof Error ? err.message : "Resend delivery error",
      };
    }
  }

  if (smtp) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        auth: { user: smtp.user, pass: smtp.pass },
        connectionTimeout: 7000,
        greetingTimeout: 7000,
        socketTimeout: 10000,
      });
      await transporter.sendMail({
        from: smtp.from,
        to: params.to,
        replyTo: smtp.replyTo,
        subject: params.subject,
        html: params.html,
        text: params.text,
      });
      return {
        status: "SENT",
        provider: smtp.host.toLowerCase().includes("hostinger")
          ? "hostinger_smtp"
          : "smtp",
        errorMessage: null,
      };
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : "SMTP delivery error";
      let friendlyMsg = rawMsg;
      if (/535|auth/i.test(rawMsg)) {
        friendlyMsg = `Hostinger login failed (check SMTP_USER & SMTP_PASS mailbox password): ${rawMsg}`;
      } else if (/553|sender/i.test(rawMsg)) {
        friendlyMsg = `Sender address rejected (SMTP_FROM must match SMTP_USER on Hostinger): ${rawMsg}`;
      }
      return {
        status: "FAILED",
        provider: "smtp",
        errorMessage: friendlyMsg,
      };
    }
  }

  if (process.env.NODE_ENV === "production") {
    return {
      status: "FAILED",
      provider: "none",
      errorMessage: "No Hostinger Email (SMTP) or Resend key is configured yet.",
    };
  }

  return { status: "LOGGED_DEV", provider: "dev_simulator", errorMessage: null };
}

export async function sendTestOfficeEmail(toEmail: string): Promise<{
  ok: boolean;
  status: string;
  provider: string;
  message: string;
}> {
  const subject = `${BRAND.name} — Live Email Connection Test`;
  const bodyText = `This is a test email from your Vectoremovals Operations Hub (${getSiteBaseUrl()}).\n\nYour office email sending is active and ready to send customer quotes & booking confirmations.`;
  const html = buildBrandedMarketingHtml({
    subject,
    bodyText,
    lead: { email: toEmail, referenceCode: "TEST" },
  });

  const res = await sendViaResendOrSmtp({
    to: toEmail,
    subject,
    html,
    text: bodyText,
  });

  if (res.status === "SENT") {
    return {
      ok: true,
      status: res.status,
      provider: res.provider,
      message: `Test email sent cleanly to ${toEmail}.`,
    };
  }
  if (res.status === "LOGGED_DEV") {
    return {
      ok: true,
      status: res.status,
      provider: res.provider,
      message: `Local Test Mode active — email verified without live SMTP credentials (${toEmail}).`,
    };
  }
  return {
    ok: false,
    status: res.status,
    provider: res.provider,
    message: res.errorMessage || "Could not send test email.",
  };
}

export function stripQuotedEmailReply(rawText: string): string {
  const lines = rawText.replace(/\r\n/g, "\n").split("\n");
  const cleaned: string[] = [];
  for (const line of lines) {
    if (
      /^on .+ wrote:$/i.test(line.trim()) ||
      /^-----original message-----/i.test(line.trim()) ||
      /^from:\s.+@/i.test(line.trim())
    ) {
      break;
    }
    if (line.trim().startsWith(">")) continue;
    cleaned.push(line);
  }
  const joined = cleaned.join("\n").trim();
  return (joined || rawText.trim()).slice(0, 1500);
}

export async function ingestInboundCustomerReply(params: {
  fromEmail: string;
  fromName?: string | null;
  toAddress?: string | null;
  subject: string;
  bodyText: string;
}): Promise<{ matched: boolean; deduplicated?: boolean; leadId?: string; referenceCode?: string }> {
  const refMatch = `${params.toAddress || ""} ${params.subject} ${params.bodyText}`.match(
    /\bVR-\d{4,6}\b/i
  );
  const extractedRef = refMatch ? refMatch[0].toUpperCase() : null;
  const senderEmail = params.fromEmail.trim().toLowerCase();
  const cleanPreview = stripQuotedEmailReply(params.bodyText).slice(0, 800);
  const cleanSubject = params.subject.trim() || "Customer Reply";

  if (isLocalDevJsonStoreEnabled()) {
    const lead = findLocalLeadByRefOrEmail(extractedRef, senderEmail);
    if (!lead) return { matched: false };

    if (findLocalRecentInboundMatch(lead.id, cleanSubject, cleanPreview)) {
      return { matched: true, deduplicated: true, leadId: lead.id, referenceCode: lead.referenceCode };
    }

    createLocalEmailLog({
      leadId: lead.id,
      referenceCode: lead.referenceCode,
      toEmail: lead.email,
      toName: params.fromName || lead.fullName,
      templateSlug: "inbound-reply",
      subject: cleanSubject,
      bodyPreview: cleanPreview,
      direction: "INBOUND",
      status: "RECEIVED",
    });

    updateLocalQuoteLead(lead.id, {
      hasUnreadReply: true,
      lastRepliedAt: new Date(),
      ...(lead.status === "NEW" ? { status: "CONTACTED" } : {}),
    });

    return { matched: true, leadId: lead.id, referenceCode: lead.referenceCode };
  }

  await ensureDatabaseReady();

  let lead = extractedRef
    ? await prisma.quoteLead.findUnique({ where: { referenceCode: extractedRef } })
    : null;
  if (!lead && senderEmail) {
    lead = await prisma.quoteLead.findFirst({
      where: { email: senderEmail },
      orderBy: { createdAt: "desc" },
    });
  }
  if (!lead) return { matched: false };

  const existingDup = await prisma.emailLog.findFirst({
    where: {
      leadId: lead.id,
      direction: "INBOUND",
      subject: cleanSubject,
      bodyPreview: cleanPreview,
    },
  });
  if (existingDup) {
    return { matched: true, deduplicated: true, leadId: lead.id, referenceCode: lead.referenceCode };
  }

  await prisma.emailLog.create({
    data: {
      leadId: lead.id,
      referenceCode: lead.referenceCode,
      toEmail: lead.email,
      toName: params.fromName || lead.fullName,
      templateSlug: "inbound-reply",
      subject: cleanSubject,
      bodyPreview: cleanPreview,
      direction: "INBOUND",
      status: "RECEIVED",
    },
  });

  await prisma.quoteLead.update({
    where: { id: lead.id },
    data: {
      hasUnreadReply: true,
      lastRepliedAt: new Date(),
      ...(lead.status === "NEW" ? { status: "CONTACTED" } : {}),
    },
  });

  return { matched: true, leadId: lead.id, referenceCode: lead.referenceCode };
}

export async function deliverMarketingEmail(params: {
  lead: QuoteLead;
  subject: string;
  bodyText: string;
  templateSlug?: string | null;
  campaignName?: string | null;
  paymentLinkUrl?: string | null;
  paymentButtonLabel?: string;
  isMarketingBroadcast?: boolean;
}): Promise<EmailLog> {
  const { lead, subject, bodyText } = params;

  if (params.isMarketingBroadcast && (!lead.marketingOptIn || lead.unsubscribedAt)) {
    return persistEmailLogAndStampLead({
      leadId: lead.id,
      referenceCode: lead.referenceCode,
      toEmail: lead.email,
      toName: lead.fullName,
      templateSlug: params.templateSlug,
      subject,
      bodyPreview: bodyText.slice(0, 500),
      direction: "OUTBOUND",
      status: "SKIPPED_UNSUBSCRIBED",
      campaignName: params.campaignName,
      paymentLinkUrl: params.paymentLinkUrl,
    });
  }

  const html = buildBrandedMarketingHtml({
    subject,
    bodyText,
    lead,
    paymentLinkUrl: params.paymentLinkUrl,
    paymentButtonLabel: params.paymentButtonLabel,
  });

  const result = await sendViaResendOrSmtp({
    to: lead.email,
    subject,
    html,
    text: bodyText,
  });

  return persistEmailLogAndStampLead({
    leadId: lead.id,
    referenceCode: lead.referenceCode,
    toEmail: lead.email,
    toName: lead.fullName,
    templateSlug: params.templateSlug,
    subject,
    bodyPreview: bodyText.slice(0, 600),
    direction: "OUTBOUND",
    status: result.status,
    campaignName: params.campaignName,
    paymentLinkUrl: params.paymentLinkUrl,
    errorMessage: result.errorMessage,
  });
}

export async function sendBookingPaymentReceiptEmail(
  lead: QuoteLead,
  paymentStatus: "PRE_AUTHORIZED" | "PAID" | "BALANCE_PAID" | "REFUNDED"
): Promise<EmailLog | null> {
  if (!lead.email || lead.email.endsWith("@vectoremovals.local")) {
    return null;
  }

  const templateSlug =
    paymentStatus === "BALANCE_PAID"
      ? "balance-paid-receipt"
      : paymentStatus === "REFUNDED"
      ? "deposit-refunded-receipt"
      : paymentStatus === "PRE_AUTHORIZED"
      ? "booking-preauth-receipt"
      : "booking-confirmed";

  if (isLocalDevJsonStoreEnabled()) {
    const dup = listLocalEmailLogs({ limit: 200 }).find(
      (log) =>
        log.leadId === lead.id &&
        log.templateSlug === templateSlug &&
        (log.status === "SENT" || log.status === "LOGGED_DEV")
    );
    if (dup) return dup;
  } else {
    await ensureDatabaseReady();
    const dup = await prisma.emailLog.findFirst({
      where: {
        leadId: lead.id,
        templateSlug,
        status: { in: ["SENT", "LOGGED_DEV"] },
      },
    });
    if (dup) return dup;
  }

  const firstName = (lead.fullName || "there").trim().split(/\s+/)[0] || "there";
  const totalStr = lead.totalQuoteGbp !== null ? `£${lead.totalQuoteGbp.toFixed(2)}` : "as agreed";
  const depStr = lead.depositDueGbp !== null ? `£${lead.depositDueGbp.toFixed(2)}` : "deposit";
  const balStr = lead.balanceDueGbp !== null ? `£${lead.balanceDueGbp.toFixed(2)}` : "£0.00";

  let subject = "";
  let bodyText = "";

  if (paymentStatus === "BALANCE_PAID") {
    subject = `Move Paid in Full (${lead.referenceCode}) — Thank You | ${BRAND.name}`;
    bodyText = `Hi ${firstName},\n\nThank you — your remaining balance for move ${lead.referenceCode} (${lead.fromPostcode} → ${lead.toPostcode} on ${lead.moveDate}) is now marked PAID IN FULL (${totalStr}).\n\nThank you for moving with Vectoremovals! Reply to this email anytime if you need a copy for your records.\n\nWarm regards,\nThe Vectoremovals Team`;
  } else if (paymentStatus === "REFUNDED") {
    subject = `Booking Deposit Refunded (${lead.referenceCode}) | ${BRAND.name}`;
    bodyText = `Hi ${firstName},\n\nWe have issued a refund of your booking deposit (${depStr}) for quote ${lead.referenceCode} (${lead.fromPostcode} → ${lead.toPostcode}).\n\nCard refunds normally appear back in your bank account within 5–10 working days depending on your bank.\n\nIf you still need help moving or would like to rearrange dates, just reply to this email or message us on WhatsApp.\n\nWarm regards,\nVectoremovals Support`;
  } else if (paymentStatus === "PRE_AUTHORIZED") {
    subject = `Booking Slot Reserved (${lead.referenceCode}) — ${depStr} Card Hold Placed`;
    bodyText = `Hi ${firstName},\n\nGreat news — we have received your card pre-authorisation hold of ${depStr} for move ${lead.referenceCode} (${lead.fromPostcode} → ${lead.toPostcode} on ${lead.moveDate}).\n\n• Total Fixed Price: ${totalStr}\n• Card Hold Placed Now: ${depStr} (only charged once our dispatcher confirms your crew)\n• Remaining Move-Day Balance: ${balStr}\n\nOur dispatcher will confirm your crew shortly. Reply to this email anytime with hallway photos or updates.\n\nWarm regards,\nVectoremovals Dispatch Team`;
  } else {
    subject = `Booking Confirmed (${lead.referenceCode}) — Deposit Received | ${BRAND.name}`;
    bodyText = `Hi ${firstName},\n\nYour move with Vectoremovals (${lead.referenceCode}) is confirmed and your deposit of ${depStr} is paid!\n\n• Route: ${lead.fromPostcode} → ${lead.toPostcode}\n• Move Date: ${lead.moveDate} (${lead.preferredTime})\n• Vehicle & Crew: ${lead.vehicleLabel || lead.vanSize}\n• Remaining Move-Day Balance: ${balStr}\n\nIf anything changes before move day, reply directly to this email or WhatsApp us.\n\nWarm regards,\nVectoremovals Operations`;
  }

  return deliverMarketingEmail({
    lead,
    subject,
    bodyText,
    templateSlug,
    isMarketingBroadcast: false,
  });
}
