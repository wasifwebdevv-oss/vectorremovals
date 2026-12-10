import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  MapPinned,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/Card";

const QUOTE_STEPS = [
  {
    num: "01",
    icon: MapPinned,
    title: "Enter Postcodes & Access",
    desc: "Add both UK addresses, stair/lift levels, and preferred date. Road distance calculates automatically — with your first 15 miles included free.",
  },
  {
    num: "02",
    icon: Boxes,
    title: "Tweak Items & Live Van Space",
    desc: "Adjust our pre-filled starter room list while watching your live van fill bar (m³). Need more space? Add an extra Luton van & mover for +£200.",
  },
  {
    num: "03",
    icon: UserCheck,
    title: "Save Your Move Summary",
    desc: "Enter your name, email, and UK number to save your room list and fixed quote cleanly — zero spam and zero obligation to book.",
  },
  {
    num: "04",
    icon: ClipboardCheck,
    title: "Compare & Lock Your Slot",
    desc: "View clear side-by-side prices for Standard Removal and Full Pack & Move, then reserve your crew with a 15%–20% refundable deposit.",
  },
] as const;

const HOURLY_ISSUES = [
  {
    label: "Traffic & slow stairwells",
    text: "Hourly clock keeps ticking through motorway delays and 2nd-floor walks.",
  },
  {
    label: "Van turns up too small",
    text: "Empty shell volume misleads buyers, forcing painful second trips on move day.",
  },
  {
    label: "Part-load depot sharing",
    text: "Budget quotes often bundle 2–3 households together on multi-drop delays.",
  },
  {
    label: "Surprise extras on arrival",
    text: "Low teaser day rates suddenly jump once heavy sofas or stairs appear.",
  },
] as const;

const VECTOR_ADVANTAGES = [
  {
    label: "Fixed price locked upfront",
    text: "Distance, stair levels, and items are priced before moving day — never by the hour.",
  },
  {
    label: "Honest usable m³ & live check",
    text: "Sized to 15 / 18 / 30 m³ usable space — add a +£200 extra van in one click if needed.",
  },
  {
    label: "Dedicated local crew & van",
    text: "Your uniformed movers go straight from your old door to your new home.",
  },
  {
    label: "15%–20% refundable deposit",
    text: "Lock your slot online with a refundable deposit; remaining balance paid on move day.",
  },
] as const;

/**
 * Explains how Vectoremovals' 5-step fixed calculator works alongside a calm,
 * transparent comparison against unpredictable hourly man-and-van quotes.
 */
export function PricingComparisonSection() {
  return (
    <section className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
        {/* How Your Fixed Quote Works */}
        <div>
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="purple">How It Works</Badge>
            <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-brand-purple sm:text-4xl">
              From Room List to Confirmed Crew in 4 Clear Steps
            </h2>
            <p className="mt-3 text-base text-slate-600">
              No pushy sales calls or vague day-rate guesses — see how your exact
              fixed move price comes together before moving day.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {QUOTE_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="reveal-on-scroll relative rounded-2xl border border-slate-200 bg-brand-slate p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-purple text-white">
                        <Icon className="h-5 w-5 text-brand-orange" />
                      </div>
                      <span className="font-heading text-xs font-extrabold tracking-widest text-brand-purple/40">
                        STEP {step.num}
                      </span>
                    </div>
                    <h3 className="mt-4 font-heading text-lg font-bold text-brand-purple">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600">
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Calm Comparison: Typical Hourly Estimate vs Vectoremovals Fixed Price */}
        <div className="rounded-2xl border border-slate-200 bg-brand-muted p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">
                Why Choose Fixed Inventory Pricing
              </p>
              <h3 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-brand-purple">
                Transparent Quotes vs. Unpredictable Hourly Clocks
              </h3>
            </div>
            <Link
              href="/quote"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-orange px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-brand-orange-hover active:scale-[0.98] transition-all shrink-0 self-start lg:self-auto"
            >
              <span>Calculate Your Fixed Price</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Left: Typical Hourly Van Quote */}
            <div className="rounded-xl border border-slate-200 bg-white/80 p-5 sm:p-6 space-y-4">
              <div>
                <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Typical Hourly Quote
                </span>
                <p className="mt-2 font-heading text-lg font-bold text-slate-800">
                  Vague &ldquo;From £49/hr&rdquo; Van Ads
                </p>
              </div>
              <ul className="space-y-3 text-xs sm:text-sm text-slate-600">
                {HOURLY_ISSUES.map((row) => (
                  <li
                    key={row.label}
                    className="rounded-lg bg-slate-50 px-3.5 py-2.5 border border-slate-100"
                  >
                    <p className="font-semibold text-slate-800">{row.label}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{row.text}</p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right: Vectoremovals Fixed Price */}
            <div className="rounded-xl border-2 border-brand-purple bg-white p-5 sm:p-6 shadow-card space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                    Vectoremovals Fixed Price
                  </span>
                  <p className="mt-2 font-heading text-lg font-bold text-brand-purple">
                    Verified Room List &amp; Guaranteed Total
                  </p>
                </div>
              </div>
              <ul className="space-y-3 text-xs sm:text-sm text-slate-700">
                {VECTOR_ADVANTAGES.map((row) => (
                  <li
                    key={row.label}
                    className="flex items-start gap-2.5 rounded-lg bg-brand-slate px-3.5 py-2.5 border border-slate-100"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-brand-purple">{row.label}</p>
                      <p className="mt-0.5 text-xs text-slate-600">{row.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
