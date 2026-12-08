import Link from "next/link";
import { ArrowRight, CheckCircle2, PlusCircle, Truck } from "lucide-react";
import { VAN_SIZE_GUIDE, type VanGuideItem } from "@/data/services";
import { Badge, Card } from "@/components/ui/Card";

const VAN_TO_QUOTE_TYPE: Record<VanGuideItem["id"], string> = {
  "luton-15": "studio-1bed",
  "maxi-18": "2bed",
  "lorry-30": "3bed",
  "bespoke-4bed": "4bed-plus",
};

const STRAIGHTFORWARD_RATES = [
  {
    label: "Driving Mileage",
    value: "First 15 miles free",
    detail: "£1.80/mi (1–2 Bed) or £2.40/mi (3-Bed) after 15 miles",
  },
  {
    label: "Fixed Stair Access",
    value: "Ground / Lift: £0",
    detail: "1st–2nd floor £60–£90 • 3rd+ floor £120–£180 flat fee",
  },
  {
    label: "Full Pack & Materials",
    value: "+£250 to +£450",
    detail: "Includes double-walled boxes, bubble wrap, paper & crew",
  },
  {
    label: "Furniture Dismantling",
    value: "£35 per item",
    detail: "Beds, wardrobes & dining tables dismantled and rebuilt",
  },
] as const;

export function VanGuideSection() {
  return (
    <section className="bg-brand-slate py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="purple">Transparent Fixed Pricing &amp; Usable Fleet</Badge>
          <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-brand-purple sm:text-4xl">
            Honest Rates Sized to Real Van Space
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Every tier uses realistic usable loading space (not empty shell
            dimensions) so your furniture fits safely in one planned move.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {VAN_SIZE_GUIDE.map((van) => (
            <Card
              key={van.id}
              className={`card-interactive reveal-on-scroll relative flex flex-col justify-between p-6 ${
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
                  href={`/quote?type=${VAN_TO_QUOTE_TYPE[van.id]}`}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold active:scale-[0.98] transition-all ${
                    van.popular
                      ? "bg-brand-orange text-white hover:bg-brand-orange-hover"
                      : "bg-brand-purple text-white hover:bg-brand-purple-light"
                  }`}
                >
                  <span>Build Quote For This Size</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Card>
          ))}
        </div>

        {/* Extra Van & Transparent Add-Ons */}
        <div className="mt-8 space-y-4">
          <div className="rounded-2xl border border-orange-200 bg-orange-50/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <PlusCircle className="h-5 w-5 text-brand-orange shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-slate-700">
                <p className="font-heading font-bold text-brand-purple text-sm sm:text-base">
                  More furniture than fits one van? Add an Extra Luton Van &amp; Mover for +£200
                </p>
                <p className="mt-0.5">
                  In the inventory step, if your items reach 100% van capacity you can add{" "}
                  <strong>+1 Luton Van &amp; +1 Extra Mover</strong> in one click (+15 m³ usable
                  space, +£0.90/mile after 15 miles) — your property tier stays the same.
                </p>
              </div>
            </div>
            <Link
              href="/quote"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand-purple px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-purple-light transition-colors"
            >
              <span>Check My Load Size</span>
              <ArrowRight className="h-3.5 w-3.5 text-brand-orange" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {STRAIGHTFORWARD_RATES.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3.5"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {item.label}
                </p>
                <p className="mt-1 font-heading text-base font-extrabold text-brand-purple">
                  {item.value}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
