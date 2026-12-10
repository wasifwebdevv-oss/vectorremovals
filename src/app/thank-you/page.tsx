import type { Metadata } from "next";
import Link from "next/link";
import Stripe from "stripe";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
} from "lucide-react";
import { BRAND, getWhatsAppUrl } from "@/config/brand";
import { Card } from "@/components/ui/Card";
import { getNormalizedStripeSecret } from "@/server/config/runtimeFlags";
import {
  isLocalDevJsonStoreEnabled,
  markLocalQuoteBookedByRef,
} from "@/server/db/localDevStore";
import {
  ensureDatabaseReady,
  markQuoteLeadPaidInDb,
} from "@/server/db/prisma";
import { sendBookingPaymentReceiptEmail } from "@/server/services/marketingEmail";

export const metadata: Metadata = {
  title: "Quote & Booking Confirmation",
  robots: { index: false, follow: false },
};

export default async function ThankYouPage({
  searchParams,
}: {
  searchParams: Promise<{
    ref?: string;
    min?: string;
    max?: string;
    paid?: string;
    preauth?: string;
    paymentType?: string;
    stripe?: string;
    custom?: string;
    total?: string;
    deposit?: string;
    depositPct?: string;
    session_id?: string;
  }>;
}) {
  const params = await searchParams;
  const reference = params.ref || "VR-1000";
  const isPaid = params.paid === "1";
  const isPreAuth = params.preauth === "1";
  const isStripePending = params.stripe === "pending";
  const isCustom = params.custom === "1";
  const totalGbp = params.total;
  const depositGbp = params.deposit;
  const depositPct = params.depositPct || "20";
  const minGbp = params.min;
  const maxGbp = params.max;

  const sessionId = params.session_id?.trim();
  const stripeSecret = getNormalizedStripeSecret();
  let resolvedPaymentType: "deposit" | "balance" =
    params.paymentType === "balance" ? "balance" : "deposit";

  if (
    isPaid &&
    sessionId &&
    sessionId !== "cs_test_local" &&
    sessionId.startsWith("cs_") &&
    stripeSecret
  ) {
    try {
      const stripe = new Stripe(stripeSecret);
      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ["payment_intent"],
      });
      const paymentIntent =
        typeof session.payment_intent === "object" && session.payment_intent
          ? session.payment_intent
          : null;
      const isRequiresCapture = paymentIntent?.status === "requires_capture";
      const isAuthorizedOrPaid =
        session.payment_status === "paid" || isRequiresCapture;

      if (isAuthorizedOrPaid) {
        const refToMark = session.metadata?.referenceCode || params.ref;
        const isBalance = session.metadata?.paymentType === "balance";
        if (isBalance) resolvedPaymentType = "balance";
        const paidLabel = session.amount_total
          ? `£${(session.amount_total / 100).toFixed(2)}`
          : depositGbp
          ? `£${Number(depositGbp).toFixed(2)}`
          : "deposit";
        const resolvedStatus = isBalance
          ? "BALANCE_PAID"
          : isRequiresCapture
          ? "PRE_AUTHORIZED"
          : "PAID";

        let updatedLead = null;
        if (isLocalDevJsonStoreEnabled() && (refToMark || session.metadata?.leadId)) {
          updatedLead = markLocalQuoteBookedByRef(refToMark || "", {
            leadId: session.metadata?.leadId || undefined,
            depositGbp: session.amount_total
              ? session.amount_total / 100
              : depositGbp,
            sessionId: session.id,
            paymentStatus: resolvedStatus,
          });
        } else if (refToMark || session.metadata?.leadId) {
          await ensureDatabaseReady();
          updatedLead = await markQuoteLeadPaidInDb({
            leadId: session.metadata?.leadId || undefined,
            referenceCode: refToMark || undefined,
            paymentStatus: resolvedStatus,
            sessionId: session.id,
            notePrefix: isBalance
              ? "STRIPE BALANCE PAID"
              : isRequiresCapture
              ? "STRIPE PRE-AUTH HOLD"
              : "STRIPE PAID",
            amountLabel: paidLabel,
          });
        }

        if (updatedLead) {
          await sendBookingPaymentReceiptEmail(updatedLead, resolvedStatus).catch(
            () => {}
          );
        }
      }
    } catch (verifyErr) {
      console.warn("[thank-you] Stripe session verification note:", verifyErr);
    }
  } else if (
    isLocalDevJsonStoreEnabled() &&
    isPaid &&
    sessionId === "cs_test_local" &&
    params.ref
  ) {
    markLocalQuoteBookedByRef(params.ref, {
      depositGbp,
      sessionId,
      paymentStatus:
        resolvedPaymentType === "balance" ? "BALANCE_PAID" : "SIMULATED_PAID",
    });
  }

  const whatsappText = `Hi Vectoremovals, here are photos/details for my quote reference ${reference}.`;

  const headline = isPaid
    ? resolvedPaymentType === "balance"
      ? "Move-Day Balance Paid in Full"
      : isPreAuth
      ? `Slot Reserved — ${depositPct}% Deposit Pre-Authorised`
      : `Booking Confirmed — ${depositPct}% Deposit Received`
    : isCustom
    ? "Custom Quote Request Received"
    : isStripePending
    ? "Quote Saved — Our Team Will Send Your Payment Link"
    : "Thank You — Your Quote Request Is Confirmed";

  const subtitle = isPaid
    ? resolvedPaymentType === "balance"
      ? "Thank you — your remaining balance is cleared and your move is marked Paid in Full. A receipt has been emailed to you."
      : isPreAuth
      ? "Your card hold is placed with £0 fee while our dispatcher confirms your crew within 30 minutes. Once dispatched, your remaining balance is paid directly to the crew on move day."
      : "Your moving crew and vehicle are reserved and your refundable deposit has been received. We have emailed your booking receipt."
    : isCustom
    ? "Because your move includes bespoke requirements, our senior coordinator is reviewing your captured details and will reply within 2 hours (7am – 9pm)."
    : isStripePending
    ? "Your quote and booking request are saved. Our UK coordinator will confirm crew availability and send your secure Stripe payment link or bank transfer details shortly — or message us on WhatsApp below to fast-track."
    : "Our UK move coordinator has received your details and will confirm everything within 2 hours (7am – 9pm).";

  return (
    <section className="bg-brand-muted py-14 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Card className="p-6 sm:p-10 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>

          <p className="mt-4 text-xs font-bold uppercase tracking-widest text-brand-orange">
            Booking Reference: {reference}
          </p>
          <h1 className="mt-2 font-heading text-3xl font-extrabold text-brand-purple sm:text-4xl">
            {headline}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-600">{subtitle}</p>

          {totalGbp && depositGbp && (
            <div className="mt-6 rounded-xl border border-orange-200 bg-orange-50 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Total Fixed Quote
                </p>
                <p className="mt-0.5 font-heading text-2xl font-extrabold text-brand-purple">
                  £{Number(totalGbp).toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">
                  {isPaid
                    ? resolvedPaymentType === "balance"
                      ? "Remaining Balance Paid"
                      : isPreAuth
                      ? `${depositPct}% Deposit Hold Placed`
                      : `${depositPct}% Deposit Paid`
                    : `${depositPct}% Refundable Deposit`}
                </p>
                <p className="mt-0.5 font-heading text-2xl font-extrabold text-emerald-700">
                  £{Number(depositGbp).toFixed(2)}
                </p>
              </div>
            </div>
          )}

          {!totalGbp && minGbp && maxGbp && (
            <div className="mt-6 rounded-xl border border-orange-200 bg-orange-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">
                Your Indicative Guide Estimate
              </p>
              <p className="mt-1 font-heading text-3xl font-extrabold text-brand-purple">
                £{minGbp} – £{maxGbp}
              </p>
            </div>
          )}

          <div className="mt-8 grid grid-cols-1 gap-4 text-left sm:grid-cols-3">
            {[
              {
                icon: Clock,
                title: "1. Crew & Route Check",
                desc: "We confirm access, parking, and arrival timing for your postcodes.",
              },
              {
                icon: Phone,
                title: "2. Written Confirmation",
                desc: "All quote and schedule details are logged under your reference code.",
              },
              {
                icon: Camera,
                title: "3. Optional Photos",
                desc: "Send quick room photos on WhatsApp anytime to help our crew prepare.",
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="rounded-xl border border-slate-200 bg-brand-slate p-4"
                >
                  <Icon className="h-5 w-5 text-brand-orange" />
                  <h2 className="mt-2 font-heading text-sm font-bold text-slate-900">
                    {step.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">{step.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <a
              href={getWhatsAppUrl(whatsappText)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-whatsapp px-6 py-3.5 text-sm font-bold text-white hover:bg-whatsapp-hover"
            >
              <MessageCircle className="h-5 w-5" />
              <span>Send Room Photos on WhatsApp</span>
            </a>
            <a
              href={BRAND.phoneHref}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-slate-900 hover:bg-slate-50"
            >
              <Phone className="h-4 w-4 text-brand-orange" />
              <span>Call {BRAND.phoneDisplay}</span>
            </a>
          </div>

          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-purple hover:text-brand-orange"
            >
              <span>Return to Homepage</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Card>
      </div>
    </section>
  );
}
