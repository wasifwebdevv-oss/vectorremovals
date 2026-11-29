import type { Metadata } from "next";
import { BRAND } from "@/config/brand";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: `Standard UK removals and storage terms and conditions for ${BRAND.name}.`,
};

export default function TermsPage() {
  return (
    <section className="bg-brand-muted py-14">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Card className="p-6 sm:p-10 space-y-6 text-sm sm:text-base leading-relaxed text-slate-700">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">
              Service Terms
            </p>
            <h1 className="mt-2 font-heading text-3xl font-extrabold text-brand-purple">
              Terms & Conditions
            </h1>
            <p className="mt-2 text-xs text-slate-500">
              {BRAND.legalName} — Template UK removals & storage terms for
              review prior to live trading.
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-bold text-slate-900">
              1. Indicative Estimates vs Confirmed Quotes
            </h2>
            <p>
              Any instant ballpark range displayed online is an indicative guide
              based on selected van size, crew count, and access details. A
              binding fixed or hourly quotation is confirmed in writing by our
              team once addresses, inventory, and access are reviewed.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-bold text-slate-900">
              2. Parking, Access & Waiting Time
            </h2>
            <p>
              Customers are responsible for arranging suitable loading access or
              local council parking suspensions where required. Please advise us
              of narrow lanes, low bridges, stairs without lifts, or restricted
              time windows when requesting your quote.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-bold text-slate-900">
              3. Transit & Storage Cover
            </h2>
            <p>
              Items packed and loaded by our crew are covered under our Goods in
              Transit and Public Liability policies subject to standard UK
              exclusions for undeclared high-value items, hazardous goods, or
              poorly packed owner-packed cartons.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-bold text-slate-900">
              4. Rescheduling & Cancellations
            </h2>
            <p>
              We understand property completion dates can shift. Contact us as
              soon as possible on {BRAND.phoneDisplay} or {BRAND.email} to
              reschedule your slot or arrange interim storage.
            </p>
          </section>
        </Card>
      </div>
    </section>
  );
}
