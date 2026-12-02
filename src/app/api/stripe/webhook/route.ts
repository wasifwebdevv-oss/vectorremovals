import { NextResponse } from "next/server";
import Stripe from "stripe";
import { ensureDatabaseReady, prisma } from "@/server/db/prisma";

export async function POST(request: Request) {
  const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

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

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const leadId = session.metadata?.leadId;
    const referenceCode = session.metadata?.referenceCode;
    const paidGbp = session.amount_total
      ? `£${(session.amount_total / 100).toFixed(2)}`
      : "25% deposit";

    try {
      await ensureDatabaseReady();
      if (leadId) {
        await prisma.quoteLead.update({
          where: { id: leadId },
          data: {
            status: "BOOKED",
            internalNotes: `STRIPE PAID: ${paidGbp} (${session.id})`,
          },
        });
      } else if (referenceCode) {
        await prisma.quoteLead.update({
          where: { referenceCode },
          data: {
            status: "BOOKED",
            internalNotes: `STRIPE PAID: ${paidGbp} (${session.id})`,
          },
        });
      }
    } catch (dbErr) {
      console.error("[api/stripe/webhook] Failed to update lead:", dbErr);
    }
  }

  return NextResponse.json({ received: true });
}
