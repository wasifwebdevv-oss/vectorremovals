import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/server/auth/admin";
import { sendTestOfficeEmail } from "@/server/services/marketingEmail";

const testEmailSchema = z.object({
  toEmail: z.string().trim().email("Please enter a valid email address"),
});

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }

  const parsed = testEmailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  const result = await sendTestOfficeEmail(parsed.data.toEmail);
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
