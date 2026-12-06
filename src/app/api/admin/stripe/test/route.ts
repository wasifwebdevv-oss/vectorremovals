import { NextResponse } from "next/server";
import Stripe from "stripe";
import { isAdminAuthenticated } from "@/server/auth/admin";
import {
  getNormalizedStripeSecret,
  getNormalizedStripeWebhookSecret,
  isStripeSimulatorEnabledServer,
} from "@/server/config/runtimeFlags";

export async function POST() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const stripeSecret = getNormalizedStripeSecret();
  const webhookSecret = getNormalizedStripeWebhookSecret();
  const webhookConfigured = Boolean(webhookSecret);

  if (!stripeSecret) {
    const simulator = isStripeSimulatorEnabledServer();
    return NextResponse.json({
      ok: true,
      mode: simulator ? "local_simulator" : "unconfigured",
      webhookConfigured,
      message: simulator
        ? "Stripe is running in Local Simulator mode — add STRIPE_SECRET_KEY & STRIPE_WEBHOOK_SECRET in Hostinger settings to accept live customer cards."
        : "Stripe secret key is not set yet. Add STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in server environment settings.",
    });
  }

  const isLiveKey = stripeSecret.startsWith("sk_live_");
  try {
    const stripe = new Stripe(stripeSecret);
    const balance = await stripe.balance.retrieve();
    const currencies = Array.from(
      new Set([
        ...balance.available.map((b) => b.currency.toUpperCase()),
        ...balance.pending.map((b) => b.currency.toUpperCase()),
      ])
    ).join(", ") || "GBP";

    return NextResponse.json({
      ok: true,
      mode: isLiveKey ? "live" : "stripe_test",
      webhookConfigured,
      currencies,
      message: `${
        isLiveKey ? "Live Stripe" : "Stripe Test Mode"
      } connected ✓ (${currencies}). ${
        webhookConfigured
          ? "Webhook secret verified."
          : "Note: STRIPE_WEBHOOK_SECRET is missing — add it so bookings update automatically."
      }`,
    });
  } catch (err) {
    const rawMsg =
      err instanceof Error ? err.message : "Could not connect to Stripe API.";
    return NextResponse.json({
      ok: false,
      mode: isLiveKey ? "live" : "stripe_test",
      webhookConfigured,
      error: `Stripe connection error: ${rawMsg}`,
    });
  }
}
