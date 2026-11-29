import { Suspense } from "react";
import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { QuoteForm } from "@/components/quote/QuoteForm";
import { Badge } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Get a Free UK Removal & Storage Quote",
  description:
    "Request a free, no-obligation UK house removal, man and van, or storage quote from Vectoremovals. Instant guide estimate and fixed quote within 2 hours.",
};

export default function QuotePage() {
  return (
    <>
      <section className="bg-brand-purple py-12 sm:py-16 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Badge variant="orange">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Free No-Obligation Quote</span>
          </Badge>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight sm:text-5xl">
            Get Your Free UK Moving or Storage Quote
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-slate-200">
            Fill out your addresses, floor levels, and van preference below for
            an instant ballpark range and a confirmed fixed quote within 2 hours.
          </p>
        </div>
      </section>

      <section className="bg-brand-muted py-12 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <div className="rounded-2xl bg-white p-12 text-center text-sm text-slate-500 shadow-card">
                Loading quote form…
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
