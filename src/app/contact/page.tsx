import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { BRAND, getWhatsAppUrl } from "@/config/brand";
import { Badge, Card } from "@/components/ui/Card";
import { ContactForm } from "@/components/sections/ContactForm";

export const metadata: Metadata = {
  title: "Contact Vectoremovals — Call, WhatsApp or Request a Callback",
  description:
    "Speak with our UK removals dispatch team 7 days a week by phone, WhatsApp, email, or callback form across Central Belt Scotland, London & the UK.",
};

export default function ContactPage() {
  return (
    <>
      <section className="bg-brand-purple py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge variant="orange">7 Days a Week Support</Badge>
          <h1 className="mt-4 font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
            Contact {BRAND.name}
          </h1>
          <p className="mt-3 max-w-2xl text-base sm:text-lg text-slate-200">
            Questions about heavy pianos, 4+ bed video surveys, packing, or
            nationwide routes? Reach our UK coordination team directly below.
          </p>
        </div>
      </section>

      <section className="bg-brand-muted py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-5">
            <Card className="p-6 space-y-5">
              <h2 className="font-heading text-xl font-bold text-brand-purple">
                Direct UK Contact Details
              </h2>

              <a
                href={BRAND.phoneHref}
                className="flex items-start gap-3.5 rounded-xl border border-slate-200 p-4 hover:border-brand-orange transition"
              >
                <Phone className="h-5 w-5 text-brand-orange mt-0.5" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Call Us
                  </p>
                  <p className="font-heading text-lg font-bold text-brand-purple">
                    {BRAND.phoneDisplay}
                  </p>
                </div>
              </a>

              <a
                href={getWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3.5 rounded-xl border border-emerald-200 bg-whatsapp-soft p-4 hover:border-whatsapp transition"
              >
                <MessageCircle className="h-5 w-5 text-whatsapp mt-0.5" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    WhatsApp Fast Quote
                  </p>
                  <p className="font-heading text-lg font-bold text-slate-900">
                    {BRAND.whatsappDisplay}
                  </p>
                </div>
              </a>

              <div className="space-y-3 pt-2 text-sm text-slate-700">
                <p className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-brand-orange shrink-0" />
                  <a href={`mailto:${BRAND.email}`} className="hover:underline">
                    {BRAND.email}
                  </a>
                </p>
                <p className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 text-brand-orange shrink-0" />
                  <span>{BRAND.operatingHours}</span>
                </p>
                <p className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-brand-orange shrink-0 mt-0.5" />
                  <span>{BRAND.serviceCoverage}</span>
                </p>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-7">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}
