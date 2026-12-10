import type { Metadata } from "next";
import { BRAND } from "@/config/brand";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: `Standard UK removals terms and conditions for ${BRAND.name}.`,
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
              {BRAND.legalName} • Reg No. {BRAND.companyNumber} •{" "}
              {BRAND.registeredAddress}
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-bold text-slate-900">
              1. Instant Inventory Quotes & Bespoke Surveys
            </h2>
            <p>
              Standard local and regional moves priced through our online
              inventory builder receive a fixed quote based on declared items,
              access levels, and selected add-ons (packing, dismantling, or
              clearance). 4+ bedroom properties, specialist heavy items
              (&gt;100kg), or moves starting outside our instant pickup zones
              are finalised via coordinator review. A 15%–20% refundable Stripe booking
              deposit reserves your crew and moving day (refunded in full if
              we cannot confirm availability), with the remaining 80%–85% due on move
              day.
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
              3. Goods in Transit & Public Liability Cover
            </h2>
            <p>
              Belongings carried by our crew are protected under our £50,000
              Goods in Transit and Public Liability policies subject to standard
              UK terms regarding undeclared high-value items, hazardous goods,
              or owner-packed fragile cartons.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-bold text-slate-900">
              4. Rescheduling & Cancellations
            </h2>
            <p>
              We understand completion dates can shift. Contact us as soon as
              possible on {BRAND.phoneDisplay} or {BRAND.email} to reschedule
              your moving slot or update your crew allocation.
            </p>
          </section>
        </Card>
      </div>
    </section>
  );
}
