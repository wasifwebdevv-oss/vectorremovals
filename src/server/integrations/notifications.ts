import type { CallbackLead, QuoteLead } from "@prisma/client";

async function postWebhook(payload: Record<string, unknown>) {
  const url = process.env.LEAD_WEBHOOK_URL;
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

async function sendResendEmail(subject: string, html: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.LEAD_NOTIFY_EMAIL;
  if (!apiKey || !to) return;

  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Vectoremovals Quotes <onboarding@resend.dev>",
        to: [to],
        subject,
        html,
      }),
      signal: AbortSignal.timeout(4000),
    });
  } catch (error) {
    console.warn("[notifications] Resend email failed:", error);
  }
}

export async function notifyNewQuoteLead(lead: QuoteLead): Promise<void> {
  const tasks: Promise<void>[] = [];

  if (process.env.LEAD_WEBHOOK_URL) {
    tasks.push(
      postWebhook({
        event: "quote_lead.created",
        lead,
      })
    );
  }

  if (process.env.RESEND_API_KEY && process.env.LEAD_NOTIFY_EMAIL) {
    const campaignBadge = lead.gclid
      ? `Google Ads (gclid: ${lead.gclid})`
      : lead.utmCampaign || "Organic / Direct";

    tasks.push(
      sendResendEmail(
        `New Quote ${lead.referenceCode}: ${lead.fromPostcode} → ${lead.toPostcode} (${lead.fullName})`,
        `
          <h2>New Vectoremovals Quote Request (${lead.referenceCode})</h2>
          <p><strong>Customer:</strong> ${lead.fullName} | ${lead.phone} | ${lead.email}</p>
          <p><strong>Route:</strong> ${lead.fromPostcode} → ${lead.toPostcode}</p>
          <p><strong>Date:</strong> ${lead.moveDate} (${lead.preferredTime})</p>
          <p><strong>Scope:</strong> ${lead.moveType} | ${lead.vanSize} | ${lead.helpers}</p>
          <p><strong>Guide Estimate:</strong> £${lead.estimatedMinGbp ?? "?"} – £${lead.estimatedMaxGbp ?? "?"}</p>
          <p><strong>Marketing Source:</strong> ${campaignBadge}</p>
        `
      )
    );
  }

  await Promise.allSettled(tasks);
}

export async function notifyNewContactLead(lead: CallbackLead): Promise<void> {
  const tasks: Promise<void>[] = [];

  if (process.env.LEAD_WEBHOOK_URL) {
    tasks.push(
      postWebhook({
        event: "callback_lead.created",
        lead,
      })
    );
  }

  if (process.env.RESEND_API_KEY && process.env.LEAD_NOTIFY_EMAIL) {
    tasks.push(
      sendResendEmail(
        `New Callback / Contact Enquiry: ${lead.name} (${lead.topic})`,
        `
          <h2>New Callback / Contact Enquiry</h2>
          <p><strong>Name:</strong> ${lead.name}</p>
          <p><strong>Phone:</strong> ${lead.phone}</p>
          <p><strong>Email:</strong> ${lead.email || "Not provided"}</p>
          <p><strong>Topic:</strong> ${lead.topic}</p>
          <p><strong>Message:</strong> ${lead.message || "—"}</p>
        `
      )
    );
  }

  await Promise.allSettled(tasks);
}
