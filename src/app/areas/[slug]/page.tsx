import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, MapPin } from "lucide-react";
import { getAreaBySlug, UK_AREAS } from "@/data/areas";
import { Badge, Card } from "@/components/ui/Card";
import { QuoteForm } from "@/components/quote/QuoteForm";
import {
  isOnlinePaymentActiveServer,
  isQuoteTestModeEnabledServer,
} from "@/server/config/runtimeFlags";

export function generateStaticParams() {
  return UK_AREAS.map((area) => ({ slug: area.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const area = getAreaBySlug(slug);
  if (!area) return { title: "UK Area Not Found" };

  return {
    title: `${area.name} House Removals, Packing & Fixed Quotes`,
    description: area.intro,
  };
}

export default async function AreaDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const area = getAreaBySlug(slug);
  if (!area) notFound();
  const initialTestModeEnabled = isQuoteTestModeEnabledServer();

  return (
    <>
      <section className="bg-brand-purple py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge variant="orange">
            <MapPin className="h-3.5 w-3.5" />
            <span>{area.region}</span>
          </Badge>
          <h1 className="mt-4 font-heading text-3xl font-extrabold tracking-tight sm:text-5xl">
            {area.headline}
          </h1>
          <p className="mt-4 max-w-2xl text-base sm:text-lg text-slate-200">
            {area.intro}
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs sm:text-sm font-medium text-white">
            <MapPin className="h-4 w-4 shrink-0 text-brand-orange" />
            <span>Postcodes covered: {area.postcodes}</span>
          </div>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <Card className="lg:col-span-7 p-6 sm:p-8">
            <h2 className="font-heading text-2xl font-bold text-brand-purple">
              Why Choose Vectoremovals in {area.name}
            </h2>
            <ul className="mt-5 space-y-3">
              {area.highlights.map((h) => (
                <li
                  key={h}
                  className="flex items-start gap-2.5 text-sm sm:text-base text-slate-700"
                >
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-orange mt-0.5" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="lg:col-span-5 p-6 sm:p-8 bg-brand-slate">
            <h3 className="font-heading text-xl font-bold text-brand-purple">
              Popular {area.name} Routes
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
              {area.popularRoutes.map((route) => (
                <li
                  key={route}
                  className="flex items-center gap-2 rounded-lg bg-white px-3.5 py-2.5 border border-slate-200 font-medium"
                >
                  <ArrowRight className="h-4 w-4 text-brand-orange shrink-0" />
                  <span>{route}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/areas"
              className="mt-5 inline-block text-xs font-bold text-brand-purple underline hover:text-brand-orange"
            >
              Browse all UK coverage areas →
            </Link>
          </Card>
        </div>
      </section>

      <section className="bg-brand-muted py-14">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-8 text-center font-heading text-3xl font-bold text-brand-purple">
            Get a Free {area.name} Removal Quote
          </h2>
          <Suspense fallback={<div className="p-8 text-center">Loading form…</div>}>
            <QuoteForm
              initialTestModeEnabled={initialTestModeEnabled}
              stripeCheckoutEnabled={isOnlinePaymentActiveServer()}
            />
          </Suspense>
        </div>
      </section>
    </>
  );
}
