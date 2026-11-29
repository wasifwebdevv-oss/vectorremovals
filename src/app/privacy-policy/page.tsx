import type { Metadata } from "next";
import { BRAND } from "@/config/brand";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Privacy Policy (UK GDPR)",
  description: `How ${BRAND.name} collects, uses, and protects your personal information under UK GDPR.`,
};

export default function PrivacyPolicyPage() {
  return (
    <section className="bg-brand-muted py-14">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Card className="p-6 sm:p-10 space-y-6 text-sm sm:text-base leading-relaxed text-slate-700">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">
              UK GDPR & Data Protection Notice
            </p>
            <h1 className="mt-2 font-heading text-3xl font-extrabold text-brand-purple">
              Privacy Policy
            </h1>
            <p className="mt-2 text-xs text-slate-500">
              Data Controller: {BRAND.legalName} ({BRAND.registeredAddress}) •
              Template notice — review with your legal/business details before
              live launch.
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-bold text-slate-900">
              1. Information We Collect
            </h2>
            <p>
              When you request a moving or storage quote, contact us, or request
              a callback, we collect your name, phone number, email address,
              pickup/destination addresses and postcodes, preferred moving
              dates, inventory notes, and technical campaign attribution (such
              as referral source or advertising click identifiers when you
              consent to analytics/advertising cookies).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-bold text-slate-900">
              2. How We Use Your Data
            </h2>
            <p>
              We use your information to prepare and deliver accurate removal or
              storage quotes, schedule crews and vehicles, communicate updates
              about your booking, and measure the effectiveness of our online
              advertising where consent has been granted. We never sell your
              personal data to third-party brokers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-bold text-slate-900">
              3. Lawful Basis & Retention
            </h2>
            <p>
              We process enquiry and booking data under contract preparation /
              performance and legitimate business interests, and optional
              marketing analytics only with your consent. Quote records are
              retained only as long as reasonably necessary for customer service,
              insurance, and UK accounting obligations.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-bold text-slate-900">
              4. Your UK GDPR Rights
            </h2>
            <p>
              You may request access, correction, deletion, or restriction of
              your personal data at any time by emailing{" "}
              <a
                href={`mailto:${BRAND.email}`}
                className="font-semibold text-brand-purple underline"
              >
                {BRAND.email}
              </a>
              .
            </p>
          </section>
        </Card>
      </div>
    </section>
  );
}
