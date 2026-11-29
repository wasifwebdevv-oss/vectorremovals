import type { Metadata } from "next";
import Link from "next/link";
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

export const metadata: Metadata = {
  title: "Quote Request Received",
  robots: { index: false, follow: false },
};

export default async function ThankYouPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; min?: string; max?: string }>;
}) {
  const params = await searchParams;
  const reference = params.ref || "VR-1000";
  const minGbp = params.min;
  const maxGbp = params.max;

  const whatsappText = `Hi Vectoremovals, here are photos/details for my quote reference ${reference}.`;

  return (
    <section className="bg-brand-muted py-14 sm:py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Card className="p-6 sm:p-10 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>

          <p className="mt-4 text-xs font-bold uppercase tracking-widest text-brand-orange">
            Quote Reference: {reference}
          </p>
          <h1 className="mt-2 font-heading text-3xl font-extrabold text-brand-purple sm:text-4xl">
            Thank You — Your Quote Request Is Confirmed
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-600">
            Our UK move coordinator has received your details and will contact
            you with your fixed, guaranteed price within{" "}
            <strong className="text-slate-900">2 hours</strong> (7am – 9pm).
          </p>

          {minGbp && maxGbp && (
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
                desc: "We verify access, parking, and mileage for your exact postcodes.",
              },
              {
                icon: Phone,
                title: "2. Fixed Price Sent",
                desc: "You receive a clear written quote via email, phone, or WhatsApp.",
              },
              {
                icon: Camera,
                title: "3. Optional Photos",
                desc: "Send quick room photos on WhatsApp if you want an even faster fixed price.",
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
