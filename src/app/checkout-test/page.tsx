import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CreditCard,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { isStripeSimulatorEnabledServer } from "@/server/config/runtimeFlags";
import { TestPayButton } from "./TestPayButton";

export const metadata: Metadata = {
  title: "Stripe Test Mode — Local Developer Checkout",
  robots: { index: false, follow: false },
};

export default async function CheckoutTestPage({
  searchParams,
}: {
  searchParams: Promise<{
    ref?: string;
    total?: string;
    deposit?: string;
    depositPct?: string;
    paymentType?: string;
    preauth?: string;
    desc?: string;
    email?: string;
  }>;
}) {
  const simulatorAllowed = isStripeSimulatorEnabledServer();

  if (!simulatorAllowed) {
    return (
      <section className="min-h-[60vh] bg-slate-100 py-14">
        <div className="mx-auto max-w-xl px-4">
          <Card className="p-8 text-center space-y-4">
            <h1 className="font-heading text-2xl font-bold text-brand-purple">
              Simulated Checkout Disabled
            </h1>
            <p className="text-sm text-slate-600">
              Live or Stripe Test Checkout keys are active, or{" "}
              <code>STRIPE_TEST_MODE</code> is disabled. Please start your booking
              from the quote page.
            </p>
            <div>
              <Link
                href="/quote"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-orange px-5 py-3 text-sm font-bold text-white hover:bg-brand-orange-hover"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Return to Quote Funnel</span>
              </Link>
            </div>
          </Card>
        </div>
      </section>
    );
  }

  const params = await searchParams;
  const reference = params.ref || "VR-1000";
  const total = Number(params.total || "0");
  const deposit = Number(params.deposit || "0");
  const depositPct = Number(params.depositPct || "20");
  const balancePct = Math.max(0, 100 - depositPct);
  const paymentType = params.paymentType === "balance" ? "balance" : "deposit";
  const isBalance = paymentType === "balance";
  const isPreAuth = params.preauth === "1";
  const desc =
    params.desc ||
    (isBalance
      ? `${depositPct}% Remaining Move-Day Balance`
      : `${depositPct}% Move Booking Deposit`);
  const email = params.email || "customer@example.co.uk";

  const successHref = `/thank-you?ref=${encodeURIComponent(
    reference
  )}&paid=1&paymentType=${paymentType}${isPreAuth ? "&preauth=1" : ""}&total=${encodeURIComponent(
    String(total)
  )}&deposit=${encodeURIComponent(String(deposit))}&depositPct=${encodeURIComponent(
    String(depositPct)
  )}&session_id=cs_test_local`;

  const cancelHref = `/quote?cancelled=1&ref=${encodeURIComponent(reference)}`;

  return (
    <section className="min-h-[80vh] bg-slate-100 py-10 sm:py-14">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        {/* Test Mode Banner */}
        <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>STRIPE DEVELOPER / TEST MODE</strong> — Local simulated
              checkout. No real card is charged.
            </span>
          </div>
          <span className="rounded bg-amber-200/80 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-900 shrink-0">
            TEST MODE
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Order Summary */}
          <Card className="lg:col-span-5 p-6 bg-brand-purple text-white border-0 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-brand-orange">
                Vectoremovals Checkout
              </p>
              <h1 className="mt-2 font-heading text-2xl font-extrabold">
                {isBalance
                  ? "Remaining Move-Day Balance"
                  : `${depositPct}% Refundable Booking Deposit`}
              </h1>
              <p className="mt-1 text-xs text-slate-300">
                Reference: <strong className="text-white">{reference}</strong>
              </p>

              <div className="mt-6 border-t border-white/15 pt-5 space-y-3 text-sm">
                <p className="text-slate-200 leading-relaxed">{desc}</p>
                <div className="flex justify-between text-slate-300">
                  <span>Total Fixed Quote (Inc. VAT)</span>
                  <span className="font-semibold text-white">
                    £{total.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Balance to Crew on Move Day ({balancePct}%)</span>
                  <span>£{Math.max(0, total - deposit).toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-white/15 pt-3 text-lg font-extrabold">
                  <span>
                    {isBalance
                      ? "Pay Remaining Balance"
                      : `Pay Deposit Today (${depositPct}%)`}
                  </span>
                  <span className="text-brand-orange">
                    £{deposit.toFixed(2)}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {isBalance
                    ? "Clears your move-day balance in full."
                    : "Refunded in full if we cannot confirm your crew and moving slot."}
                </p>
              </div>
            </div>

            <div className="mt-8 flex items-center gap-2 text-xs text-slate-300">
              <ShieldCheck className="h-4 w-4 text-brand-orange shrink-0" />
              <span>
                Add <code>STRIPE_SECRET_KEY=&quot;sk_test_...&quot;</code> in{" "}
                <code>.env</code> anytime to switch to live Stripe Checkout.
              </span>
            </div>
          </Card>

          {/* Right: Simulated Stripe Card Form */}
          <Card className="lg:col-span-7 p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-brand-purple" />
                <h2 className="font-heading text-lg font-bold text-slate-900">
                  Pay with Test Card
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                Powered by Stripe Test Mode
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Email
                </label>
                <input
                  readOnly
                  value={email}
                  className="w-full h-11 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-700"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Stripe Test Card Number
                </label>
                <div className="flex items-center justify-between rounded-lg border border-slate-300 bg-slate-50 px-3.5 h-11 text-sm font-mono text-slate-800">
                  <span>4242 •••• •••• 4242</span>
                  <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-sans font-bold text-blue-800">
                    VISA TEST
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Expiry
                  </label>
                  <input
                    readOnly
                    value="12 / 29"
                    className="w-full h-11 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm font-mono text-slate-700"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                    CVC
                  </label>
                  <input
                    readOnly
                    value="424"
                    className="w-full h-11 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm font-mono text-slate-700"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <TestPayButton
                referenceCode={reference}
                deposit={deposit}
                paymentType={paymentType}
                successHref={successHref}
              />

              <Link
                href={cancelHref}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Cancel &amp; Return to Quote</span>
              </Link>
            </div>

            <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <Lock className="h-3.5 w-3.5" />
              <span>Simulated Stripe Checkout for local funnel testing</span>
            </p>
          </Card>
        </div>
      </div>
    </section>
  );
}
