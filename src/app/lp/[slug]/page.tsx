import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CheckCircle2, MessageCircle, ShieldCheck, Star } from "lucide-react";
import { getLandingPageBySlug, LANDING_PAGES } from "@/data/landing-pages";
import { BRAND, getWhatsAppUrl } from "@/config/brand";
import { Badge, Card } from "@/components/ui/Card";
import { QuoteForm } from "@/components/quote/QuoteForm";
import { TrustStrip } from "@/components/sections/TrustStrip";
import {
  isOnlinePaymentActiveServer,
  isQuoteTestModeEnabledServer,
} from "@/server/config/runtimeFlags";

export function generateStaticParams() {
  return LANDING_PAGES.map((lp) => ({ slug: lp.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (slug === "storage") {
    return { title: "UK Removal Services" };
  }
  const lp = getLandingPageBySlug(slug);
  if (!lp) return { title: "Landing Page Not Found" };

  return {
    title: lp.headline,
    description: lp.subheadline,
  };
}

export default async function CampaignLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === "storage") {
    redirect("/services");
  }
  const lp = getLandingPageBySlug(slug);
  if (!lp) notFound();

  return (
    <>
      <section className="bg-brand-purple py-12 sm:py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <Badge variant="orange">
              <Star className="h-3.5 w-3.5 fill-white" />
              <span>{lp.badge}</span>
            </Badge>
            <h1 className="mt-4 font-heading text-3xl font-extrabold tracking-tight sm:text-5xl leading-tight">
              {lp.headline}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-200">
              {lp.subheadline}
            </p>
            <ul className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {lp.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2 text-sm text-slate-100"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-orange mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#lp-quote-form"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-orange px-6 py-3.5 text-sm font-bold text-white hover:bg-brand-orange-hover active:scale-[0.98] transition-all"
              >
                <span>Build Instant Quote</span>
              </a>
              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-whatsapp px-6 py-3.5 text-sm font-bold text-white hover:bg-whatsapp-hover"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp Photos</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Card className="bg-white/10 border-white/15 p-6 text-white backdrop-blur-sm space-y-4">
              <div className="flex items-center gap-2 text-brand-orange font-bold text-sm">
                <ShieldCheck className="h-5 w-5" />
                <span>{BRAND.googleRating} Rated UK Service</span>
              </div>
              {lp.trustPoints.map((tp) => (
                <div
                  key={tp.title}
                  className="border-t border-white/10 pt-3 first:border-0 first:pt-0"
                >
                  <h2 className="font-heading text-base font-bold text-white">
                    {tp.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-200">
                    {tp.desc}
                  </p>
                </div>
              ))}
            </Card>
          </div>
        </div>
      </section>

      <TrustStrip />

      <section id="lp-quote-form" className="bg-brand-muted py-12 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Suspense fallback={<div className="p-8 text-center">Loading quote form…</div>}>
            <QuoteForm
              defaultMoveType={lp.defaultMoveType}
              defaultVanSize={lp.defaultVanSize}
              initialTestModeEnabled={isQuoteTestModeEnabledServer()}
              stripeCheckoutEnabled={isOnlinePaymentActiveServer()}
            />
          </Suspense>
        </div>
      </section>
    </>
  );
}
