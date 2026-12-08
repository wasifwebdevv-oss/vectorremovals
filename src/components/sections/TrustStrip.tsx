import { CalendarCheck, Gauge, PoundSterling, ShieldCheck } from "lucide-react";

const PILLARS = [
  {
    icon: ShieldCheck,
    title: "£50,000 Transit Cover Included",
    desc: "Goods in Transit & Public Liability protection on every move",
  },
  {
    icon: PoundSterling,
    title: "Fixed Price — No Stair Meter",
    desc: "Stairs & first 15 driving miles priced transparently upfront",
  },
  {
    icon: Gauge,
    title: "Live Usable Van Space Check",
    desc: "Real 15 / 18 / 30 m³ fit tracking + £200 extra van option",
  },
  {
    icon: CalendarCheck,
    title: "15%–20% Refundable Card Hold",
    desc: "Lock your dedicated crew today — balance paid on move day",
  },
];

export function TrustStrip() {
  return (
    <section className="border-b border-slate-200 bg-white py-6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-brand-orange border border-orange-100">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-heading text-sm font-bold text-slate-900">
                    {item.title}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
