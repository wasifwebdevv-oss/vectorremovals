import { NextResponse } from "next/server";
import {
  ensureDatabaseReady,
  getDatabaseRuntimeMode,
  prisma,
} from "@/server/db/prisma";

export async function GET() {
  try {
    await ensureDatabaseReady();
    const quoteCount = await prisma.quoteLead.count();
    return NextResponse.json({
      status: "ok",
      database: "connected",
      mode: getDatabaseRuntimeMode(),
      tablesReady: true,
      quoteCount,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[api/health] DB error:", error);
    const code =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      typeof (error as { code?: unknown }).code === "string"
        ? (error as { code: string }).code
        : undefined;

    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        tablesReady: false,
        ...(code ? { code } : {}),
      },
      { status: 500 }
    );
  }
}
