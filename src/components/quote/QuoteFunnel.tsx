"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  Home,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Phone,
  Plus,
  Route,
  ShieldCheck,
  Sparkles,
  Truck,
  Wand2,
  Wrench,
} from "lucide-react";
import { BRAND, getWhatsAppUrl } from "@/config/brand";
import {
  ACCESS_LEVEL_OPTIONS,
  DEPOSIT_RATE,
  DISTANCE_PRICING,
  EXTRAS_PRICING,
  LONG_CARRY_SURCHARGE_GBP,
  PROPERTY_OPTIONS,
  type AccessLevelId,
  type PropertySizeId,
} from "@/config/quotePricing";
import {
  calculateFunnelQuote,
  evaluateMoveDateMultiplier,
  formatGbp,
  isPickupInServiceArea,
  isValidUkPostcodeOrOutcode,
  normalizeUkPostcode,
} from "@/lib/quoteCalculator";
import { getAttribution } from "@/lib/attribution";
import { trackEvent } from "@/lib/tracking";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/FormControls";

export interface QuoteFunnelProps {
  defaultMoveType?: string;
  defaultVanSize?: string;
  compactHeader?: boolean;
}

const STEPS = [
  { num: 1, label: "Location" },
  { num: 2, label: "Property" },
  { num: 3, label: "Access" },
  { num: 4, label: "Extras" },
  { num: 5, label: "Move Date" },
  { num: 6, label: "Checkout" },
] as const;

function mapInitialProperty(typeParam: string | null): PropertySizeId | "" {
  if (!typeParam) return "";
  if (typeParam === "small") return "studio-1bed";
  if (typeParam === "home") return "2bed";
  if (typeParam === "office") return "commercial";
  return "";
}

