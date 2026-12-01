"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Loader2,
  MapPin,
  Package,
  ShieldCheck,
  User,
} from "lucide-react";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { Button } from "@/components/ui/Button";
import { getAttribution } from "@/lib/attribution";
import { trackEvent } from "@/lib/tracking";
import { calculateBallparkEstimate } from "@/server/services/estimator";

interface QuoteFormProps {
  defaultMoveType?: string;
  defaultVanSize?: string;
  compactHeader?: boolean;
}

const VALID_MOVE_TYPES = new Set([
  "small",
  "home",
  "long-distance",
  "storage",
  "office",
  "packing",
  "furniture-collection",
  "waste",
]);

const VALID_VANS = new Set([
  "small-van",
  "medium-van",
  "lwb-van",
  "luton-van",
  "multi-van",
  "not-sure",
]);

export function QuoteForm({
  defaultMoveType = "",
  defaultVanSize = "",
  compactHeader = false,
}: QuoteFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const [moveDate, setMoveDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("Morning (8am – 12pm)");

  const [fromAddress, setFromAddress] = useState("");
  const [fromPostcode, setFromPostcode] = useState("");
  const [fromFloor, setFromFloor] = useState("ground");
  const [fromLift, setFromLift] = useState("no");

  const [toAddress, setToAddress] = useState("");
  const [toPostcode, setToPostcode] = useState("");
  const [toFloor, setToFloor] = useState("ground");
  const [toLift, setToLift] = useState("no");

  const [moveType, setMoveType] = useState(defaultMoveType);
  const [vanSize, setVanSize] = useState(defaultVanSize);
  const [helpers, setHelpers] = useState("driver-1-helper");
  const [largeItems, setLargeItems] = useState("");
  const [approxBoxes, setApproxBoxes] = useState("");
  const [needsStorage, setNeedsStorage] = useState(defaultMoveType === "storage");
  const [needsPacking, setNeedsPacking] = useState(defaultMoveType === "packing");
  const [specialInstructions, setSpecialInstructions] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [todayIso, setTodayIso] = useState("");

  useEffect(() => {
    setTodayIso(new Date().toISOString().split("T")[0] || "");
  }, []);

  // Sync URL query params (?type=storage&van=luton-van) on mount / navigation
  useEffect(() => {
    const paramType = searchParams.get("type");
    const paramVan = searchParams.get("van");

    if (paramType && VALID_MOVE_TYPES.has(paramType)) {
      setMoveType(paramType);
      if (paramType === "storage") setNeedsStorage(true);
      if (paramType === "packing") setNeedsPacking(true);
    }
    if (paramVan && VALID_VANS.has(paramVan)) {
      setVanSize(paramVan);
    }
  }, [searchParams]);

  const ballpark = useMemo(
    () =>
      calculateBallparkEstimate({
        vanSize,
        helpers,
        moveType,
        fromFloor,
        fromLift,
        toFloor,
        toLift,
        needsPacking,
        needsStorage,
      }),
    [
      vanSize,
      helpers,
      moveType,
      fromFloor,
      fromLift,
      toFloor,
      toLift,
      needsPacking,
      needsStorage,
    ]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (!moveType || !vanSize) {
      setErrorMsg("Please select both your Move Type and Van Size.");
      return;
    }

    setSubmitting(true);
    try {
      const attribution = getAttribution();
      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          email,
          moveDate,
          preferredTime,
          fromAddress,
          fromPostcode,
          fromFloor,
          fromLift,
          toAddress,
          toPostcode,
          toFloor,
          toLift,
          moveType,
          vanSize,
          helpers,
          largeItems,
          approxBoxes: approxBoxes ? Number(approxBoxes) : undefined,
          needsStorage,
          needsPacking,
          specialInstructions,
          attribution,
        }),
      });

      const result = (await response.json()) as {
        ok: boolean;
        referenceCode?: string;
        estimate?: { minGbp: number; maxGbp: number } | null;
        error?: string;
      };

      if (!response.ok || !result.ok || !result.referenceCode) {
        setErrorMsg(
          result.error || "Please check all required fields and try again."
        );
        setSubmitting(false);
        return;
      }

      trackEvent("quote_submit", {
        referenceCode: result.referenceCode,
        moveType,
        vanSize,
        estimatedMinGbp: result.estimate?.minGbp,
      });

      const query = new URLSearchParams({
        ref: result.referenceCode,
        ...(result.estimate
          ? {
              min: String(result.estimate.minGbp),
              max: String(result.estimate.maxGbp),
            }
          : {}),
      });
      router.push(`/thank-you?${query.toString()}`);
    } catch {
      setErrorMsg(
        "Network error submitting your quote. Please try again or call/WhatsApp us."
      );
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-elevated"
    >
      {!compactHeader && (
        <div className="mb-7 border-b border-slate-100 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-heading text-2xl font-bold text-brand-purple">
                Move & Storage Quote Details
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Complete the 4 quick steps below for an instant guide estimate
                and a fixed quote within 2 hours.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-brand-orange border border-orange-200">
              <ShieldCheck className="h-4 w-4" />
              No Obligation
            </span>
          </div>
        </div>
      )}

      <div className="space-y-8">
        {/* Step 1: Personal Details */}
        <section>
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-purple text-xs font-bold text-white">
              1
            </span>
            <h4 className="font-heading text-base font-bold text-slate-900 flex items-center gap-2">
              <User className="h-4 w-4 text-brand-orange" />
              Personal Details
            </h4>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Full Name *
              </label>
              <Input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Sarah Jenkins"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                UK Phone Number *
              </label>
              <Input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 07700 900123"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Email Address *
              </label>
              <Input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. sarah@example.co.uk"
              />
            </div>
          </div>
        </section>

        {/* Step 2: Schedule */}
        <section>
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-purple text-xs font-bold text-white">
              2
            </span>
            <h4 className="font-heading text-base font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-brand-orange" />
              When Are You Moving?
            </h4>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Preferred Moving Date *
              </label>
              <Input
                required
                type="date"
                min={todayIso || undefined}
                value={moveDate}
                onChange={(e) => setMoveDate(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Preferred Arrival Window *
              </label>
              <Select
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
              >
                <option value="Morning (8am – 12pm)">Morning (8am – 12pm)</option>
                <option value="Afternoon (12pm – 4pm)">Afternoon (12pm – 4pm)</option>
                <option value="Evening (4pm onwards)">Evening (4pm onwards)</option>
                <option value="Flexible">Flexible / Any Time</option>
              </Select>
            </div>
          </div>
        </section>

        {/* Step 3: Pickup & Drop-off */}
        <section>
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-purple text-xs font-bold text-white">
              3
            </span>
            <h4 className="font-heading text-base font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-brand-orange" />
              Pickup & Drop-Off Locations
            </h4>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Moving From */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-purple text-xs font-bold text-white">
                  A
                </span>
                <span className="font-heading text-sm font-bold text-slate-900">
                  Moving From
                </span>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Street Address *
                </label>
                <Input
                  required
                  value={fromAddress}
                  onChange={(e) => setFromAddress(e.target.value)}
                  placeholder="House/Flat No. & Street Name"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-4">
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Postcode *
                  </label>
                  <Input
                    required
                    value={fromPostcode}
                    onChange={(e) => setFromPostcode(e.target.value)}
                    placeholder="e.g. E11 2AB"
                    className="uppercase placeholder:normal-case"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Floor Level
                  </label>
                  <Select
                    value={fromFloor}
                    onChange={(e) => setFromFloor(e.target.value)}
                  >
                    <option value="ground">Ground Floor</option>
                    <option value="1st">1st Floor</option>
                    <option value="2nd">2nd Floor</option>
                    <option value="3rd">3rd Floor</option>
                    <option value="4th+">4th Floor+</option>
                  </Select>
                </div>
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Lift?
                  </label>
                  <Select
                    value={fromLift}
                    onChange={(e) => setFromLift(e.target.value)}
                  >
                    <option value="no">No</option>
                    <option value="yes">Yes</option>
                  </Select>
                </div>
              </div>
            </div>

            {/* Moving To */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-orange text-xs font-bold text-white">
                  B
                </span>
                <span className="font-heading text-sm font-bold text-slate-900">
                  Moving To
                </span>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Street Address *
                </label>
                <Input
                  required
                  value={toAddress}
                  onChange={(e) => setToAddress(e.target.value)}
                  placeholder="Destination Street or 'Into Storage'"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-4">
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Postcode *
                  </label>
                  <Input
                    required
                    value={toPostcode}
                    onChange={(e) => setToPostcode(e.target.value)}
                    placeholder="e.g. SW1A 1AA"
                    className="uppercase placeholder:normal-case"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Floor Level
                  </label>
                  <Select
                    value={toFloor}
                    onChange={(e) => setToFloor(e.target.value)}
                  >
                    <option value="ground">Ground Floor</option>
                    <option value="1st">1st Floor</option>
                    <option value="2nd">2nd Floor</option>
                    <option value="3rd">3rd Floor</option>
                    <option value="4th+">4th Floor+</option>
                  </Select>
                </div>
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Lift?
                  </label>
                  <Select
                    value={toLift}
                    onChange={(e) => setToLift(e.target.value)}
                  >
                    <option value="no">No</option>
                    <option value="yes">Yes</option>
                  </Select>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Step 4: Move Requirements */}
        <section>
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-purple text-xs font-bold text-white">
              4
            </span>
            <h4 className="font-heading text-base font-bold text-slate-900 flex items-center gap-2">
              <Package className="h-4 w-4 text-brand-orange" />
              Move & Storage Requirements
            </h4>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Type of Move *
              </label>
              <Select
                required
                value={moveType}
                onChange={(e) => {
                  setMoveType(e.target.value);
                  if (e.target.value === "storage") setNeedsStorage(true);
                  if (e.target.value === "packing") setNeedsPacking(true);
                }}
              >
                <option value="">Select move type…</option>
                <option value="small">Small Move / Man & Van</option>
                <option value="home">Full Home Removal</option>
                <option value="long-distance">Long Distance UK Move</option>
                <option value="storage">Storage Solutions</option>
                <option value="office">Office Relocation</option>
                <option value="packing">Packing Service</option>
                <option value="furniture-collection">Furniture Collection</option>
                <option value="waste">House / Waste Clearance</option>
              </Select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Van Size Needed *
              </label>
              <Select
                required
                value={vanSize}
                onChange={(e) => setVanSize(e.target.value)}
              >
                <option value="">Select van size…</option>
                <option value="medium-van">Medium Van (SWB)</option>
                <option value="lwb-van">Large Van (LWB)</option>
                <option value="luton-van">Luton Van (with Tail Lift)</option>
                <option value="multi-van">Multi-Van / Full Fleet</option>
                <option value="not-sure">Not Sure — Advise Me</option>
              </Select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Crew / Helpers Needed *
              </label>
              <Select
                value={helpers}
                onChange={(e) => setHelpers(e.target.value)}
              >
                <option value="driver-only">Driver Only (Customer loads)</option>
                <option value="driver-1-helper">Driver + 1 Mover</option>
                <option value="driver-2-helpers">Driver + 2 Movers</option>
                <option value="full-crew">Full Packing & Moving Crew</option>
              </Select>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                List Large Furniture / Appliances
              </label>
              <Input
                value={largeItems}
                onChange={(e) => setLargeItems(e.target.value)}
                placeholder="e.g. King bed, 3-seater sofa, double fridge, washing machine"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                Approx. Number of Boxes
              </label>
              <Input
                type="number"
                min={0}
                max={999}
                value={approxBoxes}
                onChange={(e) => setApproxBoxes(e.target.value)}
                placeholder="e.g. 25"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-6">
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={needsPacking}
                onChange={(e) => setNeedsPacking(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
              />
              <span>Add Packing Materials / Full Packing Service</span>
            </label>
            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={needsStorage}
                onChange={(e) => setNeedsStorage(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
              />
              <span>Add Short-Term or Long-Term Storage</span>
            </label>
          </div>

          <div className="mt-4">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
              Any Special Instructions?
            </label>
            <Textarea
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="Parking notes, narrow stairs, fragile antiques, dismantle requests, or preferred storage duration…"
            />
          </div>
        </section>

        {/* Live Indicative Ballpark Bar */}
        {ballpark && (
          <div className="rounded-xl border border-orange-200 bg-orange-50/80 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">
                Instant Ballpark Guide Range
              </p>
              <p className="text-sm text-slate-700">
                Based on your van, crew & access selections (exact fixed quote
                confirmed within 2 hours).
              </p>
            </div>
            <div className="font-heading text-2xl font-extrabold text-brand-purple shrink-0">
              {ballpark.summary}
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            {errorMsg}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
          <p className="text-xs text-slate-500">
            By submitting, you agree to our{" "}
            <Link href="/terms" className="underline hover:text-brand-purple">
              Terms & Conditions
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy-policy"
              className="underline hover:text-brand-purple"
            >
              Privacy Policy
            </Link>
            .
          </p>
          <Button
            type="submit"
            size="lg"
            disabled={submitting}
            className="w-full sm:w-auto min-w-[260px]"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Calculating & Saving…</span>
              </>
            ) : (
              <>
                <span>Request My Free Quote</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-2 text-xs text-slate-500 border-t border-slate-100">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-brand-orange" />
            Reply within 2 hours (7am–9pm)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-brand-orange" />
            Zero spam or obligation
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-brand-orange" />
            Goods in Transit insured
          </span>
        </div>
      </div>
    </form>
  );
}
