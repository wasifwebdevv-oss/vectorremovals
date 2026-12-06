import { NextResponse } from "next/server";
import {
  getNormalizedStripeSecret,
  isQuoteTestModeEnabledServer,
  isStripeSimulatorEnabledServer,
} from "@/server/config/runtimeFlags";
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

function getStripeMode(): "live" | "stripe_test" | "simulator" | "unconfigured" {
  const key = getNormalizedStripeSecret();
  if (key.startsWith("sk_live_")) return "live";
  if (key.startsWith("sk_test_") || key) return "stripe_test";
  if (isStripeSimulatorEnabledServer()) {
    return "simulator";
  }
  return "unconfigured";
}

export async function GET() {
  const stripeMode = getStripeMode();
  const quoteTestModeEnabled = isQuoteTestModeEnabledServer();

  if (isLocalDevJsonStoreEnabled()) {
    return NextResponse.json({
      status: "ok",
      database: "local-dev-json",
      mode: "local-dev-json",
      tablesReady: true,
      quoteCount: getLocalQuoteCount(),
      stripeMode,
      quoteTestModeEnabled,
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
      stripeMode,
      quoteTestModeEnabled,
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
