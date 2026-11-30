import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getAdminCookieOptions,
  isAdminConfigured,
  verifyPassword,
} from "@/server/auth/admin";

export async function POST(request: Request) {
  try {
    if (!isAdminConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Admin authentication is not configured. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET.",
        },
        { status: 503 }
      );
    }

    const body = (await request.json()) as { password?: string };
    const password = typeof body.password === "string" ? body.password : "";

    if (!password || !verifyPassword(password)) {
      return NextResponse.json(
        { ok: false, error: "Incorrect admin password." },
        { status: 401 }
      );
    }

    const isHttps =
      request.url.startsWith("https://") ||
      request.headers.get("x-forwarded-proto") === "https";

    const token = createAdminSessionToken();
    const response = NextResponse.json({ ok: true });
    response.cookies.set(
      ADMIN_COOKIE_NAME,
      token,
      getAdminCookieOptions(isHttps)
    );
    return response;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request." },
      { status: 400 }
    );
  }
}
