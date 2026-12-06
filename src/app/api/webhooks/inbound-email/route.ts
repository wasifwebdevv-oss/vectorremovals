import { NextResponse } from "next/server";
import { ingestInboundCustomerReply } from "@/server/services/marketingEmail";

function extractEmailAddress(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const match = raw.match(/<([^>]+@[^>]+)>/);
  return (match ? match[1] : raw).trim().toLowerCase();
}

export async function POST(request: Request) {
  const expectedSecret = process.env.INBOUND_EMAIL_SECRET?.trim();
  if (expectedSecret) {
    const { searchParams } = new URL(request.url);
    const provided =
      request.headers.get("x-inbound-secret")?.trim() ||
      searchParams.get("secret")?.trim();
    if (provided !== expectedSecret) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  // Support Resend webhook (`data` wrapper), Postmark (`FromFull`/`TextBody`), and flat payloads
  const payload =
    body.data && typeof body.data === "object"
      ? (body.data as Record<string, unknown>)
      : body;

  const fromEmail =
    extractEmailAddress(payload.from) ||
    extractEmailAddress(payload.From) ||
    extractEmailAddress(
      (payload.FromFull as { Email?: string } | undefined)?.Email
    );

  const fromName =
    (typeof payload.fromName === "string" && payload.fromName) ||
    (payload.FromFull as { Name?: string } | undefined)?.Name ||
    null;

  const toAddress =
    (Array.isArray(payload.to) ? String(payload.to[0] || "") : String(payload.to || payload.To || "")) ||
    null;

  const subject = String(payload.subject || payload.Subject || "Customer Reply");
  const rawText =
    (typeof payload.text === "string" && payload.text) ||
    (typeof payload.TextBody === "string" && payload.TextBody) ||
    (typeof payload.StrippedTextReply === "string" && payload.StrippedTextReply) ||
    (typeof payload.html === "string"
      ? payload.html.replace(/<[^>]+>/g, " ").trim()
      : "") ||
    subject;

  if (!fromEmail) {
    return NextResponse.json(
      { ok: false, error: "Missing sender email" },
      { status: 400 }
    );
  }

  const result = await ingestInboundCustomerReply({
    fromEmail,
    fromName,
    toAddress,
    subject,
    bodyText: rawText,
  });

  return NextResponse.json({ ok: true, ...result });
}
