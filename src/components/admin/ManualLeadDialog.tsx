"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Calculator, Loader2, PhoneCall, Route, X } from "lucide-react";
import {
  ACCESS_LEVEL_OPTIONS,
  EXTRA_VAN_PRICING,
  PRICING_TIERS,
  type AccessLevelId,
  type PropertySizeId,
} from "@/config/quotePricing";
import {
  calculateFunnelQuote,
  formatGbp,
} from "@/lib/quoteCalculator";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import {
  DISPATCH_VAN_OPTIONS,
  deriveExtraVansFromDispatchOption,
  type DispatchVanOptionId,
} from "@/components/admin/types";

interface ManualLeadDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: (leadId: string) => Promise<void>;
}

export function ManualLeadDialog({
  open,
  onClose,
  onCreated,
}: ManualLeadDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [fromPostcode, setFromPostcode] = useState("");
  const [toPostcode, setToPostcode] = useState("");
  const [fromAddress, setFromAddress] = useState("");
  const [toAddress, setToAddress] = useState("");
  const [distanceInput, setDistanceInput] = useState("10");
  const [calcMilesBusy, setCalcMilesBusy] = useState(false);

  const [moveDate, setMoveDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("Morning (8am – 12pm)");
  const [moveType, setMoveType] = useState<PropertySizeId>("2bed");
  const [vanOption, setVanOption] = useState<DispatchVanOptionId>("auto");
  const [pickupAccess, setPickupAccess] = useState<AccessLevelId>("ground-or-lift");
  const [pickupLongCarry, setPickupLongCarry] = useState(false);
  const [dropoffAccess, setDropoffAccess] = useState<AccessLevelId>("ground-or-lift");
  const [dropoffLongCarry, setDropoffLongCarry] = useState(false);

  const [packageTier, setPackageTier] = useState<"standard" | "premium">("standard");
  const [dismantleCount, setDismantleCount] = useState(0);
  const [hasSpecialtyItems, setHasSpecialtyItems] = useState(false);
  const [hasOverloadSpaces, setHasOverloadSpaces] = useState(false);
  const [needsClearanceCrossSell, setNeedsClearanceCrossSell] = useState(false);

  const [priceMode, setPriceMode] = useState<"calculated" | "custom" | "none">("calculated");
  const [customPriceInput, setCustomPriceInput] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onCloseEvt = () => {
      dialog.returnValue = "";
      onClose();
    };
    dialog.addEventListener("close", onCloseEvt);

    if (!("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        );
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e) && dialog.open) {
          dialog.close();
        }
      };
      dialog.addEventListener("pointerdown", onDown);
      dialog.addEventListener("pointerup", onUp);
      return () => {
        dialog.removeEventListener("close", onCloseEvt);
        dialog.removeEventListener("pointerdown", onDown);
        dialog.removeEventListener("pointerup", onUp);
      };
    }

    return () => dialog.removeEventListener("close", onCloseEvt);
  }, [onClose]);

  const numericMiles = useMemo(() => {
    const n = Number(distanceInput);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }, [distanceInput]);

  const derivedExtraVans = useMemo(
    () => deriveExtraVansFromDispatchOption(vanOption, moveType),
    [vanOption, moveType]
  );

  const liveCalc = useMemo(
    () =>
      calculateFunnelQuote({
        fromPostcode: fromPostcode || "EH1 1AA",
        toPostcode: toPostcode || "EH1 1AA",
        distanceMiles: numericMiles,
        propertySize: moveType,
        extraVans: derivedExtraVans,
        pickupAccess,
        pickupLongCarry,
        dropoffAccess,
        dropoffLongCarry,
        fullPacking: packageTier === "premium",
        packageTier,
        dismantleCount,
        hasSpecialtyItems,
        hasOverloadSpaces,
        needsClearanceCrossSell,
        moveDate: moveDate || "",
      }),
    [
      fromPostcode,
      toPostcode,
      numericMiles,
      moveType,
      derivedExtraVans,
      pickupAccess,
      pickupLongCarry,
      dropoffAccess,
      dropoffLongCarry,
      packageTier,
      dismantleCount,
      hasSpecialtyItems,
      hasOverloadSpaces,
      needsClearanceCrossSell,
      moveDate,
    ]
  );

  async function handleCalculateMiles() {
    if (!fromPostcode.trim() || !toPostcode.trim()) {
      setError("Enter both Pickup and Delivery postcodes first to calculate miles.");
      return;
    }
    setError("");
    setCalcMilesBusy(true);
    try {
      const qs = new URLSearchParams({
        from: fromPostcode.trim(),
        to: toPostcode.trim(),
      });
      const res = await fetch(`/api/distance?${qs.toString()}`);
      const json = (await res.json()) as {
        ok: boolean;
        distanceMiles?: number;
        error?: string;
      };
      if (res.ok && json.ok && typeof json.distanceMiles === "number") {
        setDistanceInput(String(json.distanceMiles));
      } else {
        setError(json.error || "Could not look up miles automatically — you can type miles directly.");
      }
    } finally {
      setCalcMilesBusy(false);
    }
  }

  function resetForm() {
    setFullName("");
    setPhone("");
    setEmail("");
    setFromPostcode("");
    setToPostcode("");
    setFromAddress("");
    setToAddress("");
    setDistanceInput("10");
    setMoveDate("");
    setMoveType("2bed");
    setVanOption("auto");
    setPickupAccess("ground-or-lift");
    setPickupLongCarry(false);
    setDropoffAccess("ground-or-lift");
    setDropoffLongCarry(false);
    setPackageTier("standard");
    setDismantleCount(0);
    setHasSpecialtyItems(false);
    setHasOverloadSpaces(false);
    setNeedsClearanceCrossSell(false);
    setPriceMode("calculated");
    setCustomPriceInput("");
    setInternalNotes("");
    setError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const isBespokeSize = moveType === "4bed-plus" || moveType === "commercial";
      let totalQuoteGbp: number | null = null;
      if (priceMode === "calculated" && !isBespokeSize) {
        totalQuoteGbp = liveCalc.totalQuote;
      } else if (priceMode === "custom") {
        const parsed = Number(customPriceInput);
        if (!Number.isFinite(parsed) || parsed < 50) {
          setError("Enter a valid custom quote amount (at least £50), or choose Save Without Price Yet.");
          setSubmitting(false);
          return;
        }
        totalQuoteGbp = parsed;
      }

      const res = await fetch("/api/admin/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          email,
          fromAddress,
          fromPostcode,
          fromFloor: pickupAccess,
          pickupLongCarry,
          toAddress,
          toPostcode,
          toFloor: dropoffAccess,
          dropoffLongCarry,
          distanceMiles: numericMiles,
          moveDate: moveDate || "To be confirmed",
          preferredTime,
          moveType,
          extraVans: derivedExtraVans,
          ...(vanOption !== "auto"
            ? {
                vanSize: vanOption,
                vehicleLabel:
                  derivedExtraVans > 0 && !isBespokeSize
                    ? liveCalc.vehicleLabel
                    : DISPATCH_VAN_OPTIONS.find((o) => o.id === vanOption)
                        ?.vehicleLabel || undefined,
              }
            : {}),
          helpers: liveCalc.helpersSlug,
          packageTier,
          dismantleCount,
          hasSpecialtyItems,
          hasOverloadSpaces,
          regionalMultiplier: liveCalc.regionalMultiplier,
          peakMultiplier: liveCalc.peakMultiplier,
          peakReason: liveCalc.peakReason,
          isCustomQuote: liveCalc.isCircuitBreaker,
          circuitBreakerReasons: liveCalc.circuitBreakerReasons.length
            ? liveCalc.circuitBreakerReasons.join("; ")
            : null,
          totalQuoteGbp,
          needsClearanceCrossSell,
          internalNotes,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        lead?: { id: string };
      };
      if (!res.ok || !data.ok || !data.lead) {
        setError(data.error || "Could not create quote.");
      } else {
        const createdId = data.lead.id;
        resetForm();
        onClose();
        await onCreated(createdId);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, unknown>)}
      className="w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl text-slate-900"
    >
      <div className="bg-brand-purple text-white px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <PhoneCall className="h-5 w-5 text-brand-orange" />
          <div>
            <h1 id={titleId} className="font-heading text-lg font-bold">
              New Phone or WhatsApp Quote
            </h1>
            <p className="text-xs text-slate-300">
              Calculate a live price while talking to the customer — save now, edit anytime later
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 max-h-[82vh] overflow-y-auto space-y-4 text-xs">
        {/* 1. Customer Details */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="mb-1 block font-bold text-slate-700">Customer Name *</label>
            <Input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Sarah Jenkins"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Phone Number *</label>
            <Input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="07700 900123"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Email (if known)</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="sarah@example.co.uk"
            />
          </div>
        </div>

        {/* 2. Route, Miles & Schedule */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
            <div>
              <label className="mb-1 block font-bold text-slate-700">Pickup Postcode *</label>
              <Input
                required
                value={fromPostcode}
                onChange={(e) => setFromPostcode(e.target.value)}
                placeholder="E11 1AA"
                className="uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">Delivery Postcode *</label>
              <Input
                required
                value={toPostcode}
                onChange={(e) => setToPostcode(e.target.value)}
                placeholder="SW1A 1AA"
                className="uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block font-bold text-slate-700">Driving Miles</label>
              <Input
                type="number"
                min={0}
                value={distanceInput}
                onChange={(e) => setDistanceInput(e.target.value)}
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={calcMilesBusy}
              onClick={() => void handleCalculateMiles()}
            >
              {calcMilesBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Route className="h-3.5 w-3.5 text-brand-orange" />}
              <span>Calculate Miles</span>
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Input
              value={fromAddress}
              onChange={(e) => setFromAddress(e.target.value)}
              placeholder="Pickup street address (if known)"
            />
            <Input
              value={toAddress}
              onChange={(e) => setToAddress(e.target.value)}
              placeholder="Delivery street address (if known)"
            />
          </div>
        </div>

        {/* 3. Property, Stairs & Options */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="mb-1 block font-bold text-slate-700">House / Move Size</label>
            <Select
              value={moveType}
              onChange={(e) => setMoveType(e.target.value as PropertySizeId)}
            >
              <option value="studio-1bed">
                Studio / 1-Bed (£{PRICING_TIERS["studio-1bed"].baseRate} base •{" "}
                {PRICING_TIERS["studio-1bed"].includedBulkyItems} bulky)
              </option>
              <option value="2bed">
                2-Bed Flat/House (£{PRICING_TIERS["2bed"].baseRate} base •{" "}
                {PRICING_TIERS["2bed"].includedBulkyItems} bulky)
              </option>
              <option value="3bed">
                3-Bed House (£{PRICING_TIERS["3bed"].baseRate} base •{" "}
                {PRICING_TIERS["3bed"].includedBulkyItems} bulky)
              </option>
              <option value="4bed-plus">4+ Bed House (Manual Price)</option>
              <option value="commercial">Office / Commercial (Manual)</option>
            </Select>
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Packing Service</label>
            <Select
              value={packageTier}
              onChange={(e) => setPackageTier(e.target.value as "standard" | "premium")}
            >
              <option value="standard">Standard Moving Only</option>
              <option value="premium">Full Pack &amp; Move</option>
            </Select>
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Move Date</label>
            <Input type="date" value={moveDate} onChange={(e) => setMoveDate(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Arrival Window</label>
            <Select value={preferredTime} onChange={(e) => setPreferredTime(e.target.value)}>
              <option value="Morning (8am – 12pm)">Morning (8am – 12pm)</option>
              <option value="Afternoon (12pm – 4pm)">Afternoon (12pm – 4pm)</option>
              <option value="Evening (4pm onwards)">Evening (4pm onwards)</option>
              <option value="Flexible">Flexible</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="mb-1 block font-bold text-slate-700">Vans Going</label>
            <Select
              value={vanOption}
              onChange={(e) => setVanOption(e.target.value as DispatchVanOptionId)}
            >
              {DISPATCH_VAN_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Pickup Stairs / Lift</label>
            <Select
              value={pickupAccess}
              onChange={(e) => setPickupAccess(e.target.value as AccessLevelId)}
            >
              {ACCESS_LEVEL_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Delivery Stairs / Lift</label>
            <Select
              value={dropoffAccess}
              onChange={(e) => setDropoffAccess(e.target.value as AccessLevelId)}
            >
              {ACCESS_LEVEL_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1 block font-bold text-slate-700">Items to Dismantle (£35 each)</label>
            <Input
              type="number"
              min={0}
              max={15}
              value={dismantleCount}
              onChange={(e) =>
                setDismantleCount(Math.max(0, Math.min(15, Number(e.target.value) || 0)))
              }
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-2 text-slate-700 font-semibold">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={pickupLongCarry} onChange={(e) => setPickupLongCarry(e.target.checked)} className="h-4 w-4" />
            <span>Pickup parking &gt;30m (+£50)</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={dropoffLongCarry} onChange={(e) => setDropoffLongCarry(e.target.checked)} className="h-4 w-4" />
            <span>Delivery parking &gt;30m (+£50)</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={hasSpecialtyItems} onChange={(e) => setHasSpecialtyItems(e.target.checked)} className="h-4 w-4" />
            <span>Piano / Safe / Heavy Item</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={hasOverloadSpaces} onChange={(e) => setHasOverloadSpaces(e.target.checked)} className="h-4 w-4" />
            <span>Full Loft / Garage / Shed</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-emerald-800">
            <input type="checkbox" checked={needsClearanceCrossSell} onChange={(e) => setNeedsClearanceCrossSell(e.target.checked)} className="h-4 w-4" />
            <span>Wants Furniture Clearance Quote</span>
          </label>
        </div>

        {/* 4. Live Phone Quoter Card */}
        <div className="rounded-xl border-2 border-brand-purple/20 bg-orange-50/50 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-heading font-bold text-brand-purple text-sm">
              <Calculator className="h-4 w-4 text-brand-orange" />
              <span>
                Live Phone Price:{" "}
                {moveType === "4bed-plus" || moveType === "commercial"
                  ? "Manual Quote Required"
                  : formatGbp(liveCalc.totalQuote)}
              </span>
            </span>
            {moveType !== "4bed-plus" && moveType !== "commercial" && (
              <span className="text-[11px] font-semibold text-slate-600">
                Deposit ({liveCalc.depositPercent}%):{" "}
                <strong className="text-brand-orange">{formatGbp(liveCalc.depositDueNow)}</strong> • Crew Balance:{" "}
                <strong>{formatGbp(liveCalc.balanceDue)}</strong>
              </span>
            )}
          </div>

          {liveCalc.extraVans > 0 && moveType !== "4bed-plus" && moveType !== "commercial" && (
            <div className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-900">
              <span>
                +{liveCalc.extraVans} Extra Van &amp; Mover (+£{liveCalc.extraVanFee})
              </span>
              <span>•</span>
              <span>
                +£
                {(
                  liveCalc.extraVans * EXTRA_VAN_PRICING.distanceRatePerMilePerExtraVan
                ).toFixed(2)}
                /mi after 15 mi
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-2 items-center">
            <button
              type="button"
              onClick={() => setPriceMode("calculated")}
              disabled={moveType === "4bed-plus" || moveType === "commercial"}
              className={`rounded-lg px-3 py-1.5 font-bold border ${
                priceMode === "calculated" && moveType !== "4bed-plus" && moveType !== "commercial"
                  ? "bg-brand-purple text-white border-brand-purple"
                  : "bg-white text-slate-700 border-slate-300"
              } disabled:opacity-40`}
            >
              Use Live Calculated Price
            </button>
            <button
              type="button"
              onClick={() => setPriceMode("custom")}
              className={`rounded-lg px-3 py-1.5 font-bold border ${
                priceMode === "custom"
                  ? "bg-brand-purple text-white border-brand-purple"
                  : "bg-white text-slate-700 border-slate-300"
              }`}
            >
              Enter Agreed Custom Price (£)
            </button>
            <button
              type="button"
              onClick={() => setPriceMode("none")}
              className={`rounded-lg px-3 py-1.5 font-bold border ${
                priceMode === "none"
                  ? "bg-brand-purple text-white border-brand-purple"
                  : "bg-white text-slate-700 border-slate-300"
              }`}
            >
              Save Without Price Yet
            </button>

            {priceMode === "custom" && (
              <Input
                type="number"
                min={50}
                step="0.01"
                value={customPriceInput}
                onChange={(e) => setCustomPriceInput(e.target.value)}
                placeholder="e.g. 950"
                className="w-32"
              />
            )}
          </div>
        </div>

        <div>
          <label className="mb-1 block font-bold text-slate-700">Office Staff Notes</label>
          <Textarea
            rows={2}
            value={internalNotes}
            onChange={(e) => setInternalNotes(e.target.value)}
            placeholder="e.g. Caller is waiting for solicitor exchange date, prefers afternoon slot…"
          />
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-red-700 font-semibold">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            <span>Save Quote to Pipeline</span>
          </Button>
        </div>
      </form>
    </dialog>
  );
}
