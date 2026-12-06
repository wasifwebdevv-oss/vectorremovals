import { NextResponse } from "next/server";
import {
  isLocalDevJsonStoreEnabled,
  unsubscribeLocalLeadByEmailOrRef,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";

function renderHtmlPage(title: string, message: string): NextResponse {
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${title} — Vectoremovals</title>
  <style>
    body { font-family: Arial, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 40px 16px; }
    .card { max-width: 520px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; }
    .head { background: #2B0B3F; color: #fff; padding: 20px 24px; }
    .tag { color: #FF6328; font-size: 11px; font-weight: bold; letter-spacing: 0.08em; text-transform: uppercase; margin: 0; }
    .body { padding: 24px; font-size: 14px; line-height: 1.6; }
    a.btn { display: inline-block; margin-top: 12px; background: #2B0B3F; color: #fff; padding: 10px 18px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 13px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="head">
      <p class="tag">Vectoremovals Preferences</p>
      <h1 style="margin:6px 0 0;font-size:20px;">${title}</h1>
    </div>
    <div class="body">
      <p>${message}</p>
      <a class="btn" href="/">Return to Vectoremovals</a>
    </div>
  </div>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get("email")?.trim() || "";
  const ref = searchParams.get("ref")?.trim() || "";

  if (!email && !ref) {
    return renderHtmlPage(
      "Invalid Unsubscribe Link",
      "No email address or quote reference was specified in this link."
    );
  }

  try {
    if (isLocalDevJsonStoreEnabled()) {
      unsubscribeLocalLeadByEmailOrRef({ email, ref });
    } else {
      await ensureDatabaseReady();
      const whereClause =
        email && ref
          ? { OR: [{ email }, { referenceCode: ref }] }
          : email
          ? { email }
          : { referenceCode: ref };

      await prisma.quoteLead.updateMany({
        where: whereClause,
        data: {
          marketingOptIn: false,
          unsubscribedAt: new Date(),
        },
      });
    }

    return renderHtmlPage(
      "You Are Unsubscribed",
      "You have been removed from future Vectoremovals marketing and promotional emails. Operational emails for any active move booking remain unaffected."
    );
  } catch (err) {
    console.error("[api/unsubscribe] Failed:", err);
    return renderHtmlPage(
      "Preference Update Pending",
      "We could not update your preference automatically right now. Please reply STOP to any email and our team will remove you immediately."
    );
  }
}
