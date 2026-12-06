import { ImapFlow } from "imapflow";
import { stripWrappingQuotes } from "@/server/config/runtimeFlags";
import { ingestInboundCustomerReply } from "@/server/services/marketingEmail";

function getImapConfig() {
  const smtpHost = stripWrappingQuotes(process.env.SMTP_HOST);
  const host =
    stripWrappingQuotes(process.env.IMAP_HOST) ||
    (smtpHost.toLowerCase().includes("hostinger") ? "imap.hostinger.com" : "");
  const user =
    stripWrappingQuotes(process.env.IMAP_USER) ||
    stripWrappingQuotes(process.env.SMTP_USER);
  const pass =
    stripWrappingQuotes(process.env.IMAP_PASS) ||
    stripWrappingQuotes(process.env.SMTP_PASS);
  if (!host || !user || !pass) return null;

  const port = Number(stripWrappingQuotes(process.env.IMAP_PORT) || "993");
  return {
    host,
    port: Number.isFinite(port) ? port : 993,
    secure: (Number.isFinite(port) ? port : 993) === 993,
    user,
    pass,
  };
}

function extractReadableTextFromRawSource(raw: Buffer): string {
  const text = raw.toString("utf8");
  const separatorIdx = text.indexOf("\r\n\r\n");
  const bodyPart =
    separatorIdx !== -1 ? text.slice(separatorIdx + 4) : text;

  // Try to isolate text/plain section inside multipart messages if present
  const plainMatch = bodyPart.match(
    /Content-Type:\s*text\/plain[^\r\n]*(?:\r?\n[^\r\n:]+:[^\r\n]*)*\r?\n\r?\n([\s\S]*?)(?:\r?\n--[A-Za-z0-9'()+_,-./:=? ]+|$)/i
  );
  if (plainMatch?.[1]) {
    return plainMatch[1].replace(/=\r?\n/g, "").trim();
  }

  return bodyPart
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/=\r?\n/g, "")
    .replace(/\s+\n/g, "\n")
    .trim();
}

export async function syncHostingerInboxReplies(): Promise<{
  ok: boolean;
  configured: boolean;
  checkedCount: number;
  syncedCount: number;
  message: string;
}> {
  const cfg = getImapConfig();
  if (!cfg) {
    return {
      ok: true,
      configured: false,
      checkedCount: 0,
      syncedCount: 0,
      message:
        "Hostinger inbox sync is not connected yet. Add your Hostinger email & password in server environment settings to check replies automatically.",
    };
  }

  const client = new ImapFlow({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    logger: false,
  });

  let checkedCount = 0;
  let syncedCount = 0;

  try {
    await client.connect();
    const lock = await client.getMailboxLock("INBOX");

    try {
      const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const uids = (await client.search({ since }, { uid: true })) || [];
      const recentUids = uids.slice(-40);

      for (const uid of recentUids) {
        const msg = await client.fetchOne(
          uid,
          { envelope: true, source: true },
          { uid: true }
        );
        if (!msg) continue;

        checkedCount += 1;
        const fromEntry = msg.envelope?.from?.[0];
        const fromEmail = fromEntry?.address?.trim().toLowerCase() || "";
        if (!fromEmail || fromEmail === cfg.user.toLowerCase()) {
          continue;
        }

        const fromName = fromEntry?.name || null;
        const toAddress = msg.envelope?.to?.[0]?.address || null;
        const subject = msg.envelope?.subject || "Customer Reply";
        const bodyText = msg.source
          ? extractReadableTextFromRawSource(msg.source)
          : subject;

        const ingested = await ingestInboundCustomerReply({
          fromEmail,
          fromName,
          toAddress,
          subject,
          bodyText,
        });

        if (ingested.matched && !ingested.deduplicated) {
          syncedCount += 1;
        }
      }
    } finally {
      lock.release();
    }

    return {
      ok: true,
      configured: true,
      checkedCount,
      syncedCount,
      message:
        syncedCount > 0
          ? `Found and added ${syncedCount} new customer ${syncedCount === 1 ? "reply" : "replies"}.`
          : `Checked ${checkedCount} recent inbox emails — no new replies matched.`,
    };
  } catch (err) {
    console.error("[imapReplySync] Error:", err);
    return {
      ok: false,
      configured: true,
      checkedCount,
      syncedCount,
      message:
        err instanceof Error
          ? `Could not connect to inbox (${err.message}).`
          : "Could not connect to Hostinger inbox.",
    };
  } finally {
    await client.logout().catch(() => {});
  }
}
