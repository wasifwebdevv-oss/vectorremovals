import { NextResponse } from "next/server";
import Stripe from "stripe";
import {
  getNormalizedStripeSecret,
  getNormalizedStripeWebhookSecret,
} from "@/server/config/runtimeFlags";
import {
  isLocalDevJsonStoreEnabled,
  markLocalQuoteBookedByRef,
} from "@/server/db/localDevStore";
import {
  ensureDatabaseReady,
  markQuoteLeadPaidInDb,
} from "@/server/db/prisma";
import { sendBookingPaymentReceiptEmail } from "@/server/services/marketingEmail";

async function recordStripeLeadPayment(params: {
  leadId?: string;
  referenceCode?: string;
  paymentStatus: "PAID" | "PRE_AUTHORIZED" | "BALANCE_PAID" | "REFUNDED" | "UNPAID";
  sessionId: string;
  notePrefix: string;
  amountLabel: string;
  sendReceipt: boolean;
}) {
  const local = isLocalDevJsonStoreEnabled();
  const updatedLead = local
    ? markLocalQuoteBookedByRef(params.referenceCode || "", {
        leadId: params.leadId,
        sessionId: params.sessionId,
        paymentStatus: params.paymentStatus,
      })
    : await (async () => {
        await ensureDatabaseReady();
        return markQuoteLeadPaidInDb(params);
      })();

  if (
    updatedLead &&
    params.sendReceipt &&
    (params.paymentStatus === "PRE_AUTHORIZED" ||
      params.paymentStatus === "PAID" ||
      params.paymentStatus === "BALANCE_PAID" ||
      params.paymentStatus === "REFUNDED")
  ) {
    await sendBookingPaymentReceiptEmail(updatedLead, params.paymentStatus).catch(
      (emailErr) => {
        console.warn("[api/stripe/webhook] Receipt email error:", emailErr);
      }
    );
  }
}

export async function POST(request: Request) {
  const stripeSecret = getNormalizedStripeSecret();
  const webhookSecret = getNormalizedStripeWebhookSecret();

  if (!stripeSecret || !webhookSecret) {
    return NextResponse.json(
      { ok: false, error: "Stripe webhook is not configured." },
      { status: 503 }
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      { ok: false, error: "Missing stripe-signature header." },
      { status: 400 }
    );
  }

  let event: Stripe.Event;
  try {
    const rawBody = await request.text();
    const stripe = new Stripe(stripeSecret);
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error("[api/stripe/webhook] Signature verification failed:", err);
    return NextResponse.json(
      { ok: false, error: "Invalid webhook signature." },
      { status: 400 }
    );
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const leadId = session.metadata?.leadId || undefined;
      const referenceCode = session.metadata?.referenceCode || undefined;
      const isBalance = session.metadata?.paymentType === "balance";
      const isCapturedPaid = session.payment_status === "paid";
      const paymentStatus = isBalance
        ? "BALANCE_PAID"
        : isCapturedPaid
        ? "PAID"
        : "PRE_AUTHORIZED";
      const paidGbp = session.amount_total
        ? `£${(session.amount_total / 100).toFixed(2)}`
        : session.metadata?.depositDueGbp
        ? `£${Number(session.metadata.depositDueGbp).toFixed(2)}`
        : "deposit";

      await recordStripeLeadPayment({
        leadId,
        referenceCode,
        paymentStatus,
        sessionId: session.id,
        notePrefix: isBalance
          ? "STRIPE BALANCE PAID"
          : isCapturedPaid
          ? "STRIPE PAID"
          : "STRIPE PRE-AUTH HOLD",
        amountLabel: paidGbp,
        sendReceipt: true,
      });
    } else if (event.type === "payment_intent.amount_capturable_updated") {
      const intent = event.data.object as Stripe.PaymentIntent;
      const leadId = intent.metadata?.leadId || undefined;
      const referenceCode = intent.metadata?.referenceCode || undefined;
      const heldGbp = intent.amount_capturable
        ? `£${(intent.amount_capturable / 100).toFixed(2)}`
        : "pre-auth hold";

      await recordStripeLeadPayment({
        leadId,
        referenceCode,
        paymentStatus: "PRE_AUTHORIZED",
        sessionId: intent.id,
        notePrefix: "STRIPE PRE-AUTH HOLD",
        amountLabel: heldGbp,
        sendReceipt: true,
      });
    } else if (event.type === "payment_intent.succeeded") {
      const intent = event.data.object as Stripe.PaymentIntent;
      const leadId = intent.metadata?.leadId || undefined;
      const referenceCode = intent.metadata?.referenceCode || undefined;
      const isBalance = intent.metadata?.paymentType === "balance";
      const capturedAmount = intent.amount_received || intent.amount;
      const paidGbp = capturedAmount
        ? `£${(capturedAmount / 100).toFixed(2)}`
        : "deposit";

      await recordStripeLeadPayment({
        leadId,
        referenceCode,
        paymentStatus: isBalance ? "BALANCE_PAID" : "PAID",
        sessionId: intent.id,
        notePrefix: isBalance ? "STRIPE BALANCE PAID" : "STRIPE CAPTURED",
        amountLabel: paidGbp,
        sendReceipt: true,
      });
    } else if (event.type === "payment_intent.canceled") {
      const intent = event.data.object as Stripe.PaymentIntent;
      const leadId = intent.metadata?.leadId || undefined;
      const referenceCode = intent.metadata?.referenceCode || undefined;

      await recordStripeLeadPayment({
        leadId,
        referenceCode,
        paymentStatus: "UNPAID",
        sessionId: intent.id,
        notePrefix: "STRIPE HOLD RELEASED",
        amountLabel: "£0.00",
        sendReceipt: false,
      });
    } else if (event.type === "charge.refunded") {
      const charge = event.data.object as Stripe.Charge;
      let leadId = charge.metadata?.leadId || undefined;
      let referenceCode = charge.metadata?.referenceCode || undefined;
      const piId =
        typeof charge.payment_intent === "string"
          ? charge.payment_intent
          : charge.payment_intent?.id;

      if ((!leadId && !referenceCode) && piId) {
        const stripe = new Stripe(stripeSecret);
        const sessions = await stripe.checkout.sessions
          .list({ payment_intent: piId, limit: 1 })
          .catch(() => null);
        const sess = sessions?.data?.[0];
        if (sess) {
          leadId = sess.metadata?.leadId || leadId;
          referenceCode = sess.metadata?.referenceCode || referenceCode;
        }
      }

      if (leadId || referenceCode) {
        const refundedGbp = charge.amount_refunded
          ? `£${(charge.amount_refunded / 100).toFixed(2)}`
          : "refunded";
        await recordStripeLeadPayment({
          leadId,
          referenceCode,
          paymentStatus: "REFUNDED",
          sessionId: piId || charge.id,
          notePrefix: "STRIPE DEPOSIT REFUNDED",
          amountLabel: refundedGbp,
          sendReceipt: true,
        });
      }
    }
  } catch (dbErr) {
    console.error("[api/stripe/webhook] Processing error:", dbErr);
    return NextResponse.json(
      { ok: false, error: "Webhook persistence failed" },
      { status: 500 }
    );
  }

  return NextResponse.json({ received: true });
}
