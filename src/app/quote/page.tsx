import { Suspense } from "react";
import type { Metadata } from "next";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { QuoteForm } from "@/components/quote/QuoteForm";
import { Badge } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Instant UK Removal Quote & Deposit Booking",
  description:
    "Calculate your instant fixed UK house removal quote in 6 quick steps and lock in your moving date with a 25% deposit.",
};

export default async function QuotePage({
  searchParams,
}: {
  searchParams: Promise<{ cancelled?: string; ref?: string }>;
}) {
  const params = await searchParams;
  const wasCancelled = params.cancelled === "1";

  return (
    <>
      <section className="bg-brand-purple py-12 sm:py-16 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Badge variant="orange">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Instant Fixed Quote • 25% Deposit Booking</span>
          </Badge>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight sm:text-5xl">
            Get Your Instant UK Moving Quote
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-slate-200">
            Answer 6 quick questions to see your itemized fixed quote, or
            request a bespoke assessment for larger homes, long-distance routes,
            and specialist items.
          </p>
        </div>
      </section>

      <section className="bg-brand-muted py-12 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-6">
          {wasCancelled && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
              <span>
                Your deposit payment was cancelled
                {params.ref ? ` (Ref: ${params.ref})` : ""}. You can adjust any
                details below and try checkout again anytime.
              </span>
            </div>
          )}

          <Suspense
            fallback={
              <div className="rounded-2xl bg-white p-12 text-center text-sm text-slate-500 shadow-card">
                Loading quote calculator…
              </div>
            }
          >
            <QuoteForm />
          </Suspense>
        </div>
      </section>
    </>
  );
}
