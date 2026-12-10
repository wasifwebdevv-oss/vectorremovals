import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { FAQ_ITEMS } from "@/data/faqs";
import { getWhatsAppUrl } from "@/config/brand";
import { buildFaqJsonLd } from "@/lib/seo";
import { FaqAccordion } from "@/components/ui/FaqAccordion";
import { Badge, Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Frequently Asked Questions — Fixed Quotes, Fleet & Insurance",
  description:
    "Clear answers about our inventory quote builder, Luton 3.5t & 7.5t fleets, 15%–20% refundable deposits, £50,000 transit cover, packing, and dismantling.",
};

export default function FaqPage() {
  const faqSchema = buildFaqJsonLd(FAQ_ITEMS);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <section className="bg-brand-purple py-16 text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Badge variant="orange">Help Centre</Badge>
          <h1 className="mt-4 font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
            Frequently Asked Questions
          </h1>
          <p className="mt-3 text-base sm:text-lg text-slate-200">
            Everything you need to know about instant fixed inventory pricing,
            Luton fleets, £50,000 cover, packing, dismantling, and refundable
            booking deposits.
          </p>
        </div>
      </section>

      <section className="bg-brand-muted py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-10">
          <FaqAccordion items={FAQ_ITEMS} />

          <Card className="p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h2 className="font-heading text-xl font-bold text-brand-purple">
                Still Have a Question?
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Message us on WhatsApp or request a tailored move quote in under
                2 minutes.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-whatsapp px-4 py-2.5 text-sm font-semibold text-white hover:bg-whatsapp-hover"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp Us</span>
              </a>
              <Link
                href="/quote"
                className="inline-flex items-center gap-2 rounded-lg bg-brand-orange px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-orange-hover active:scale-[0.98] transition-all"
              >
                <span>Instant Quote</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Card>
        </div>
      </section>
    </>
  );
}
