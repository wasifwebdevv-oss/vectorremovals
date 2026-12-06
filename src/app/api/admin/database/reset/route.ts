import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/server/auth/admin";
import {
  isLocalDevJsonStoreEnabled,
  resetLocalDevStore,
} from "@/server/db/localDevStore";
import { resetDatabaseTables } from "@/server/db/prisma";

export async function POST(request: Request) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const allowDestructiveReset =
    process.env.ALLOW_DESTRUCTIVE_DB_RESET === "true";
  const isLocalJson = isLocalDevJsonStoreEnabled();

  if (
    process.env.NODE_ENV === "production" ||
    (!isLocalJson && !allowDestructiveReset)
  ) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Database reset is disabled on live MySQL / production to protect customer data.",
      },
      { status: 403 }
    );
  }

  let body: { confirm?: string } = {};
  try {
    body = (await request.json()) as { confirm?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request body." },
      { status: 400 }
    );
  }

  if (body.confirm !== "RESET_ALL_DATA") {
    return NextResponse.json(
      {
        ok: false,
        error: 'Confirmation payload { "confirm": "RESET_ALL_DATA" } is required.',
      },
      { status: 400 }
    );
  }

  try {
    if (isLocalDevJsonStoreEnabled()) {
      resetLocalDevStore();
      return NextResponse.json({
        ok: true,
        mode: "local-dev-json",
        message: "Local dev store cleared.",
      });
    }

    await resetDatabaseTables();
    return NextResponse.json({
      ok: true,
      mode: "mysql",
      message: "MySQL tables dropped and rebuilt cleanly with updated schema.",
    });
  } catch (error) {
    console.error("[api/admin/database/reset] Reset error:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to reset and rebuild database tables." },
      { status: 500 }
    );
  }
}
