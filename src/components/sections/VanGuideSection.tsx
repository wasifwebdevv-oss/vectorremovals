import Link from "next/link";
import { ArrowRight, CheckCircle2, Truck } from "lucide-react";
import { VAN_SIZE_GUIDE } from "@/data/services";
import { Badge, Card } from "@/components/ui/Card";

export function VanGuideSection() {
  return (
    <section className="bg-brand-slate py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="purple">Fleet & Rate Guide</Badge>
          <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-brand-purple sm:text-4xl">
            Not Sure Which Van Size You Need?
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Compare our UK fleet capacities and indicative guide rates, then
            select the right van in one click.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {VAN_SIZE_GUIDE.map((van) => (
            <Card
              key={van.id}
              className={`relative flex flex-col justify-between p-6 transition hover:shadow-elevated ${
                van.popular
                  ? "border-2 border-brand-orange ring-1 ring-brand-orange/20"
                  : ""
              }`}
            >
              {van.popular && (
                <span className="absolute -top-3 right-5 rounded-full bg-brand-orange px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm">
                  Most Popular
                </span>
              )}

              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-purple text-white">
                    <Truck className="h-5 w-5 text-brand-orange" />
                  </div>
                  <span className="font-heading text-base font-extrabold text-brand-orange">
                    {van.rateFrom}
                  </span>
                </div>

                <h3 className="mt-4 font-heading text-lg font-bold text-slate-900">
                  {van.name}
                </h3>
                <p className="mt-1 text-sm font-medium text-brand-purple">
                  {van.idealFor}
                </p>

                <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 border border-slate-100">
                  <p className="font-semibold text-slate-800">{van.capacity}</p>
                  <p className="mt-0.5">{van.dimensions}</p>
                </div>

                <ul className="mt-4 space-y-2">
                  {van.highlights.map((pt) => (
                    <li
                      key={pt}
                      className="flex items-start gap-2 text-xs text-slate-600"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-orange mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100">
                <Link
                  href={`/quote?van=${van.id}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-purple px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-purple-light transition-colors"
                >
                  <span>Select This Van</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
