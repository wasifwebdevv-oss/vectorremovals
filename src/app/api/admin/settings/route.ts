import { NextResponse } from "next/server";
import { z } from "zod";
import { DEFAULT_MOVE_CHECKLIST_LABELS } from "@/components/admin/types";
import { isAdminAuthenticated } from "@/server/auth/admin";
import {
  getNormalizedStripeSecret,
  getNormalizedStripeWebhookSecret,
  isQuoteTestModeEnabledServer,
  isStripeSimulatorEnabledServer,
  stripWrappingQuotes,
} from "@/server/config/runtimeFlags";
import {
  getLocalSetting,
  isLocalDevJsonStoreEnabled,
  setLocalSetting,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";

const SETTING_KEY = "default_move_checklist";

const updateSettingsSchema = z.object({
  defaultChecklist: z
    .array(z.string().trim().min(1).max(160))
    .min(1, "Keep at least 1 default checklist item")
    .max(20),
});

function parseLabelsJson(raw: string | null | undefined): string[] {
  if (!raw) return [...DEFAULT_MOVE_CHECKLIST_LABELS];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      const cleaned = parsed
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter(Boolean);
      if (cleaned.length > 0) return cleaned;
    }
  } catch {
    // fallback
  }
  return [...DEFAULT_MOVE_CHECKLIST_LABELS];
}

function getSystemStatus() {
  const local = isLocalDevJsonStoreEnabled();
  const stripeSecret = getNormalizedStripeSecret();
  const stripeMode = stripeSecret
    ? stripeSecret.startsWith("sk_live_")
      ? "live"
      : "stripe_test"
    : isStripeSimulatorEnabledServer()
    ? "local_simulator"
    : "unconfigured";

  const resendKey = stripWrappingQuotes(process.env.RESEND_API_KEY);
  const smtpHost = stripWrappingQuotes(process.env.SMTP_HOST);
  const smtpUser = stripWrappingQuotes(process.env.SMTP_USER);
  const smtpPass = stripWrappingQuotes(process.env.SMTP_PASS);
  const smtpConfigured = Boolean(smtpHost && smtpUser && smtpPass);
  const emailProvider = resendKey
    ? "resend"
    : smtpConfigured
    ? smtpHost.toLowerCase().includes("hostinger")
      ? "hostinger_smtp"
      : "smtp"
    : "not_configured";

  const imapHost =
    stripWrappingQuotes(process.env.IMAP_HOST) ||
    (smtpHost.toLowerCase().includes("hostinger") ? "imap.hostinger.com" : "");
  const imapConfigured = Boolean(
    imapHost &&
      (stripWrappingQuotes(process.env.IMAP_USER) || smtpUser) &&
      (stripWrappingQuotes(process.env.IMAP_PASS) || smtpPass)
  );

  return {
    storageMode: local ? "local-dev-json" : "mysql",
    stripeMode,
    stripeWebhookConfigured: Boolean(getNormalizedStripeWebhookSecret()),
    smtpConfigured: Boolean(resendKey) || smtpConfigured,
    emailProvider,
    imapConfigured,
    inboundWebhookConfigured: Boolean(
      stripWrappingQuotes(process.env.INBOUND_EMAIL_SECRET)
    ),
    quoteTestMode: isQuoteTestModeEnabledServer(),
  };
}

export async function GET() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let rawSetting: string | null = null;
  if (isLocalDevJsonStoreEnabled()) {
    rawSetting = getLocalSetting(SETTING_KEY);
  } else {
    await ensureDatabaseReady();
    const row = await prisma.adminSetting.findUnique({
      where: { key: SETTING_KEY },
    });
    rawSetting = row?.valueJson ?? null;
  }

  return NextResponse.json({
    ok: true,
    defaultChecklist: parseLabelsJson(rawSetting),
    systemStatus: getSystemStatus(),
  });
}

export async function PUT(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid checklist items." },
      { status: 400 }
    );
  }

  const serialized = JSON.stringify(parsed.data.defaultChecklist);

  if (isLocalDevJsonStoreEnabled()) {
    setLocalSetting(SETTING_KEY, serialized);
  } else {
    await ensureDatabaseReady();
    await prisma.adminSetting.upsert({
      where: { key: SETTING_KEY },
      update: { valueJson: serialized },
      create: { key: SETTING_KEY, valueJson: serialized },
    });
  }

  return NextResponse.json({
    ok: true,
    defaultChecklist: parsed.data.defaultChecklist,
    systemStatus: getSystemStatus(),
  });
}
