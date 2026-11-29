import type { Metadata } from "next";
import { BRAND } from "@/config/brand";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: `How ${BRAND.name} uses essential cookies and consent-based analytics cookies.`,
};

export default function CookiePolicyPage() {
  return (
    <section className="bg-brand-muted py-14">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Card className="p-6 sm:p-10 space-y-6 text-sm sm:text-base leading-relaxed text-slate-700">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">
              PECR & Cookie Consent
            </p>
            <h1 className="mt-2 font-heading text-3xl font-extrabold text-brand-purple">
              Cookie Policy
            </h1>
          </div>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-bold text-slate-900">
              Essential Cookies
            </h2>
            <p>
              We use strictly necessary cookies and browser storage to remember
              your cookie preference, protect our admin portal session, and
              preserve quote attribution during your visit.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-bold text-slate-900">
              Analytics & Advertising Measurement Cookies
            </h2>
            <p>
              Only when you click “Accept All” on our cookie banner do we enable
              Google Consent Mode analytics and Google Ads conversion tracking
              to measure which campaigns help UK customers find {BRAND.name}.
              Selecting “Essential Only” keeps advertising and analytics storage
              denied.
            </p>
          </section>
        </Card>
      </div>
    </section>
  );
}
