import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Truck, Warehouse } from "lucide-react";
import { BRAND } from "@/config/brand";
import { Badge, Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "About Vectoremovals — UK Removals & Storage Specialists",
  description:
    "Learn about Vectoremovals: our insured UK removal teams, modern Luton fleet, transparent pricing, and clean containerised storage solutions.",
};

export default function AboutPage() {
  return (
    <>
      <section className="bg-brand-purple py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge variant="orange">{BRAND.tagline}</Badge>
          <h1 className="mt-4 font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
            About {BRAND.name}
          </h1>
          <p className="mt-3 max-w-2xl text-base sm:text-lg text-slate-200">
            Reliable, punctual, and fully insured UK moving and storage
            specialists serving homeowners, renters, and businesses 7 days a
            week.
          </p>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-heading text-3xl font-bold text-brand-purple">
              Built on Care, Punctuality & Honest Pricing
            </h2>
            <p className="text-base leading-relaxed text-slate-600">
              Moving home or relocating an office shouldn’t involve guesswork or
              last-minute price surprises. At {BRAND.name}, we pair experienced,
              uniformed crews with modern tail-lift Luton vans and clean
              containerised storage so every transition runs smoothly.
            </p>
            <ul className="space-y-2.5 pt-2 text-sm text-slate-700">
              {[
                "Goods in Transit & Public Liability insured",
                "Clear quotes capturing floor levels, lifts & inventory upfront",
                "Door-to-vault indoor storage for property chain gaps",
                "London ULEZ-compliant fleet + nationwide UK routes",
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-orange mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <div className="pt-4">
              <Link
                href="/quote"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-orange px-6 py-3 text-sm font-bold text-white hover:bg-brand-orange-hover"
              >
                <span>Request a Free Quote</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Card className="p-6 bg-brand-slate">
              <Truck className="h-7 w-7 text-brand-orange" />
              <h3 className="mt-3 font-heading text-lg font-bold text-brand-purple">
                Modern UK Fleet
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                SWB, LWB, and hydraulic tail-lift Luton vans stocked with
                quilted blankets and straps.
              </p>
            </Card>
            <Card className="p-6 bg-brand-slate">
              <Warehouse className="h-7 w-7 text-brand-orange" />
              <h3 className="mt-3 font-heading text-lg font-bold text-brand-purple">
                Storage Solutions
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                24/7 CCTV-monitored indoor containers with doorstep collection
                and redelivery.
              </p>
            </Card>
            <Card className="p-6 bg-brand-slate sm:col-span-2">
              <ShieldCheck className="h-7 w-7 text-brand-orange" />
              <h3 className="mt-3 font-heading text-lg font-bold text-brand-purple">
                Company Information
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                <strong>{BRAND.legalName}</strong>
                {BRAND.companyNumber ? ` • Company No: ${BRAND.companyNumber}` : ""}
                <br />
                {BRAND.registeredAddress}
              </p>
            </Card>
          </div>
        </div>
      </section>
    </>
  );
}
