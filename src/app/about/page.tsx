import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import { BRAND } from "@/config/brand";
import { Badge, Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "About Vectoremovals — Fixed-Price UK Removals Specialists",
  description:
    "Learn about Vectoremovals: our Luton 3.5t & 7.5t fleet, £50,000 Goods in Transit cover, instant inventory pricing, and Central Scotland, London & UK coverage.",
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
            Door-to-door fixed-price UK removals backed by £50,000 transit
            cover, tailored Luton capacity, and honest access-based pricing 7
            days a week.
          </p>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-heading text-3xl font-bold text-brand-purple">
              Built on Accurate Capacity & Honest Pricing
            </h2>
            <p className="text-base leading-relaxed text-slate-600">
              Moving home or relocating an office shouldn’t rely on vague hourly
              van estimates. At {BRAND.name}, we pair uniformed crews and tail-lift
              Luton 3.5t & 7.5t fleets with an inventory calculator that gets
              vehicle size, stair carry, and fixed pricing right first time.
            </p>
            <ul className="space-y-2.5 pt-2 text-sm text-slate-700">
              {[
                "£50,000 Goods in Transit & Public Liability insurance as standard",
                "Clear fixed inventory quotes capturing floor levels & stairs upfront",
                "15%–20% refundable Stripe booking deposit — balance paid on move day",
                "Central Belt Scotland, Greater London & Nationwide Partner Dispatch",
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
                className="inline-flex items-center gap-2 rounded-xl bg-brand-orange px-6 py-3 text-sm font-bold text-white hover:bg-brand-orange-hover active:scale-[0.98] transition-all"
              >
                <span>Build Instant Quote</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Card className="card-interactive p-6 bg-brand-slate">
              <Truck className="h-7 w-7 text-brand-orange" />
              <h3 className="mt-3 font-heading text-lg font-bold text-brand-purple">
                Luton 3.5t & 7.5t Fleet
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                15 m³, 18 m³, and 30 m³ usable box-body tail-lift capacities
                (expandable by +15 m³ per extra Luton van) stocked with quilted
                blankets, mattress bags &amp; ratchet straps.
              </p>
            </Card>
            <Card className="card-interactive p-6 bg-brand-slate">
              <PackageCheck className="h-7 w-7 text-brand-orange" />
              <h3 className="mt-3 font-heading text-lg font-bold text-brand-purple">
                Packing & Dismantling
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Optional Full Packing & Materials (+£250–£450), £35/item
                assembly, plus Pre-Move Furniture Clearance.
              </p>
            </Card>
            <Card className="p-6 bg-brand-slate sm:col-span-2">
              <ShieldCheck className="h-7 w-7 text-brand-orange" />
              <h3 className="mt-3 font-heading text-lg font-bold text-brand-purple">
                Company Information
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                <strong>{BRAND.legalName}</strong>
                {BRAND.companyNumber ? ` • Reg No. ${BRAND.companyNumber}` : ""}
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
