import { NextResponse } from "next/server";
import {
  getLocalQuoteCount,
  isLocalDevJsonStoreEnabled,
} from "@/server/db/localDevStore";
import {
  ensureDatabaseReady,
  getDatabaseRuntimeMode,
  getSafeDatabaseDiagnostics,
  prisma,
} from "@/server/db/prisma";

function scrubCredentials(message: string): string {
  const singleLine = message.replace(/\s+/g, " ").trim();
  const scrubbed = singleLine.replace(/mysql:\/\/[^@\s]+@/gi, "mysql://***@");
  return scrubbed.length > 240 ? scrubbed.slice(-240) : scrubbed;
}

export async function GET() {
  if (isLocalDevJsonStoreEnabled()) {
    return NextResponse.json({
      status: "ok",
      database: "local-dev-json",
      mode: "local-dev-json",
      tablesReady: true,
      quoteCount: getLocalQuoteCount(),
      timestamp: new Date().toISOString(),
    });
  }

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
    const errObj =
      typeof error === "object" && error !== null
        ? (error as { errorCode?: unknown; code?: unknown; message?: unknown })
        : {};
    const errorCode =
      typeof errObj.errorCode === "string"
        ? errObj.errorCode
        : typeof errObj.code === "string"
        ? errObj.code
        : undefined;
    const reason =
      typeof errObj.message === "string"
        ? scrubCredentials(errObj.message)
        : undefined;

    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        tablesReady: false,
        ...(errorCode ? { errorCode } : {}),
        ...(reason ? { reason } : {}),
        diagnostics: getSafeDatabaseDiagnostics(),
      },
      { status: 500 }
    );
  }
}