export function QuoteFunnel({
  defaultMoveType = "",
  compactHeader = false,
}: QuoteFunnelProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const isTestModeAvailable =
    process.env.NEXT_PUBLIC_QUOTE_TEST_MODE === "true" ||
    searchParams.get("test") === "1";

  const [testMode, setTestMode] = useState(isTestModeAvailable);
  const [step, setStep] = useState<number>(1);
  const [inCircuitBreaker, setInCircuitBreaker] = useState(false);

  // Step 1: Location & Distance
  const [fromPostcode, setFromPostcode] = useState("");
  const [toPostcode, setToPostcode] = useState("");
  const [distanceInput, setDistanceInput] = useState<string>("");
  const [distanceLookupBusy, setDistanceLookupBusy] = useState(false);
  const [distanceLookupNote, setDistanceLookupNote] = useState("");
  const [outOfAreaBlocked, setOutOfAreaBlocked] = useState(false);

  // Step 2: Property Size
  const [propertySize, setPropertySize] = useState<PropertySizeId | "">(
    mapInitialProperty(defaultMoveType)
  );

  // Step 3: Access & Logistics
  const [pickupAccess, setPickupAccess] =
    useState<AccessLevelId>("ground-or-lift");
  const [pickupLongCarry, setPickupLongCarry] = useState(false);
  const [dropoffAccess, setDropoffAccess] =
    useState<AccessLevelId>("ground-or-lift");
  const [dropoffLongCarry, setDropoffLongCarry] = useState(false);

  // Step 4: Extras & Specialty Items
  const [fullPacking, setFullPacking] = useState(defaultMoveType === "packing");
  const [dismantleCount, setDismantleCount] = useState(0);
  const [hasSpecialtyItems, setHasSpecialtyItems] = useState(false);

  // Step 5: Preferred Move Date
  const [moveDate, setMoveDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("Morning (8am – 12pm)");
  const [todayIso, setTodayIso] = useState("");

  // Step 6 / Circuit Breaker Contact & Addresses
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [fromAddress, setFromAddress] = useState("");
  const [toAddress, setToAddress] = useState("");
  const [customNotes, setCustomNotes] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [stepError, setStepError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setTodayIso(new Date().toISOString().split("T")[0] || "");
  }, []);

  useEffect(() => {
    const paramType = searchParams.get("type");
    if (paramType) {
      const mapped = mapInitialProperty(paramType);
      if (mapped) setPropertySize(mapped);
      if (paramType === "packing") setFullPacking(true);
    }
    if (searchParams.get("test") === "1") {
      setTestMode(true);
    }
  }, [searchParams]);

  function fillSampleData() {
    const target = new Date();
    target.setUTCDate(target.getUTCDate() + 10);
    while (target.getUTCDay() !== 5) {
      target.setUTCDate(target.getUTCDate() + 1);
    }
    const sampleDate = target.toISOString().split("T")[0] || "2026-12-18";

    setFromAddress("12 High Road, Leytonstone");
    setFromPostcode("E11 1AA");
    setToAddress("4 Whitehall, Westminster");
    setToPostcode("SW1A 1AA");
    setDistanceInput("11");
    setDistanceLookupNote("Sample UK driving distance: 11 miles");
    setOutOfAreaBlocked(false);

    setPropertySize("2bed");
    setPickupAccess("stairs-1-2");
    setPickupLongCarry(true);
    setDropoffAccess("ground-or-lift");
    setDropoffLongCarry(false);
    setFullPacking(false);
    setDismantleCount(1);
    setHasSpecialtyItems(false);
    setMoveDate(sampleDate);
    setPreferredTime("Morning (8am – 12pm)");

    setFullName("Alex Tester");
    setEmail("alex@example.co.uk");
    setPhone("07700 900555");
    setTermsAccepted(true);
    setStepError("");
  }

  const distanceMiles = useMemo(() => {
    const n = Number(distanceInput);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }, [distanceInput]);

  const hasValidDistance =
    distanceInput.trim() !== "" &&
    Number.isFinite(Number(distanceInput)) &&
    Number(distanceInput) >= 0;

  const calculation = useMemo(() => {
    const effectiveProperty: PropertySizeId =
      propertySize || "studio-1bed";
    return calculateFunnelQuote({
      fromPostcode,
      toPostcode,
      distanceMiles,
      propertySize: effectiveProperty,
      pickupAccess,
      pickupLongCarry,
      dropoffAccess,
      dropoffLongCarry,
      fullPacking,
      dismantleCount,
      hasSpecialtyItems,
      moveDate,
    });
  }, [
    fromPostcode,
    toPostcode,
    distanceMiles,
    propertySize,
    pickupAccess,
    pickupLongCarry,
    dropoffAccess,
    dropoffLongCarry,
    fullPacking,
    dismantleCount,
    hasSpecialtyItems,
    moveDate,
  ]);

  const dateEval = useMemo(
    () => evaluateMoveDateMultiplier(moveDate),
    [moveDate]
  );

  async function handleLookupDistance(): Promise<number | null> {
    setStepError("");
    setDistanceLookupNote("");

    if (!isValidUkPostcodeOrOutcode(fromPostcode) || !isValidUkPostcodeOrOutcode(toPostcode)) {
      setStepError(
        "Enter valid UK postcodes (e.g. E11 1AA or E11 and SW1A 1AA) to calculate distance."
      );
      return null;
    }

    if (!isPickupInServiceArea(fromPostcode)) {
      setOutOfAreaBlocked(true);
      return null;
    }
    setOutOfAreaBlocked(false);

    setDistanceLookupBusy(true);
    try {
      const qs = new URLSearchParams({
        from: normalizeUkPostcode(fromPostcode),
        to: normalizeUkPostcode(toPostcode),
      });
      const res = await fetch(`/api/distance?${qs.toString()}`);
      const data = (await res.json()) as {
        ok: boolean;
        distanceMiles?: number;
        fromPostcode?: string;
        toPostcode?: string;
        precision?: "exact" | "outcode";
        error?: string;
      };

      if (res.ok && data.ok && typeof data.distanceMiles === "number") {
        setDistanceInput(String(data.distanceMiles));
        if (data.fromPostcode) setFromPostcode(data.fromPostcode);
        if (data.toPostcode) setToPostcode(data.toPostcode);
        setDistanceLookupNote(
          data.precision === "outcode"
            ? `Calculated UK driving distance: ${data.distanceMiles} miles (estimated via postcode district)`
            : `Calculated UK driving distance: ${data.distanceMiles} miles`
        );
        return data.distanceMiles;
      }

      setDistanceLookupNote(
        data.error ||
          "Could not calculate automatically — please enter estimated miles below."
      );
      return null;
    } catch {
      setDistanceLookupNote(
        "Distance lookup unavailable — please enter estimated miles below."
      );
      return null;
    } finally {
      setDistanceLookupBusy(false);
    }
  }

  async function handleNextStep() {
    setStepError("");

    if (testMode) {
      setOutOfAreaBlocked(false);
      setStep((prev) => Math.min(6, prev + 1));
      return;
    }

    if (step === 1) {
      if (fromAddress.trim().length < 3) {
        setStepError("Please enter your full pickup street address.");
        return;
      }
      if (!isValidUkPostcodeOrOutcode(fromPostcode)) {
        setStepError("Please enter a valid UK pickup postcode (e.g. E11 1AA or E11).");
        return;
      }
      if (!isPickupInServiceArea(fromPostcode)) {
        setOutOfAreaBlocked(true);
        return;
      }
      setOutOfAreaBlocked(false);

      if (toAddress.trim().length < 3) {
        setStepError("Please enter your full drop-off street address.");
        return;
      }
      if (!isValidUkPostcodeOrOutcode(toPostcode)) {
        setStepError("Please enter a valid UK drop-off postcode (e.g. SW1A 1AA or SW1A).");
        return;
      }

      let milesToCheck = distanceMiles;
      if (!hasValidDistance) {
        const lookedUp = await handleLookupDistance();
        if (lookedUp === null) {
          setStepError(
            "Click 'Calculate Distance' or enter the approximate road miles to continue."
          );
          return;
        }
        milesToCheck = lookedUp;
      }

      if (milesToCheck > DISTANCE_PRICING.circuitBreakerOverMiles) {
        setInCircuitBreaker(true);
        return;
      }

      setStep(2);
      return;
    }

    if (step === 2) {
      if (!propertySize) {
        setStepError("Please choose your property size to continue.");
        return;
      }
      const chosen = PROPERTY_OPTIONS.find((p) => p.id === propertySize);
      if (chosen?.circuitBreaker) {
        setInCircuitBreaker(true);
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      setStep(4);
      return;
    }

    if (step === 4) {
      if (hasSpecialtyItems) {
        setInCircuitBreaker(true);
        return;
      }
      setStep(5);
      return;
    }

    if (step === 5) {
      if (!moveDate) {
        setStepError("Please select your preferred moving date.");
        return;
      }
      if (todayIso && moveDate < todayIso) {
        setStepError("Please choose today or a future moving date.");
        return;
      }
      setStep(6);
    }
  }

  function handleBack() {
    setStepError("");
    if (inCircuitBreaker) {
      setInCircuitBreaker(false);
      return;
    }
    setStep((prev) => Math.max(1, prev - 1));
  }

  async function handleCustomQuoteSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStepError("");
    setSubmitting(true);

    try {
      const propLabel =
        PROPERTY_OPTIONS.find((p) => p.id === propertySize)?.label ||
        "Not selected yet";
      const accessSummary = [
        `Property: ${propLabel}`,
        hasValidDistance ? `Distance: ${distanceMiles} miles` : null,
        `Pickup access: ${pickupAccess}${pickupLongCarry ? " + Long carry (>30m)" : ""}`,
        `Drop-off access: ${dropoffAccess}${dropoffLongCarry ? " + Long carry (>30m)" : ""}`,
        fullPacking ? "Full Packing Service requested" : null,
        dismantleCount > 0 ? `Dismantling items: ${dismantleCount}` : null,
        hasSpecialtyItems ? "Specialty/heavy item (>100kg, piano, or safe)" : null,
      ]
        .filter(Boolean)
        .join(" | ");

      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isCustomQuote: true,
          fullName,
          email,
          phone,
          fromAddress: fromAddress || "To be confirmed",
          toAddress: toAddress || "To be confirmed",
          fromPostcode: normalizeUkPostcode(fromPostcode),
          toPostcode: normalizeUkPostcode(toPostcode),
          fromFloor: pickupAccess,
          fromLift: pickupLongCarry ? "long-carry" : "standard",
          toFloor: dropoffAccess,
          toLift: dropoffLongCarry ? "long-carry" : "standard",
          moveDate: moveDate || "To be confirmed",
          preferredTime,
          moveType: propertySize || "custom",
          vanSize: "not-sure",
          helpers: "driver-2-helpers",
          needsPacking: fullPacking,
          needsStorage: false,
          pickupLongCarry,
          dropoffLongCarry,
          dismantleCount,
          hasSpecialtyItems,
          distanceMiles: hasValidDistance ? distanceMiles : undefined,
          circuitBreakerReasons: calculation.circuitBreakerReasons,
          largeItems: hasSpecialtyItems
            ? "Piano / Safe / >100kg specialist item"
            : dismantleCount > 0
            ? `${dismantleCount} furniture item(s) for dismantling`
            : undefined,
          specialInstructions: [accessSummary, customNotes]
            .filter(Boolean)
            .join("\n"),
          attribution: getAttribution(),
        }),
      });

      const result = (await response.json()) as {
        ok: boolean;
        referenceCode?: string;
        error?: string;
      };

      if (!response.ok || !result.ok || !result.referenceCode) {
        setStepError(
          result.error || "Unable to submit your request. Please check your details."
        );
        setSubmitting(false);
        return;
      }

      trackEvent("quote_submit", {
        referenceCode: result.referenceCode,
        moveType: "custom_circuit_breaker",
      });

      router.push(
        `/thank-you?ref=${encodeURIComponent(result.referenceCode)}&custom=1`
      );
    } catch {
      setStepError("Network error submitting your request. Please call or WhatsApp us.");
      setSubmitting(false);
    }
  }

  async function handleDepositCheckout(e: React.FormEvent) {
    e.preventDefault();
    setStepError("");

    if (
      !fromAddress.trim() ||
      !toAddress.trim() ||
      !fromPostcode.trim() ||
      !toPostcode.trim() ||
      !propertySize ||
      !moveDate
    ) {
      setStepError(
        testMode
          ? "Test Mode: Click 'Fill Sample Data' in the top bar (or complete Steps 1, 2 & 5) before testing deposit checkout."
          : "Please complete your addresses, property size, and moving date before checkout."
      );
      return;
    }

    if (calculation.isCircuitBreaker) {
      setInCircuitBreaker(true);
      return;
    }

    if (!termsAccepted) {
      setStepError(
        "Please tick the confirmation box verifying your property size and access details are accurate."
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          fromAddress,
          toAddress,
          fromPostcode: normalizeUkPostcode(fromPostcode),
          toPostcode: normalizeUkPostcode(toPostcode),
          distanceMiles,
          propertySize,
          pickupAccess,
          pickupLongCarry,
          dropoffAccess,
          dropoffLongCarry,
          fullPacking,
          dismantleCount,
          hasSpecialtyItems,
          moveDate,
          preferredTime,
          termsAccepted: true,
          attribution: getAttribution(),
        }),
      });

      const result = (await response.json()) as {
        ok: boolean;
        referenceCode?: string;
        checkoutUrl?: string | null;
        redirectUrl?: string;
        totalQuote?: number;
        error?: string;
      };

      if (!response.ok || !result.ok) {
        setStepError(
          result.error || "Unable to start deposit checkout. Please verify your details."
        );
        setSubmitting(false);
        return;
      }

      trackEvent("quote_submit", {
        referenceCode: result.referenceCode,
        moveType: propertySize,
        estimatedMinGbp: result.totalQuote,
      });

      if (result.checkoutUrl) {
        window.location.href = result.checkoutUrl;
        return;
      }

      if (result.redirectUrl) {
        router.push(result.redirectUrl);
        return;
      }

      setStepError("Checkout could not be initialized. Please try again.");
      setSubmitting(false);
    } catch {
      setStepError("Network error starting checkout. Please call or WhatsApp us.");
      setSubmitting(false);
    }
  }

  const showLiveEstimatePill =
    !inCircuitBreaker &&
    !outOfAreaBlocked &&
    Boolean(propertySize) &&
    !calculation.isCircuitBreaker;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-elevated">
      {/* Developer Form Test Mode Bar */}
      {isTestModeAvailable && (
        <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50/90 p-3 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-amber-950">
            <Wrench className="h-4 w-4 text-amber-700 shrink-0" />
            <span>
              <strong>Form Test Mode:</strong>{" "}
              {testMode
                ? "Free-roam ON — click any step number or Continue freely."
                : "Strict customer validation ON."}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTestMode((v) => !v);
                setStepError("");
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                testMode
                  ? "bg-amber-700 text-white hover:bg-amber-800"
                  : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50"
              }`}
            >
              Test Mode: {testMode ? "ON" : "OFF"}
            </button>
            {testMode && (
              <>
                <button
                  type="button"
                  onClick={fillSampleData}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-purple px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-purple-light"
                >
                  <Wand2 className="h-3.5 w-3.5 text-brand-orange" />
                  <span>Fill Sample Data</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInCircuitBreaker((v) => !v);
                    setStepError("");
                  }}
                  className="rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
                >
                  {inCircuitBreaker ? "Back to Steps" : "Preview Custom Quote"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Header & Live Price Indicator */}
      {!compactHeader && (
        <div className="mb-6 border-b border-slate-100 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-brand-purple">
              {inCircuitBreaker
                ? "Request Custom Quote"
                : "Instant UK Move Quote & Booking"}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {inCircuitBreaker
                ? "Your move needs a quick specialist review — no need to re-type your details."
                : "6 quick steps to calculate your fixed price and lock in your date with a 25% deposit."}
            </p>
          </div>

          {showLiveEstimatePill ? (
            <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-2.5 text-left sm:text-right shrink-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-brand-orange">
                Live Quote Estimate
              </p>
              <p className="font-heading text-xl font-extrabold text-brand-purple">
                {formatGbp(calculation.totalQuote)}
              </p>
              <p className="text-xs text-slate-600">
                25% Deposit: <strong>{formatGbp(calculation.depositDueNow)}</strong>
              </p>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-brand-orange border border-orange-200 shrink-0">
              <ShieldCheck className="h-4 w-4" />
              Fixed Pricing • Insured
            </span>
          )}
        </div>
      )}

      {/* 6-Step Progress Bar */}
      {!inCircuitBreaker && (
        <nav aria-label="Quote progress" className="mb-8">
          <ol className="grid grid-cols-6 gap-1.5 sm:gap-2">
            {STEPS.map((item) => {
              const isActive = step === item.num;
              const isCompleted = step > item.num;
              return (
                <li key={item.num} className="flex flex-col items-center">
                  <button
                    type="button"
                    disabled={!testMode}
                    onClick={() => {
                      if (!testMode) return;
                      setStepError("");
                      setOutOfAreaBlocked(false);
                      setStep(item.num);
                    }}
                    title={
                      testMode
                        ? `Jump to Step ${item.num}: ${item.label}`
                        : undefined
                    }
                    className={`flex flex-col items-center group ${
                      testMode ? "cursor-pointer" : "cursor-default"
                    }`}
                  >
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                        isCompleted
                          ? "bg-brand-orange text-white"
                          : isActive
                          ? "bg-brand-purple text-white ring-4 ring-brand-purple/15"
                          : testMode
                          ? "bg-slate-200 text-slate-700 group-hover:bg-brand-purple/20"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : item.num}
                    </div>
                    <span
                      className={`mt-1.5 text-[10px] sm:text-xs font-semibold text-center leading-tight ${
                        isActive
                          ? "text-brand-purple"
                          : isCompleted
                          ? "text-brand-orange"
                          : testMode
                          ? "text-slate-600 group-hover:text-brand-purple"
                          : "text-slate-400"
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      {/* CIRCUIT BREAKER SCREEN */}
      {inCircuitBreaker ? (
        <form onSubmit={handleCustomQuoteSubmit} className="space-y-6">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <Badge variant="orange" className="mb-2">
                  Bespoke Assessment Required
                </Badge>
                <h3 className="font-heading text-lg font-bold text-slate-900">
                  Let Our Senior Coordinator Tailor This Quote
                </h3>
                <ul className="mt-2 space-y-1 text-sm text-slate-700">
                  {calculation.circuitBreakerReasons.map((reason) => (
                    <li key={reason} className="flex items-start gap-2">
                      <span className="text-brand-orange font-bold">•</span>
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Pre-filled summary */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:text-sm text-slate-700 space-y-1.5">
            <p className="font-heading font-bold text-brand-purple uppercase tracking-wider text-xs">
              Details Already Captured
            </p>
            <p>
              <strong>From:</strong>{" "}
              {[fromAddress, normalizeUkPostcode(fromPostcode)]
                .filter(Boolean)
                .join(", ") || "Not entered"}
            </p>
            <p>
              <strong>To:</strong>{" "}
              {[toAddress, normalizeUkPostcode(toPostcode)]
                .filter(Boolean)
                .join(", ") || "Not entered"}
              {hasValidDistance ? ` (${distanceMiles} miles)` : ""}
            </p>
            {propertySize && (
              <p>
                <strong>Property:</strong>{" "}
                {PROPERTY_OPTIONS.find((p) => p.id === propertySize)?.label}
              </p>
            )}
            <p>
              <strong>Access:</strong> Pickup ({pickupAccess}
              {pickupLongCarry ? ", Long Carry" : ""}) • Drop-off ({dropoffAccess}
              {dropoffLongCarry ? ", Long Carry" : ""})
            </p>
            {(fullPacking || dismantleCount > 0 || hasSpecialtyItems) && (
              <p>
                <strong>Extras:</strong>{" "}
                {[
                  fullPacking ? "Full Packing" : null,
                  dismantleCount > 0 ? `${dismantleCount} Dismantle item(s)` : null,
                  hasSpecialtyItems ? "Piano / Safe / >100kg" : null,
                ]
                  .filter(Boolean)
                  .join(" • ")}
              </p>
            )}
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
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
              Notes (Preferred Dates, Heavy Items, Floor/Parking Details)
            </label>
            <Textarea
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="Tell us about your preferred moving date, upright/grand piano, safe weight, or inventory…"
            />
          </div>

          {stepError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {stepError}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-2">
            <Button type="button" variant="outline" onClick={handleBack}>
              <ArrowLeft className="h-4 w-4" />
              <span>Back &amp; Edit Answers</span>
            </Button>
            <Button
              type="submit"
              size="lg"
              disabled={submitting}
              className="w-full sm:w-auto"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sending Request…</span>
                </>
              ) : (
                <>
                  <span>Submit Custom Quote Request</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </form>
      ) : (
        <>
          {/* STEP 1: LOCATION & DISTANCE */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h3 className="font-heading text-lg font-bold text-slate-900 flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-brand-orange" />
                  Step 1: Property Addresses &amp; Mileage
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Enter both full UK addresses and postcodes. First 15 miles are
                  included free; moves over 150 miles receive a bespoke quote.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Moving From */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-purple text-xs font-bold text-white">
                      A
                    </span>
                    <span className="font-heading text-sm font-bold text-slate-900">
                      Moving From (Pickup Property)
                    </span>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Full Pickup Street Address *
                    </label>
                    <Input
                      value={fromAddress}
                      onChange={(e) => setFromAddress(e.target.value)}
                      placeholder="e.g. Flat 2, 12 High Road, Leytonstone"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Pickup Postcode *
                    </label>
                    <Input
                      value={fromPostcode}
                      onChange={(e) => {
                        setFromPostcode(e.target.value);
                        setOutOfAreaBlocked(false);
                        setDistanceInput("");
                        setDistanceLookupNote("");
                      }}
                      placeholder="e.g. E11 1AA"
                      className="uppercase placeholder:normal-case"
                    />
                  </div>
                </div>

                {/* Moving To */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-orange text-xs font-bold text-white">
                      B
                    </span>
                    <span className="font-heading text-sm font-bold text-slate-900">
                      Moving To (Drop-Off Property)
                    </span>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Full Drop-Off Street Address *
                    </label>
                    <Input
                      value={toAddress}
                      onChange={(e) => setToAddress(e.target.value)}
                      placeholder="e.g. 4 Whitehall, Westminster"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                      Drop-Off Postcode *
                    </label>
                    <Input
                      value={toPostcode}
                      onChange={(e) => {
                        setToPostcode(e.target.value);
                        setDistanceInput("");
                        setDistanceLookupNote("");
                      }}
                      placeholder="e.g. SW1A 1AA"
                      className="uppercase placeholder:normal-case"
                    />
                  </div>
                </div>
              </div>

              {/* Out of Area Gate */}
              {outOfAreaBlocked && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-5 space-y-3">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-heading text-base font-bold text-red-900">
                        Out of Automated Service Area
                      </h4>
                      <p className="mt-1 text-sm text-red-800">
                        Our instant online booking covers UK mainland pickups
                        (England, Wales &amp; Scotland). For offshore or island
                        moves from{" "}
                        <strong>{normalizeUkPostcode(fromPostcode)}</strong>,
                        please call or WhatsApp us for ferry &amp; route pricing.
                      </p>
                      <div className="mt-4 flex flex-wrap gap-3">
                        <a
                          href={BRAND.phoneHref}
                          className="inline-flex items-center gap-2 rounded-lg bg-brand-purple px-4 py-2 text-xs font-semibold text-white"
                        >
                          <Phone className="h-3.5 w-3.5 text-brand-orange" />
                          <span>Call {BRAND.phoneDisplay}</span>
                        </a>
                        <a
                          href={getWhatsAppUrl(
                            `Hi Vectoremovals, can you cover a pickup from ${normalizeUkPostcode(fromPostcode)} to ${normalizeUkPostcode(toPostcode)}?`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-lg bg-whatsapp px-4 py-2 text-xs font-semibold text-white"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>WhatsApp Check</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Distance Calculation */}
              {!outOfAreaBlocked && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                    <div className="flex-1">
                      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                        Estimated Road Distance (Miles) *
                      </label>
                      <Input
                        type="number"
                        min={0}
                        max={1000}
                        value={distanceInput}
                        onChange={(e) => setDistanceInput(e.target.value)}
                        placeholder="Click Calculate or enter miles"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={distanceLookupBusy}
                      onClick={() => void handleLookupDistance()}
                    >
                      {distanceLookupBusy ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Checking…</span>
                        </>
                      ) : (
                        <>
                          <Route className="h-4 w-4 text-brand-orange" />
                          <span>Calculate Distance</span>
                        </>
                      )}
                    </Button>
                  </div>
                  {distanceLookupNote && (
                    <p className="text-xs font-medium text-brand-purple">
                      {distanceLookupNote}
                    </p>
                  )}
                  <p className="text-xs text-slate-500">
                    0–15 miles: Free • 16–50 miles: £1.80/mi over 15 • 51–150
                    miles: £2.20/mi over 15 • Over 150 miles: Custom Quote.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: PROPERTY SIZE */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h3 className="font-heading text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Home className="h-5 w-5 text-brand-orange" />
                  Step 2: Select Property Size
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Standard fixed packages include a Luton van and 2 uniformed
                  removal specialists.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {PROPERTY_OPTIONS.map((opt) => {
                  const selected = propertySize === opt.id;
                  const Icon = opt.id === "commercial" ? Building2 : Truck;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setPropertySize(opt.id);
                        setStepError("");
                      }}
                      className={`flex flex-col justify-between rounded-xl border-2 p-4 text-left transition ${
                        selected
                          ? "border-brand-orange bg-orange-50/70 shadow-sm"
                          : "border-slate-200 bg-white hover:border-brand-purple/40"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <Icon
                            className={`h-5 w-5 ${
                              selected ? "text-brand-orange" : "text-brand-purple"
                            }`}
                          />
                          {opt.circuitBreaker ? (
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                              Custom Quote
                            </span>
                          ) : (
                            <span className="font-heading text-lg font-extrabold text-brand-purple">
                              £{opt.baseRate}
                            </span>
                          )}
                        </div>
                        <p className="mt-3 font-heading text-base font-bold text-slate-900">
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {opt.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: ACCESS & LOGISTICS */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h3 className="font-heading text-lg font-bold text-slate-900">
                  Step 3: Access &amp; Parking Logistics
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Declare stairs and long carries upfront for both addresses so
                  your quote stays 100% fixed on moving day.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Pickup Access */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-purple text-xs font-bold text-white">
                      A
                    </span>
                    <span className="font-heading text-sm font-bold text-slate-900">
                      Pickup ({normalizeUkPostcode(fromPostcode)})
                    </span>
                  </div>

                  <div className="space-y-2">
                    {ACCESS_LEVEL_OPTIONS.map((opt) => (
                      <label
                        key={`pickup-${opt.id}`}
                        className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm cursor-pointer transition ${
                          pickupAccess === opt.id
                            ? "border-brand-orange bg-white font-semibold text-slate-900"
                            : "border-slate-200 bg-white/70 text-slate-700"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <input
                            type="radio"
                            name="pickupAccess"
                            checked={pickupAccess === opt.id}
                            onChange={() => setPickupAccess(opt.id)}
                            className="text-brand-orange focus:ring-brand-orange"
                          />
                          <span>{opt.label}</span>
                        </span>
                        <span className="text-xs font-bold text-brand-purple">
                          {opt.surcharge === 0 ? "£0" : `+£${opt.surcharge}`}
                        </span>
                      </label>
                    ))}
                  </div>

                  <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm cursor-pointer">
                    <span className="flex items-center gap-2.5 text-slate-800">
                      <input
                        type="checkbox"
                        checked={pickupLongCarry}
                        onChange={(e) => setPickupLongCarry(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                      />
                      <span>Long carry (parking &gt; 30m from door)</span>
                    </span>
                    <span className="text-xs font-bold text-brand-purple">
                      +£{LONG_CARRY_SURCHARGE_GBP}
                    </span>
                  </label>
                </div>

                {/* Drop-off Access */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-orange text-xs font-bold text-white">
                      B
                    </span>
                    <span className="font-heading text-sm font-bold text-slate-900">
                      Drop-Off ({normalizeUkPostcode(toPostcode)})
                    </span>
                  </div>

                  <div className="space-y-2">
                    {ACCESS_LEVEL_OPTIONS.map((opt) => (
                      <label
                        key={`dropoff-${opt.id}`}
                        className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm cursor-pointer transition ${
                          dropoffAccess === opt.id
                            ? "border-brand-orange bg-white font-semibold text-slate-900"
                            : "border-slate-200 bg-white/70 text-slate-700"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <input
                            type="radio"
                            name="dropoffAccess"
                            checked={dropoffAccess === opt.id}
                            onChange={() => setDropoffAccess(opt.id)}
                            className="text-brand-orange focus:ring-brand-orange"
                          />
                          <span>{opt.label}</span>
                        </span>
                        <span className="text-xs font-bold text-brand-purple">
                          {opt.surcharge === 0 ? "£0" : `+£${opt.surcharge}`}
                        </span>
                      </label>
                    ))}
                  </div>

                  <label className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm cursor-pointer">
                    <span className="flex items-center gap-2.5 text-slate-800">
                      <input
                        type="checkbox"
                        checked={dropoffLongCarry}
                        onChange={(e) => setDropoffLongCarry(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                      />
                      <span>Long carry (parking &gt; 30m from door)</span>
                    </span>
                    <span className="text-xs font-bold text-brand-purple">
                      +£{LONG_CARRY_SURCHARGE_GBP}
                    </span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: EXTRAS & SPECIALTY ITEMS */}
          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h3 className="font-heading text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Package className="h-5 w-5 text-brand-orange" />
                  Step 4: Packing, Dismantling &amp; Specialty Items
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Add packing or furniture assembly, and let us know if you have
                  any heavy specialist items.
                </p>
              </div>

              <label
                className={`flex items-center justify-between gap-4 rounded-xl border-2 p-4 cursor-pointer transition ${
                  fullPacking
                    ? "border-brand-orange bg-orange-50/70"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={fullPacking}
                    onChange={(e) => setFullPacking(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                  />
                  <div>
                    <p className="font-heading text-base font-bold text-slate-900">
                      Full Packing Service + Materials
                    </p>
                    <p className="text-xs sm:text-sm text-slate-600">
                      Double-walled boxes, bubble wrap, kraft paper, and crew
                      packing for fragile &amp; household items.
                    </p>
                  </div>
                </div>
                <span className="font-heading text-lg font-extrabold text-brand-purple shrink-0">
                  +£{EXTRAS_PRICING.fullPackingGbp}
                </span>
              </label>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
                <div>
                  <p className="font-heading text-base font-bold text-slate-900">
                    Furniture Dismantling &amp; Reassembly
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Beds, wardrobes, and dining tables (+£
                    {EXTRAS_PRICING.dismantlePerItemGbp} per item, 0–10).
                  </p>
                </div>
                <div className="flex items-center gap-3 self-start sm:self-center">
                  <button
                    type="button"
                    aria-label="Decrease dismantle count"
                    onClick={() =>
                      setDismantleCount((c) => Math.max(0, c - 1))
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 hover:bg-slate-50"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center font-heading text-lg font-bold text-brand-purple">
                    {dismantleCount}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase dismantle count"
                    onClick={() =>
                      setDismantleCount((c) =>
                        Math.min(EXTRAS_PRICING.dismantleMaxItems, c + 1)
                      )
                    }
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 hover:bg-slate-50"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <label
                className={`flex items-start gap-3 rounded-xl border-2 p-4 cursor-pointer transition ${
                  hasSpecialtyItems
                    ? "border-amber-400 bg-amber-50"
                    : "border-slate-200 bg-slate-50/60"
                }`}
              >
                <input
                  type="checkbox"
                  checked={hasSpecialtyItems}
                  onChange={(e) => setHasSpecialtyItems(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                />
                <div>
                  <p className="font-heading text-base font-bold text-slate-900">
                    Piano, safe, or items over 100kg
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Tick if your move includes heavy specialist items requiring
                    tailored equipment and crew assessment.
                  </p>
                </div>
              </label>
            </div>
          )}

          {/* STEP 5: PREFERRED MOVE DATE */}
          {step === 5 && (
            <div className="space-y-5">
              <div>
                <h3 className="font-heading text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-brand-orange" />
                  Step 5: Preferred Moving Date
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Standard Mon–Thu moves stay at 1.00× base pricing. Peak days
                  (Fri, Sat, or last day of month) are 1.15× and short-notice
                  moves (&lt; 7 days) are 1.20×.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Preferred Moving Date *
                  </label>
                  <Input
                    type="date"
                    min={todayIso || undefined}
                    value={moveDate}
                    onChange={(e) => setMoveDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Preferred Arrival Window
                  </label>
                  <Select
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                  >
                    <option value="Morning (8am – 12pm)">
                      Morning (8am – 12pm)
                    </option>
                    <option value="Afternoon (12pm – 4pm)">
                      Afternoon (12pm – 4pm)
                    </option>
                    <option value="Evening (4pm onwards)">
                      Evening (4pm onwards)
                    </option>
                    <option value="Flexible">Flexible / Any Time</option>
                  </Select>
                </div>
              </div>

              {moveDate && (
                <div
                  className={`rounded-xl border p-4 flex items-center justify-between gap-3 ${
                    dateEval.multiplier > 1
                      ? "border-orange-200 bg-orange-50"
                      : "border-emerald-200 bg-emerald-50"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Sparkles
                      className={`h-5 w-5 shrink-0 ${
                        dateEval.multiplier > 1
                          ? "text-brand-orange"
                          : "text-emerald-600"
                      }`}
                    />
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {dateEval.reason}
                      </p>
                      <p className="text-xs text-slate-600">
                        Updated Total:{" "}
                        <strong>{formatGbp(calculation.totalQuote)}</strong>
                      </p>
                    </div>
                  </div>
                  <span className="font-heading text-lg font-extrabold text-brand-purple">
                    ×{dateEval.multiplier.toFixed(2)}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* STEP 6: REVIEW, TERMS & 25% DEPOSIT CHECKOUT */}
          {step === 6 && (
            <form onSubmit={handleDepositCheckout} className="space-y-6">
              <div>
                <h3 className="font-heading text-lg font-bold text-slate-900 flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-brand-orange" />
                  Step 6: Review Price Breakdown &amp; Pay 25% Deposit
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Lock in your moving crew today with a{" "}
                  {Math.round(DEPOSIT_RATE * 100)}% deposit. Remaining balance is
                  payable on completion.
                </p>
              </div>

              {/* Itemized Breakdown */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    Base Rate (
                    {PROPERTY_OPTIONS.find((p) => p.id === propertySize)?.label}
                    )
                  </span>
                  <span className="font-semibold text-slate-900">
                    {formatGbp(calculation.baseRate)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    Distance Fee ({distanceMiles} miles)
                  </span>
                  <span className="font-semibold text-slate-900">
                    {formatGbp(calculation.distanceFee)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    Pickup Access ({normalizeUkPostcode(fromPostcode)})
                  </span>
                  <span className="font-semibold text-slate-900">
                    {formatGbp(calculation.pickupAccessFee)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    Drop-Off Access ({normalizeUkPostcode(toPostcode)})
                  </span>
                  <span className="font-semibold text-slate-900">
                    {formatGbp(calculation.dropoffAccessFee)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    Extras (Packing {fullPacking ? "Yes" : "No"}, Dismantling:{" "}
                    {dismantleCount})
                  </span>
                  <span className="font-semibold text-slate-900">
                    {formatGbp(calculation.extrasTotal)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2.5">
                  <span className="text-slate-600">{calculation.peakReason}</span>
                  <span className="font-semibold text-slate-900">
                    {calculation.peakAdjustment > 0
                      ? `+${formatGbp(calculation.peakAdjustment)}`
                      : "£0"}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-300 pt-3 text-base font-bold text-brand-purple">
                  <span>Total Fixed Quote</span>
                  <span>{formatGbp(calculation.totalQuote)}</span>
                </div>
                <div className="flex justify-between rounded-xl bg-brand-purple px-4 py-3 text-white font-bold">
                  <span>25% Deposit Due Now</span>
                  <span className="text-brand-orange text-lg">
                    {formatGbp(calculation.depositDueNow)}
                  </span>
                </div>
                <p className="text-xs text-slate-500 text-right">
                  Remaining balance due on moving day:{" "}
                  {formatGbp(calculation.balanceDue)}
                </p>
              </div>

              {/* Captured Addresses Summary */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div>
                  <p className="font-bold uppercase tracking-wider text-slate-400 text-[11px]">
                    Moving From
                  </p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {fromAddress || "Address not entered"}
                    {fromPostcode ? `, ${normalizeUkPostcode(fromPostcode)}` : ""}
                  </p>
                </div>
                <div>
                  <p className="font-bold uppercase tracking-wider text-slate-400 text-[11px]">
                    Moving To
                  </p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {toAddress || "Address not entered"}
                    {toPostcode ? `, ${normalizeUkPostcode(toPostcode)}` : ""}
                  </p>
                </div>
              </div>

              {/* Contact Details */}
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
              </div>

              {/* Mandatory Accuracy Checkbox */}
              <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-orange-50/40 p-4 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                />
                <span className="text-xs sm:text-sm leading-relaxed text-slate-700">
                  I confirm that the property size, floor/lift access, parking
                  distance, and items declared above are accurate, and I accept
                  the{" "}
                  <Link
                    href="/terms"
                    className="font-semibold text-brand-purple underline"
                  >
                    Terms &amp; Conditions
                  </Link>{" "}
                  (undeclared stairs, long carries, or extra items may incur
                  additional charges on moving day).
                </span>
              </label>

              {stepError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                >
                  {stepError}
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-2">
                <Button type="button" variant="outline" onClick={handleBack}>
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back</span>
                </Button>
                <Button
                  type="submit"
                  size="lg"
                  disabled={submitting || !termsAccepted}
                  className="w-full sm:w-auto min-w-[280px]"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Preparing Secure Checkout…</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      <span>
                        Pay 25% Deposit ({formatGbp(calculation.depositDueNow)})
                      </span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}

          {/* Error & Footer Controls for Steps 1–5 */}
          {step < 6 && (
            <>
              {stepError && (
                <div
                  role="alert"
                  className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                >
                  {stepError}
                </div>
              )}

              <div className="mt-7 pt-5 border-t border-slate-100 flex items-center justify-between gap-3">
                {step > 1 ? (
                  <Button type="button" variant="outline" onClick={handleBack}>
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </Button>
                ) : (
                  <span className="text-xs text-slate-500">
                    Step {step} of {STEPS.length}
                  </span>
                )}

                {!outOfAreaBlocked && (
                  <Button
                    type="button"
                    size="lg"
                    disabled={distanceLookupBusy}
                    onClick={() => void handleNextStep()}
                  >
                    <span>
                      {step === 5 ? "Review & Checkout" : "Continue"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
