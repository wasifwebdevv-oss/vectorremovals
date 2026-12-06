import { CalendarCheck, PoundSterling, ShieldCheck, Users } from "lucide-react";

const PILLARS = [
  {
    icon: ShieldCheck,
    title: "£50,000 Transit Insurance",
    desc: "Goods in Transit & Public Liability cover included as standard",
  },
  {
    icon: PoundSterling,
    title: "Instant Fixed Inventory Pricing",
    desc: "Calculated from rooms & stairs — 15%–20% refundable Stripe hold",
  },
  {
    icon: CalendarCheck,
    title: "Available 7 Days a Week",
    desc: "Morning & afternoon slots across Scotland, London & UK routes",
  },
  {
    icon: Users,
    title: "Uniformed Crew & Tail-Lift Fleet",
    desc: "Luton 3.5t & 7.5t trucks stocked with blankets, straps & tools",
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
