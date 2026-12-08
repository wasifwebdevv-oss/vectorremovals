"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, MapPin, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";

const PROPERTY_QUICK_OPTIONS = [
  { id: "studio-1bed", label: "Studio / 1-Bed Flat (From £275)" },
  { id: "2bed", label: "2-Bed Flat / House (From £375)" },
  { id: "3bed", label: "3-Bed House (From £500)" },
  { id: "4bed-plus", label: "4+ Bed House (Bespoke Quote)" },
  { id: "commercial", label: "Office / Commercial Move" },
] as const;

/**
 * Interactive quick-start route form displayed inside the Hero split layout.
 * Routes straight into `/quote` with optional postcodes and property tier pre-filled.
 */
export function HeroQuickStart() {
  const router = useRouter();
  const uid = useId();
  const [fromPostcode, setFromPostcode] = useState("");
  const [toPostcode, setToPostcode] = useState("");
  const [moveType, setMoveType] = useState<string>("2bed");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (moveType) params.set("type", moveType);
    const cleanedFrom = fromPostcode.trim().toUpperCase();
    const cleanedTo = toPostcode.trim().toUpperCase();
    if (cleanedFrom) params.set("from", cleanedFrom);
    if (cleanedTo) params.set("to", cleanedTo);
    router.push(`/quote?${params.toString()}`);
  }

  return (
    <div className="rounded-2xl border border-white/15 bg-white p-5 sm:p-7 text-slate-900 shadow-2xl">
      <div className="border-b border-slate-100 pb-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-brand-orange">
          Free Instant Estimate
        </p>
        <h2 className="mt-1 font-heading text-xl sm:text-2xl font-extrabold text-brand-purple">
          Start Your Fixed Move Quote
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-slate-600">
          Enter your postcodes below — road distance and starter room items load automatically.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor={`${uid}-from`}
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Pickup Postcode
            </label>
            <div className="relative">
              <MapPin
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-purple/60"
              />
              <Input
                id={`${uid}-from`}
                autoComplete="postal-code"
                value={fromPostcode}
                onChange={(e) => setFromPostcode(e.target.value)}
                placeholder="e.g. EH1 1AA"
                className="pl-9 uppercase placeholder:normal-case"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={`${uid}-to`}
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Drop-Off Postcode
            </label>
            <div className="relative">
              <MapPin
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-orange"
              />
              <Input
                id={`${uid}-to`}
                autoComplete="postal-code"
                value={toPostcode}
                onChange={(e) => setToPostcode(e.target.value)}
                placeholder="e.g. G1 1AX"
                className="pl-9 uppercase placeholder:normal-case"
              />
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor={`${uid}-size`}
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
          >
            Property Size
          </label>
          <Select
            id={`${uid}-size`}
            value={moveType}
            onChange={(e) => setMoveType(e.target.value)}
          >
            {PROPERTY_QUICK_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>

        <Button type="submit" size="lg" className="w-full">
          <span>Build My Fixed Quote</span>
          <ArrowRight className="h-4 w-4" />
        </Button>

        <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] font-medium text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          <span>Takes ~2 mins • First 15 miles free • No card needed to quote</span>
        </div>
      </form>
    </div>
  );
}
