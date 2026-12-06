import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/server/auth/admin";
import { syncHostingerInboxReplies } from "@/server/services/imapReplySync";

export async function POST() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const result = await syncHostingerInboxReplies();
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
