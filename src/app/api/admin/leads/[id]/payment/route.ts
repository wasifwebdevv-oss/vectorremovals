import { NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";
import { isAdminAuthenticated } from "@/server/auth/admin";
import { getNormalizedStripeSecret } from "@/server/config/runtimeFlags";
import {
  getLocalQuoteLeadById,
  isLocalDevJsonStoreEnabled,
  updateLocalQuoteLead,
} from "@/server/db/localDevStore";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";
import {
  createAdminPaymentLinkForLead,
  sendBookingPaymentReceiptEmail,
} from "@/server/services/marketingEmail";

const paymentActionSchema = z.object({
  action: z.enum([
    "MARK_DEPOSIT_BACS",
    "MARK_BALANCE_PAID",
    "CAPTURE_STRIPE_HOLD",
    "RELEASE_STRIPE_HOLD",
    "REFUND_STRIPE_DEPOSIT",
    "GENERATE_PAYMENT_LINK",
  ]),
  paymentMethod: z.enum(["STRIPE", "BACS", "CASH", "CARD_ON_DAY"]).optional(),
  sendReceipt: z.boolean().optional().default(true),
  linkType: z.enum(["deposit", "balance"]).optional(),
});

async function resolvePaymentIntentId(
  stripe: Stripe,
  stripeSessionOrIntentId: string
): Promise<string | null> {
  if (stripeSessionOrIntentId.startsWith("pi_")) {
    return stripeSessionOrIntentId;
  }
  if (stripeSessionOrIntentId.startsWith("cs_")) {
    const session = await stripe.checkout.sessions.retrieve(stripeSessionOrIntentId);
    return typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id ?? null;
  }
  return null;
}

function getRequestOrigin(request: Request): string {
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = paymentActionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid payment action" }, { status: 400 });
  }

  const local = isLocalDevJsonStoreEnabled();
  if (!local) await ensureDatabaseReady();

  const existing = local
    ? getLocalQuoteLeadById(id)
    : await prisma.quoteLead.findUnique({ where: { id } });

  if (!existing) {
    return NextResponse.json({ ok: false, error: "Lead not found" }, { status: 404 });
  }

  const { action, paymentMethod, sendReceipt, linkType } = parsed.data;

  if (action === "GENERATE_PAYMENT_LINK") {
    const resolvedType = linkType || (existing.paymentStatus === "PAID" ? "balance" : "deposit");
    const total =
      existing.totalQuoteGbp ?? existing.estimatedMaxGbp ?? existing.estimatedMinGbp ?? 375;
    const rate = existing.depositRate ?? 0.18;
    const deposit = existing.depositDueGbp ?? Math.round(total * rate * 100) / 100;
    const balance = existing.balanceDueGbp ?? Math.round((total - deposit) * 100) / 100;
    const amountGbp = resolvedType === "balance" ? balance : deposit;

    try {
      const paymentLinkUrl = await createAdminPaymentLinkForLead({
        lead: existing,
        paymentType: resolvedType,
        amountGbp,
        originUrl: getRequestOrigin(request),
      });
      return NextResponse.json({
        ok: true,
        paymentLinkUrl,
        amountGbp,
        linkType: resolvedType,
        message: `${resolvedType === "balance" ? "Balance" : "Deposit"} link ready (£${amountGbp.toFixed(2)}).`,
      });
    } catch (err) {
      console.error("[payment/link] Failed generating payment link:", err);
      return NextResponse.json(
        { ok: false, error: "Could not create Stripe payment link." },
        { status: 502 }
      );
    }
  }

  let updates: {
    paymentStatus: string;
    paymentMethod: string;
    status?: string;
    balancePaidAt?: Date | null;
  };
  let message = "";
  let receiptStatus: "PAID" | "BALANCE_PAID" | "REFUNDED" | null = null;

  if (action === "MARK_DEPOSIT_BACS") {
    const method = paymentMethod || "BACS";
    updates = {
      paymentStatus: "PAID",
      paymentMethod: method,
      status: existing.status === "COMPLETED" ? "COMPLETED" : "BOOKED",
    };
    message = `Deposit recorded via ${method} and move marked BOOKED.`;
    receiptStatus = "PAID";
  } else if (action === "MARK_BALANCE_PAID") {
    const method = paymentMethod || "BACS";
    updates = {
      paymentStatus: "BALANCE_PAID",
      paymentMethod: method,
      balancePaidAt: new Date(),
      status: existing.status === "COMPLETED" ? "COMPLETED" : "BOOKED",
    };
    message = `Move-day balance recorded as Paid in Full (${method}).`;
    receiptStatus = "BALANCE_PAID";
  } else if (action === "REFUND_STRIPE_DEPOSIT") {
    const stripeSecret = getNormalizedStripeSecret();
    if (
      stripeSecret &&
      existing.stripeSessionId &&
      existing.stripeSessionId !== "cs_test_local"
    ) {
      try {
        const stripe = new Stripe(stripeSecret);
        const piId = await resolvePaymentIntentId(stripe, existing.stripeSessionId);
        if (piId) {
          await stripe.refunds.create({ payment_intent: piId });
        }
      } catch (stripeErr) {
        console.error("[payment/refund] Stripe refund error:", stripeErr);
        return NextResponse.json(
          {
            ok: false,
            error:
              stripeErr instanceof Error
                ? stripeErr.message
                : "Stripe refund failed. Check Stripe Dashboard.",
          },
          { status: 502 }
        );
      }
    }
    updates = {
      paymentStatus: "REFUNDED",
      paymentMethod: existing.paymentMethod || "STRIPE",
      balancePaidAt: null,
      status:
        existing.status === "COMPLETED" || existing.status === "LOST"
          ? existing.status
          : "QUOTED",
    };
    message = "Deposit refunded and job moved back to Quote Sent.";
    receiptStatus = "REFUNDED";
  } else if (action === "CAPTURE_STRIPE_HOLD") {
    const stripeSecret = getNormalizedStripeSecret();
    if (
      stripeSecret &&
      existing.stripeSessionId &&
      existing.stripeSessionId !== "cs_test_local"
    ) {
      try {
        const stripe = new Stripe(stripeSecret);
        const piId = await resolvePaymentIntentId(stripe, existing.stripeSessionId);
        if (piId) {
          await stripe.paymentIntents.capture(piId);
        }
      } catch (stripeErr) {
        console.error("[payment/capture] Stripe error:", stripeErr);
        return NextResponse.json(
          {
            ok: false,
            error:
              stripeErr instanceof Error
                ? stripeErr.message
                : "Stripe capture failed. Check Stripe Dashboard.",
          },
          { status: 502 }
        );
      }
    }
    updates = {
      paymentStatus: "PAID",
      paymentMethod: "STRIPE",
      status: existing.status === "COMPLETED" ? "COMPLETED" : "BOOKED",
    };
    message = "Stripe deposit hold captured and slot confirmed.";
    receiptStatus = "PAID";
  } else {
    const stripeSecret = getNormalizedStripeSecret();
    if (
      stripeSecret &&
      existing.stripeSessionId &&
      existing.stripeSessionId !== "cs_test_local"
    ) {
      try {
        const stripe = new Stripe(stripeSecret);
        const piId = await resolvePaymentIntentId(stripe, existing.stripeSessionId);
        if (piId) {
          await stripe.paymentIntents.cancel(piId);
        }
      } catch (stripeErr) {
        console.error("[payment/release] Stripe cancel error:", stripeErr);
        return NextResponse.json(
          {
            ok: false,
            error:
              stripeErr instanceof Error
                ? stripeErr.message
                : "Failed to release Stripe card hold.",
          },
          { status: 502 }
        );
      }
    }
    updates = {
      paymentStatus: "UNPAID",
      paymentMethod: "STRIPE",
      balancePaidAt: null,
      status: "QUOTED",
    };
    message = "Stripe card hold released (£0 fee) and lead moved back to QUOTED.";
  }

  const updatedLead = local
    ? updateLocalQuoteLead(id, updates)
    : await prisma.quoteLead.update({
        where: { id },
        data: updates,
      });

  if (updatedLead && sendReceipt && receiptStatus) {
    await sendBookingPaymentReceiptEmail(updatedLead, receiptStatus).catch((emailErr) => {
      console.warn("[api/admin/leads/payment] Receipt email warning:", emailErr);
    });
  }

  return NextResponse.json({
    ok: true,
    lead: updatedLead,
    message,
  });
}
