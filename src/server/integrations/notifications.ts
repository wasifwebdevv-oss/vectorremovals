import nodemailer from "nodemailer";
import type { CallbackLead, QuoteLead } from "@prisma/client";
import { BRAND, getCustomerWhatsAppUrl } from "@/config/brand";
import { stripWrappingQuotes } from "@/server/config/runtimeFlags";

function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value)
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
    from:
      stripWrappingQuotes(process.env.SMTP_FROM) || `${BRAND.name} Quotes <${user}>`,
  };
}

function getNotifyRecipients(): string[] {
  const raw =
    stripWrappingQuotes(process.env.LEAD_NOTIFY_EMAIL) ||
    stripWrappingQuotes(process.env.SMTP_USER);
  return raw
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
}

async function sendSmtpEmail(options: {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}): Promise<boolean> {
  const smtp = getSmtpConfig();
  if (!smtp) return false;

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
      connectionTimeout: 6000,
      greetingTimeout: 6000,
      socketTimeout: 8000,
    });

    await transporter.sendMail({
      from: smtp.from,
      to: options.to,
      replyTo: options.replyTo,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
    return true;
  } catch (error) {
    console.warn("[notifications] SMTP email delivery failed:", error);
    return false;
  }
}

async function sendResendEmail(options: {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
}): Promise<boolean> {
  const apiKey = stripWrappingQuotes(process.env.RESEND_API_KEY);
  if (!apiKey) return false;

  const fromAddr =
    stripWrappingQuotes(process.env.RESEND_FROM) ||
    stripWrappingQuotes(process.env.SMTP_FROM) ||
    `${BRAND.name} Quotes <onboarding@resend.dev>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddr,
        to: Array.isArray(options.to) ? options.to : [options.to],
        reply_to: options.replyTo,
        subject: options.subject,
        html: options.html,
      }),
      signal: AbortSignal.timeout(6000),
    });
    return res.ok;
  } catch (error) {
    console.warn("[notifications] Resend email failed:", error);
    return false;
  }
}

async function postWebhook(payload: Record<string, unknown>): Promise<void> {
  const url = stripWrappingQuotes(process.env.LEAD_WEBHOOK_URL);
  if (!url) return;

  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4000),
    });
  } catch (error) {
    console.warn("[notifications] Webhook delivery failed:", error);
  }
}

function formatEstimate(lead: QuoteLead): string {
  if (lead.totalQuoteGbp && lead.depositDueGbp) {
    const pct = Math.round((lead.depositRate ?? 0.18) * 100);
    return `£${lead.totalQuoteGbp.toFixed(2)} Fixed (${pct}% Deposit: £${lead.depositDueGbp.toFixed(2)})`;
  }
  if (lead.estimatedMinGbp && lead.estimatedMaxGbp) {
    return lead.estimatedMinGbp === lead.estimatedMaxGbp
      ? `£${lead.estimatedMinGbp}`
      : `£${lead.estimatedMinGbp} – £${lead.estimatedMaxGbp}`;
  }
  return "Custom quote required";
}

function buildAdminQuoteEmail(lead: QuoteLead) {
  const estimateStr = formatEstimate(lead);
  const whatsappLink = getCustomerWhatsAppUrl(
    lead.phone,
    `Hi ${lead.fullName}, following up on your ${BRAND.name} quote ${lead.referenceCode}.`
  );
  const campaignSource = lead.gclid
    ? `Google Ads (gclid: ${lead.gclid})`
    : [lead.utmSource, lead.utmMedium, lead.utmCampaign]
        .filter(Boolean)
        .join(" / ") || "Organic / Direct";

  const subject = `New Quote ${lead.referenceCode}: ${lead.fromPostcode} → ${lead.toPostcode} (${lead.fullName})`;

  const html = `
    <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 640px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: #2B0B3F; color: #ffffff; padding: 20px 24px;">
        <p style="margin: 0; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #FF6328; font-weight: bold;">
          New Quote Request • ${escapeHtml(lead.referenceCode)}
        </p>
        <h1 style="margin: 6px 0 0; font-size: 22px;">
          ${escapeHtml(lead.fromPostcode)} → ${escapeHtml(lead.toPostcode)}
        </h1>
        <p style="margin: 6px 0 0; font-size: 14px; color: #e2e8f0;">
          Guide Estimate: <strong>${escapeHtml(estimateStr)}</strong> • Date: ${escapeHtml(lead.moveDate)} (${escapeHtml(lead.preferredTime)})
        </p>
      </div>

      <div style="padding: 24px; space-y: 16px;">
        <h2 style="font-size: 15px; color: #2B0B3F; margin: 0 0 10px;">Customer Details</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 18px;">
          <tr><td style="padding: 4px 0; color: #64748b; width: 150px;">Name</td><td><strong>${escapeHtml(lead.fullName)}</strong></td></tr>
          <tr><td style="padding: 4px 0; color: #64748b;">Phone</td><td><a href="tel:${escapeHtml(lead.phone)}" style="color: #2B0B3F; font-weight: bold;">${escapeHtml(lead.phone)}</a> &nbsp;|&nbsp; <a href="${escapeHtml(whatsappLink)}" style="color: #16a34a; font-weight: bold;">WhatsApp Customer</a></td></tr>
          <tr><td style="padding: 4px 0; color: #64748b;">Email</td><td><a href="mailto:${escapeHtml(lead.email)}">${escapeHtml(lead.email)}</a></td></tr>
        </table>

        <h2 style="font-size: 15px; color: #2B0B3F; margin: 0 0 10px;">Pickup &amp; Drop-Off</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 18px; background: #f8fafc;">
          <tr>
            <td style="padding: 10px; border: 1px solid #e2e8f0; width: 50%; vertical-align: top;">
              <strong style="color: #2B0B3F;">Moving From</strong><br/>
              ${escapeHtml(lead.fromAddress)}<br/>
              <strong>${escapeHtml(lead.fromPostcode)}</strong><br/>
              Floor: ${escapeHtml(lead.fromFloor)} • Lift: ${escapeHtml(lead.fromLift)}
            </td>
            <td style="padding: 10px; border: 1px solid #e2e8f0; width: 50%; vertical-align: top;">
              <strong style="color: #FF6328;">Moving To</strong><br/>
              ${escapeHtml(lead.toAddress)}<br/>
              <strong>${escapeHtml(lead.toPostcode)}</strong><br/>
              Floor: ${escapeHtml(lead.toFloor)} • Lift: ${escapeHtml(lead.toLift)}
            </td>
          </tr>
        </table>

        <h2 style="font-size: 15px; color: #2B0B3F; margin: 0 0 10px;">Move &amp; Storage Scope</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 18px;">
          <tr><td style="padding: 4px 0; color: #64748b; width: 150px;">Move Type</td><td>${escapeHtml(lead.moveType)}</td></tr>
          <tr><td style="padding: 4px 0; color: #64748b;">Distance</td><td>${lead.distanceMiles !== null && lead.distanceMiles !== undefined ? `${lead.distanceMiles} miles` : "Not calculated"}</td></tr>
          <tr><td style="padding: 4px 0; color: #64748b;">Payment Status</td><td>${escapeHtml(lead.paymentStatus || "UNPAID")}</td></tr>
          <tr><td style="padding: 4px 0; color: #64748b;">Van Size</td><td>${escapeHtml(lead.vanSize)}</td></tr>
          <tr><td style="padding: 4px 0; color: #64748b;">Crew</td><td>${escapeHtml(lead.helpers)}</td></tr>
          <tr><td style="padding: 4px 0; color: #64748b;">Approx. Boxes</td><td>${lead.approxBoxes ?? "Not specified"}</td></tr>
          <tr><td style="padding: 4px 0; color: #64748b;">Add-ons</td><td>Packing: ${lead.needsPacking ? "Yes" : "No"} • Storage: ${lead.needsStorage ? "Yes" : "No"}</td></tr>
          <tr><td style="padding: 4px 0; color: #64748b; vertical-align: top;">Large Items</td><td>${escapeHtml(lead.largeItems || "None listed")}</td></tr>
          <tr><td style="padding: 4px 0; color: #64748b; vertical-align: top;">Instructions</td><td>${escapeHtml(lead.specialInstructions || "None")}</td></tr>
        </table>

        <div style="background: #f1f5f9; border-radius: 8px; padding: 12px; font-size: 12px; color: #475569;">
          <strong>Marketing Source:</strong> ${escapeHtml(campaignSource)}<br/>
          ${lead.utmTerm ? `<strong>Keyword:</strong> ${escapeHtml(lead.utmTerm)}<br/>` : ""}
          ${lead.landingPage ? `<strong>Landing Page:</strong> ${escapeHtml(lead.landingPage)}` : ""}
        </div>
      </div>
    </div>
  `;

  const text = [
    `NEW QUOTE REQUEST: ${lead.referenceCode}`,
    `Guide Estimate: ${estimateStr}`,
    `Date: ${lead.moveDate} (${lead.preferredTime})`,
    ``,
    `Customer: ${lead.fullName}`,
    `Phone: ${lead.phone}`,
    `Email: ${lead.email}`,
    ``,
    `From: ${lead.fromAddress}, ${lead.fromPostcode} (Floor: ${lead.fromFloor}, Lift: ${lead.fromLift})`,
    `To: ${lead.toAddress}, ${lead.toPostcode} (Floor: ${lead.toFloor}, Lift: ${lead.toLift})`,
    ``,
    `Move Type: ${lead.moveType} | Van: ${lead.vanSize} | Helpers: ${lead.helpers}`,
    `Boxes: ${lead.approxBoxes ?? "N/A"} | Packing: ${lead.needsPacking ? "Yes" : "No"} | Storage: ${lead.needsStorage ? "Yes" : "No"}`,
    `Large Items: ${lead.largeItems || "None"}`,
    `Instructions: ${lead.specialInstructions || "None"}`,
    `Marketing Source: ${campaignSource}`,
  ].join("\n");

  return { subject, html, text };
}

function buildCustomerQuoteEmail(lead: QuoteLead) {
  const estimateStr = formatEstimate(lead);
  const subject = `Quote Request Received (${lead.referenceCode}) — ${BRAND.name}`;

  const html = `
    <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: #2B0B3F; color: #ffffff; padding: 20px 24px;">
        <p style="margin: 0; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #FF6328; font-weight: bold;">
          ${escapeHtml(BRAND.name)} • ${escapeHtml(BRAND.tagline)}
        </p>
        <h1 style="margin: 6px 0 0; font-size: 20px;">
          Thanks ${escapeHtml(lead.fullName)}, We Have Your Quote Request!
        </h1>
      </div>
      <div style="padding: 24px; font-size: 14px; line-height: 1.6;">
        <p>Your quote reference number is <strong>${escapeHtml(lead.referenceCode)}</strong>.</p>
        <p>Our UK move coordinator is reviewing your route and access details and will send your confirmed fixed quote within <strong>2 hours</strong> (7am – 9pm).</p>
        <div style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 8px; padding: 14px; margin: 16px 0;">
          <p style="margin: 0; font-size: 12px; color: #c2410c; font-weight: bold; text-transform: uppercase;">Summary &amp; Guide Estimate</p>
          <p style="margin: 6px 0 0;">
            <strong>Route:</strong> ${escapeHtml(lead.fromPostcode)} → ${escapeHtml(lead.toPostcode)}<br/>
            <strong>Date:</strong> ${escapeHtml(lead.moveDate)} (${escapeHtml(lead.preferredTime)})<br/>
            <strong>Indicative Range:</strong> ${escapeHtml(estimateStr)}
          </p>
        </div>
        <p style="margin-bottom: 0;">Need an urgent update or want to send photos? Reply directly to this email or message us on WhatsApp.</p>
      </div>
    </div>
  `;

  const text = [
    `Hi ${lead.fullName},`,
    ``,
    `Thank you for contacting ${BRAND.name}. Your quote reference is ${lead.referenceCode}.`,
    `Route: ${lead.fromPostcode} -> ${lead.toPostcode}`,
    `Date: ${lead.moveDate} (${lead.preferredTime})`,
    `Indicative Guide Range: ${estimateStr}`,
    ``,
    `Our team will confirm your fixed quote within 2 hours (7am - 9pm).`,
  ].join("\n");

  return { subject, html, text };
}

export async function notifyNewQuoteLead(lead: QuoteLead): Promise<void> {
  const tasks: Promise<unknown>[] = [];

  const webhookUrl = stripWrappingQuotes(process.env.LEAD_WEBHOOK_URL);
  if (webhookUrl) {
    tasks.push(
      postWebhook({
        event: "quote_lead.created",
        lead,
      })
    );
  }

  const notifyRecipients = getNotifyRecipients();
  const smtp = getSmtpConfig();
  const resendKey = stripWrappingQuotes(process.env.RESEND_API_KEY);
  const adminEmail = buildAdminQuoteEmail(lead);

  if (smtp && notifyRecipients.length > 0) {
    tasks.push(
      sendSmtpEmail({
        to: notifyRecipients,
        replyTo: lead.email,
        subject: adminEmail.subject,
        html: adminEmail.html,
        text: adminEmail.text,
      })
    );

    if (process.env.SEND_CUSTOMER_CONFIRMATION !== "false") {
      const customerEmail = buildCustomerQuoteEmail(lead);
      tasks.push(
        sendSmtpEmail({
          to: lead.email,
          replyTo: notifyRecipients[0],
          subject: customerEmail.subject,
          html: customerEmail.html,
          text: customerEmail.text,
        })
      );
    }
  } else if (resendKey && notifyRecipients.length > 0) {
    tasks.push(
      sendResendEmail({
        to: notifyRecipients,
        replyTo: lead.email,
        subject: adminEmail.subject,
        html: adminEmail.html,
      })
    );

    if (process.env.SEND_CUSTOMER_CONFIRMATION !== "false") {
      const customerEmail = buildCustomerQuoteEmail(lead);
      tasks.push(
        sendResendEmail({
          to: lead.email,
          replyTo: notifyRecipients[0],
          subject: customerEmail.subject,
          html: customerEmail.html,
        })
      );
    }
  }

  await Promise.allSettled(tasks);
}

export async function notifyNewContactLead(lead: CallbackLead): Promise<void> {
  const tasks: Promise<unknown>[] = [];

  if (stripWrappingQuotes(process.env.LEAD_WEBHOOK_URL)) {
    tasks.push(
      postWebhook({
        event: "callback_lead.created",
        lead,
      })
    );
  }

  const notifyRecipients = getNotifyRecipients();
  const smtp = getSmtpConfig();
  const resendKey = stripWrappingQuotes(process.env.RESEND_API_KEY);
  const subject = `New Contact / Callback: ${lead.name} (${lead.topic})`;
  const html = `
    <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
      <div style="background: #2B0B3F; color: #ffffff; padding: 18px 24px;">
        <h2 style="margin: 0; font-size: 18px;">New Contact / Callback Enquiry</h2>
      </div>
      <div style="padding: 20px 24px; font-size: 14px; line-height: 1.6;">
        <p><strong>Name:</strong> ${escapeHtml(lead.name)}</p>
        <p><strong>Phone:</strong> <a href="tel:${escapeHtml(lead.phone)}">${escapeHtml(lead.phone)}</a></p>
        <p><strong>Email:</strong> ${escapeHtml(lead.email || "Not provided")}</p>
        <p><strong>Topic:</strong> ${escapeHtml(lead.topic)}</p>
        <p><strong>Message:</strong><br/>${escapeHtml(lead.message || "—")}</p>
      </div>
    </div>
  `;
  const text = [
    `New Contact / Callback Enquiry`,
    `Name: ${lead.name}`,
    `Phone: ${lead.phone}`,
    `Email: ${lead.email || "Not provided"}`,
    `Topic: ${lead.topic}`,
    `Message: ${lead.message || "—"}`,
  ].join("\n");

  if (smtp && notifyRecipients.length > 0) {
    tasks.push(
      sendSmtpEmail({
        to: notifyRecipients,
        replyTo: lead.email || undefined,
        subject,
        html,
        text,
      })
    );
  } else if (resendKey && notifyRecipients.length > 0) {
    tasks.push(
      sendResendEmail({
        to: notifyRecipients,
        replyTo: lead.email || undefined,
        subject,
        html,
      })
    );
  }

  await Promise.allSettled(tasks);
}
