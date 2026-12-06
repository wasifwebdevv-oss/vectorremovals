import { NextResponse } from "next/server";
import { z } from "zod";
import { isStripeSimulatorEnabledServer } from "@/server/config/runtimeFlags";
import {
  isLocalDevJsonStoreEnabled,
  markLocalQuoteBookedByRef,
} from "@/server/db/localDevStore";
import {
  ensureDatabaseReady,
  markQuoteLeadPaidInDb,
} from "@/server/db/prisma";

const testCompleteSchema = z.object({
  referenceCode: z.string().trim().min(3).max(40),
  depositGbp: z.union([z.number(), z.string()]).optional(),
});

export async function POST(request: Request) {
  if (!isStripeSimulatorEnabledServer()) {
    return NextResponse.json(
      { ok: false, error: "Stripe test simulator is disabled." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = testCompleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Invalid test checkout payload." },
        { status: 400 }
      );
    }

    const { referenceCode, depositGbp } = parsed.data;
    const numericDeposit = Number(depositGbp);
    const amountLabel = Number.isFinite(numericDeposit) && numericDeposit > 0
      ? `£${numericDeposit.toFixed(2)}`
      : "booking deposit";

    if (isLocalDevJsonStoreEnabled()) {
      markLocalQuoteBookedByRef(referenceCode, {
        depositGbp: Number.isFinite(numericDeposit) ? numericDeposit : undefined,
        sessionId: "cs_test_local",
        paymentStatus: "SIMULATED_PAID",
      });
      return NextResponse.json({ ok: true, mode: "local-dev-json" });
    }

    await ensureDatabaseReady();
    await markQuoteLeadPaidInDb({
      referenceCode,
      paymentStatus: "SIMULATED_PAID",
      sessionId: "cs_test_local",
      notePrefix: "STRIPE TEST PAID",
      amountLabel,
    });

    return NextResponse.json({ ok: true, mode: "mysql" });
  } catch (error) {
    console.error("[api/stripe/test-complete] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Could not complete simulated payment." },
      { status: 500 }
    );
  }
}
