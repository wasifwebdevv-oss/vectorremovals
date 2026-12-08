import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { CORE_SERVICES } from "@/data/services";
import { Badge, Card } from "@/components/ui/Card";
import { VanGuideSection } from "@/components/sections/VanGuideSection";

export const metadata: Metadata = {
  title: "UK Removals, Packing & Furniture Assembly Services",
  description:
    "Fixed inventory-based house removals, studio & 1-bed Luton moves (from £275), full packing (+£250–£450), £35/item dismantling, and nationwide UK dispatch backed by £50,000 Goods in Transit cover.",
};

export default function ServicesPage() {
  return (
    <>
      <section className="bg-brand-purple py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Badge variant="orange">Fixed Inventory Removals • UK-Wide</Badge>
          <h1 className="mt-4 font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
            Our UK Moving & Packing Services
          </h1>
          <p className="mt-4 max-w-2xl text-base sm:text-lg text-slate-200">
            Every move runs on dedicated Luton 3.5t or 7.5t fleets (15–30+ m³
            usable space) backed by £50,000 Goods in Transit insurance, quilted
            blankets, and transparent fixed pricing from £275.
          </p>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          {CORE_SERVICES.map((service, index) => (
            <Card
              key={service.slug}
              className="card-interactive reveal-on-scroll overflow-hidden grid grid-cols-1 lg:grid-cols-12"
            >
              <div
                className={`lg:col-span-5 ${
                  index % 2 === 1 ? "lg:order-2" : ""
                }`}
              >
                <img
                  src={service.image}
                  alt={service.title}
                  className="h-64 lg:h-full w-full object-cover"
                />
              </div>
              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <h2 className="font-heading text-2xl font-bold text-brand-purple">
                    {service.title}
                  </h2>
                  <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
                    {service.fullDesc}
                  </p>
                  <ul className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {service.bullets.map((b) => (
                      <li
                        key={b}
                        className="flex items-start gap-2 text-sm text-slate-700"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-orange mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap gap-3">
                  <Link
                    href={`/quote?type=${service.quoteType}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-brand-orange px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-orange-hover active:scale-[0.98] transition-all"
                  >
                    <span>Quote {service.title}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <VanGuideSection />
    </>
  );
}
