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
    return NextResponse.json(
      { status: "error", database: "disconnected", tablesReady: false },
      { status: 500 }
    );
  }
}
