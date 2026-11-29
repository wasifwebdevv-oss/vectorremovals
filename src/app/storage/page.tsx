import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Truck,
  Warehouse,
} from "lucide-react";
import { Badge, Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Secure UK Storage Solutions — Door-to-Vault Collection",
  description:
    "Clean, 24/7 CCTV-monitored UK containerised storage with door-to-vault collection and redelivery. Ideal for property chains, renovations, and students.",
};

const STORAGE_STEPS = [
  {
    step: "1",
    title: "We Collect From Your Door",
    desc: "Our uniformed crew arrives with quilted blankets and boxes, wraps your furniture, and loads everything carefully—no self-hire van required.",
  },
  {
    step: "2",
    title: "Stored in 24/7 CCTV Vaults",
    desc: "Your belongings are sealed in clean, dry, indoor timber containers monitored around the clock by CCTV and intruder alarms.",
  },
  {
    step: "3",
    title: "Delivered When You're Ready",
    desc: "Once you get your new keys or finish renovating, let us know your date and we deliver everything straight into your chosen rooms.",
  },
];

export default function StoragePage() {
  return (
    <>
      <section className="bg-brand-purple py-16 sm:py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <Badge variant="orange">Moving • Storage • Solutions</Badge>
            <h1 className="mt-4 font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
              Door-to-Vault UK Storage Solutions
            </h1>
            <p className="mt-4 text-base sm:text-lg leading-relaxed text-slate-200">
              Skip renting a van and unloading into self-storage corridors twice.
              Vectoremovals collects straight from your home or office, stores
              everything cleanly in our secure facility, and redelivers on demand.
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                href="/quote?type=storage"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-orange px-6 py-3.5 text-sm font-bold text-white hover:bg-brand-orange-hover"
              >
                <span>Get a Storage Quote</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-bold text-white hover:bg-white/20"
              >
                <span>Ask Our Storage Team</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <img
              src="/images/service-storage.jpg"
              alt="Clean modern UK indoor containerised storage facility"
              className="rounded-2xl border border-white/15 shadow-elevated w-full h-72 sm:h-80 object-cover"
            />
          </div>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-heading text-3xl font-bold text-brand-purple">
              How Our Collection & Storage Works
            </h2>
            <p className="mt-2 text-slate-600">
              Zero double-handling, flexible weekly or monthly terms, and full
              insurance protection.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STORAGE_STEPS.map((item) => (
              <Card key={item.step} className="p-6">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-orange text-base font-bold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 font-heading text-xl font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.desc}
                </p>
              </Card>
            ))}
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-4">
            {[
              { icon: Camera, title: "24/7 HD CCTV", desc: "Monitored indoor storage facility" },
              { icon: Lock, title: "Sealed Vaults", desc: "Dry, dust-free timber containers" },
              { icon: Truck, title: "Doorstep Collection", desc: "Uniformed crew loads & wraps" },
              { icon: ShieldCheck, title: "Insured Cover", desc: "Transit & storage protection" },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-xl border border-slate-200 bg-brand-slate p-5"
                >
                  <Icon className="h-6 w-6 text-brand-orange" />
                  <h4 className="mt-3 font-heading text-base font-bold text-slate-900">
                    {feat.title}
                  </h4>
                  <p className="mt-1 text-xs text-slate-600">{feat.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-12 rounded-2xl bg-brand-muted border border-slate-200 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h3 className="font-heading text-2xl font-bold text-brand-purple flex items-center gap-2">
                <Warehouse className="h-6 w-6 text-brand-orange" />
                Ideal For Chain Breaks, Renovations & Moving Abroad
              </h3>
              <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-brand-orange" />
                  <span>From £65/month for compact vaults</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-brand-orange" />
                  <span>No long-term lock-in contracts</span>
                </li>
              </ul>
            </div>
            <Link
              href="/quote?type=storage"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-orange px-6 py-3.5 text-sm font-bold text-white hover:bg-brand-orange-hover"
            >
              <span>Request Storage Quote</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
