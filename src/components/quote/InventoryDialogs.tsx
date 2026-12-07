"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Loader2,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import type {
  CustomInventoryEntry,
  InventoryCatalogItem,
  InventorySummaryMetrics,
} from "@/config/inventoryCatalog";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/FormControls";

function useNativeModalDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };
    dialog.addEventListener("close", handleClose);

    // Safari / fallback light-dismiss via pointer outside bounding rect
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
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e) && dialog.open) {
          dialog.close();
        }
      };
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);

      return () => {
        dialog.removeEventListener("close", handleClose);
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
    };
  }, [onClose]);

  return ref;
}

/* -------------------------------------------------------------------------- */
/* 1. Item Dimensions Dialog (Edit Length/Width/Height/Weight of catalog item) */
/* -------------------------------------------------------------------------- */

export interface ItemDimensionsDialogProps {
  open: boolean;
  item: InventoryCatalogItem | null;
  initialDimensions: {
    lengthCm: number;
    widthCm: number;
    heightCm: number;
    weightKg: number;
  } | null;
  onClose: () => void;
  onSave: (
    itemId: string,
    dims: { lengthCm: number; widthCm: number; heightCm: number; weightKg: number }
  ) => void;
}

export function ItemDimensionsDialog({
  open,
  item,
  initialDimensions,
  onClose,
  onSave,
}: ItemDimensionsDialogProps) {
  const titleId = useId();
  const dialogRef = useNativeModalDialog(open, onClose);

  const [lengthCm, setLengthCm] = useState("100");
  const [widthCm, setWidthCm] = useState("60");
  const [heightCm, setHeightCm] = useState("80");
  const [weightKg, setWeightKg] = useState("25");

  useEffect(() => {
    if (!open || !item) return;
    setLengthCm(String(initialDimensions?.lengthCm ?? item.lengthCm));
    setWidthCm(String(initialDimensions?.widthCm ?? item.widthCm));
    setHeightCm(String(initialDimensions?.heightCm ?? item.heightCm));
    setWeightKg(String(initialDimensions?.weightKg ?? item.weightKg));
  }, [open, item, initialDimensions]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!item) return;
    onSave(item.id, {
      lengthCm: Math.max(1, Number(lengthCm) || item.lengthCm),
      widthCm: Math.max(1, Number(widthCm) || item.widthCm),
      heightCm: Math.max(1, Number(heightCm) || item.heightCm),
      weightKg: Math.max(1, Number(weightKg) || item.weightKg),
    });
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, unknown>)}
      className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl text-slate-900"
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 py-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-brand-orange">
            Item Specifications
          </p>
          <h1 id={titleId} className="mt-0.5 font-heading text-lg font-bold text-brand-purple">
            Tell us more about your {item?.name || "Item"}
          </h1>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close item dimensions dialog"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${titleId}-len`} className="mb-1 block text-xs font-semibold text-slate-700">
              Length (cm)
            </label>
            <Input
              id={`${titleId}-len`}
              autoFocus
              inputMode="numeric"
              value={lengthCm}
              onChange={(e) => setLengthCm(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor={`${titleId}-wid`} className="mb-1 block text-xs font-semibold text-slate-700">
              Width (cm)
            </label>
            <Input
              id={`${titleId}-wid`}
              inputMode="numeric"
              value={widthCm}
              onChange={(e) => setWidthCm(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor={`${titleId}-hei`} className="mb-1 block text-xs font-semibold text-slate-700">
              Height (cm)
            </label>
            <Input
              id={`${titleId}-hei`}
              inputMode="numeric"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor={`${titleId}-wgt`} className="mb-1 block text-xs font-semibold text-slate-700">
              Weight (kg)
            </label>
            <Input
              id={`${titleId}-wgt`}
              inputMode="numeric"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
            />
          </div>
        </div>

        <p className="text-xs text-slate-500">
          Approximate dimensions help our crew allocate the right Luton van volume and tail-lift capacity.
        </p>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm">
            Save Dimensions
          </Button>
        </div>
      </form>
    </dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Custom Item Dialog                                                       */
/* -------------------------------------------------------------------------- */

export interface CustomItemDialogProps {
  open: boolean;
  initialName: string;
  onClose: () => void;
  onAddCustomItem: (entry: CustomInventoryEntry) => void;
}

export function CustomItemDialog({
  open,
  initialName,
  onClose,
  onAddCustomItem,
}: CustomItemDialogProps) {
  const titleId = useId();
  const dialogRef = useNativeModalDialog(open, onClose);

  const [name, setName] = useState("");
  const [qty, setQty] = useState(1);
  const [lengthCm, setLengthCm] = useState("80");
  const [widthCm, setWidthCm] = useState("60");
  const [heightCm, setHeightCm] = useState("80");
  const [weightKg, setWeightKg] = useState("25");
  const [isSpecialtyHeavy, setIsSpecialtyHeavy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(initialName);
    setQty(1);
    setLengthCm("80");
    setWidthCm("60");
    setHeightCm("80");
    setWeightKg("25");
    setIsSpecialtyHeavy(
      /piano|safe|pool table|marble|commercial/i.test(initialName)
    );
  }, [open, initialName]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanedName = name.trim();
    if (!cleanedName) return;

    const numericWeight = Math.max(1, Number(weightKg) || 20);
    onAddCustomItem({
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanedName,
      qty: Math.max(1, qty),
      lengthCm: Math.max(5, Number(lengthCm) || 80),
      widthCm: Math.max(5, Number(widthCm) || 60),
      heightCm: Math.max(5, Number(heightCm) || 80),
      weightKg: numericWeight,
      isSpecialtyHeavy: isSpecialtyHeavy || numericWeight > 100,
    });
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, unknown>)}
      className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl text-slate-900"
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 py-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-brand-orange">
            Custom Inventory
          </p>
          <h1 id={titleId} className="mt-0.5 font-heading text-lg font-bold text-brand-purple">
            Add a custom item
          </h1>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close custom item dialog"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div>
          <label htmlFor={`${titleId}-name`} className="mb-1 block text-xs font-semibold text-slate-700">
            Item name *
          </label>
          <Input
            id={`${titleId}-name`}
            required
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="E.g. American Fridge, Book Box, Peloton Bike"
          />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <span className="text-xs font-semibold text-slate-700">Quantity</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-7 text-center text-sm font-bold text-brand-purple">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(50, q + 1))}
              aria-label="Increase quantity"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${titleId}-len`} className="mb-1 block text-xs font-semibold text-slate-700">
              Length (cm)
            </label>
            <Input
              id={`${titleId}-len`}
              inputMode="numeric"
              value={lengthCm}
              onChange={(e) => setLengthCm(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor={`${titleId}-wid`} className="mb-1 block text-xs font-semibold text-slate-700">
              Width (cm)
            </label>
            <Input
              id={`${titleId}-wid`}
              inputMode="numeric"
              value={widthCm}
              onChange={(e) => setWidthCm(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor={`${titleId}-hei`} className="mb-1 block text-xs font-semibold text-slate-700">
              Height (cm)
            </label>
            <Input
              id={`${titleId}-hei`}
              inputMode="numeric"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor={`${titleId}-wgt`} className="mb-1 block text-xs font-semibold text-slate-700">
              Weight (kg)
            </label>
            <Input
              id={`${titleId}-wgt`}
              inputMode="numeric"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
            />
          </div>
        </div>

        <label className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 cursor-pointer">
          <input
            type="checkbox"
            checked={isSpecialtyHeavy}
            onChange={(e) => setIsSpecialtyHeavy(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-brand-orange rounded"
          />
          <span className="text-xs text-slate-700">
            <strong>Heavy / Specialist item</strong> (piano, safe, or over 100kg — triggers bespoke coordinator review)
          </span>
        </label>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm">
            Add to Inventory
          </Button>
        </div>
      </form>
    </dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Price Unlock Lead-Capture Dialog (AnyVan Step 3 Modal)                   */
/* -------------------------------------------------------------------------- */

export interface PriceUnlockDialogProps {
  open: boolean;
  fullName: string;
  email: string;
  phone: string;
  testMode: boolean;
  unlocking?: boolean;
  onChangeName: (v: string) => void;
  onChangeEmail: (v: string) => void;
  onChangePhone: (v: string) => void;
  onUnlock: () => Promise<void> | void;
  onClose: () => void;
}

export function PriceUnlockDialog({
  open,
  fullName,
  email,
  phone,
  testMode,
  unlocking = false,
  onChangeName,
  onChangeEmail,
  onChangePhone,
  onUnlock,
  onClose,
}: PriceUnlockDialogProps) {
  const titleId = useId();
  const dialogRef = useNativeModalDialog(open, onClose);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (unlocking) return;
    setError("");
    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (phone.trim().length < 7) {
      setError("Please enter a valid UK phone number.");
      return;
    }
    await onUnlock();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, unknown>)}
      className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl text-slate-900"
    >
      <div className="bg-brand-purple px-6 py-5 text-white flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand-orange">
            <Sparkles className="h-3 w-3" />
            Quote Calculated
          </span>
          <h1 id={titleId} className="mt-1.5 font-heading text-xl font-extrabold">
            Your fixed price is ready
          </h1>
          <p className="mt-1 text-xs text-slate-200">
            Enter your details to view your fixed prices — we&apos;ll also email a copy so you don&apos;t lose your quote.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close unlock prices modal"
          className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div className="rounded-xl bg-orange-50 border border-orange-200 px-3.5 py-2.5 text-xs text-slate-700 space-y-1">
          <p className="font-semibold text-brand-purple">Included in your quote:</p>
          <p>• £50,000 complimentary goods-in-transit cover</p>
          <p>• Instant comparison of Standard vs Full Pack &amp; Move</p>
        </div>

        <div>
          <label htmlFor={`${titleId}-name`} className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
            Full Name *
          </label>
          <Input
            id={`${titleId}-name`}
            required
            autoFocus
            autoComplete="name"
            value={fullName}
            onChange={(e) => onChangeName(e.target.value)}
            placeholder="e.g. Sarah Jenkins"
          />
        </div>

        <div>
          <label htmlFor={`${titleId}-email`} className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
            Email Address *
          </label>
          <Input
            id={`${titleId}-email`}
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => onChangeEmail(e.target.value)}
            placeholder="sarah@example.co.uk"
          />
        </div>

        <div>
          <label htmlFor={`${titleId}-phone`} className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
            UK Phone Number *
          </label>
          <Input
            id={`${titleId}-phone`}
            type="tel"
            required
            autoComplete="tel"
            value={phone}
            onChange={(e) => onChangePhone(e.target.value)}
            placeholder="07700 900123"
          />
        </div>

        {error && (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" disabled={unlocking} className="w-full">
          {unlocking ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Preparing your prices…</span>
            </>
          ) : (
            <span>View Instant Prices Now</span>
          )}
        </Button>

        {testMode && (
          <button
            type="button"
            disabled={unlocking}
            onClick={() => {
              if (!fullName.trim()) onChangeName("Alex Tester");
              if (!email.trim()) onChangeEmail("alex@example.co.uk");
              if (!phone.trim()) onChangePhone("07700 900555");
              void onUnlock();
            }}
            className="w-full text-center text-xs font-semibold text-amber-800 hover:underline disabled:opacity-50"
          >
            Test Mode: Fill Contact &amp; Unlock Instantly
          </button>
        )}

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          <Lock className="h-3.5 w-3.5 text-emerald-600" />
          <span>No obligation — refundable 15%–20% deposit hold only if you choose to book.</span>
        </p>
      </form>
    </dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Mobile Sticky Summary Sheet Dialog                                       */
/* -------------------------------------------------------------------------- */

export interface MobileSummaryDialogProps {
  open: boolean;
  onClose: () => void;
  fromPostcode: string;
  toPostcode: string;
  pickupTypeLabel: string;
  dropoffTypeLabel: string;
  distanceMiles: number;
  hasValidDistance: boolean;
  vehicleLabel: string;
  vanCapacityM3: number;
  vanFillPercent: number;
  isVolumeOverLimit: boolean;
  metrics: InventorySummaryMetrics;
  onEditRoute: () => void;
}

export function MobileSummaryDialog({
  open,
  onClose,
  fromPostcode,
  toPostcode,
  pickupTypeLabel,
  dropoffTypeLabel,
  distanceMiles,
  hasValidDistance,
  vehicleLabel,
  vanCapacityM3,
  vanFillPercent,
  isVolumeOverLimit,
  metrics,
  onEditRoute,
}: MobileSummaryDialogProps) {
  const titleId = useId();
  const dialogRef = useNativeModalDialog(open, onClose);
  const displayFillPercent = metrics.totalItems > 0 ? vanFillPercent : 0;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, unknown>)}
      className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl text-slate-900"
    >
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <h1 id={titleId} className="font-heading text-lg font-bold text-brand-purple">
          Your Move Summary
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close move summary"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-start gap-2.5 text-xs text-amber-950">
          <ShieldCheck className="h-4 w-4 text-brand-orange shrink-0 mt-0.5" />
          <span>
            <strong>Complimentary £50,000 Cover</strong> included against fire &amp; transit damage.
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold uppercase tracking-wider text-slate-500">
              Route
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEditRoute();
              }}
              className="font-semibold text-brand-orange hover:underline"
            >
              Edit
            </button>
          </div>
          <p className="font-semibold text-slate-900">
            {fromPostcode || "Origin"} → {toPostcode || "Destination"}
          </p>
          <p className="text-slate-600">
            {pickupTypeLabel} to {dropoffTypeLabel}
            {hasValidDistance ? ` • ${distanceMiles} miles` : ""}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-brand-purple">
              <Truck className="h-3.5 w-3.5 text-brand-orange" />
              <span>{vehicleLabel}</span>
            </span>
            <span className="font-semibold text-slate-600">
              {metrics.totalItems} items ({displayFillPercent}% full)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${
                isVolumeOverLimit
                  ? "bg-red-500"
                  : displayFillPercent > 80
                  ? "bg-brand-orange"
                  : "bg-emerald-500"
              }`}
              style={{
                width: `${metrics.totalItems > 0 ? Math.min(100, Math.max(4, displayFillPercent)) : 0}%`,
              }}
            />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Selected Items ({metrics.totalItems})
          </p>
          {metrics.roomGroups.length === 0 ? (
            <p className="text-xs text-slate-500">No items added yet.</p>
          ) : (
            <div className="space-y-2">
              {metrics.roomGroups.map((group) => (
                <details
                  key={group.roomId}
                  open
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <summary className="flex cursor-pointer items-center justify-between font-bold text-brand-purple">
                    <span>
                      {group.label} ({group.totalItems})
                    </span>
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  </summary>
                  <ul className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-slate-700">
                    {group.items.map((it) => (
                      <li key={it.key} className="truncate">
                        {it.qty}× {it.name}
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Van Full — Add Extra Van & Mover Confirmation Dialog                    */
/* -------------------------------------------------------------------------- */

export interface VanFullDialogProps {
  open: boolean;
  currentVehicleLabel: string;
  nextVehicleLabel: string;
  extraVans: number;
  maxExtraVans: number;
  feePerExtraVanGbp: number;
  extraDistanceRatePerMile: number;
  totalItems: number;
  onAddExtraVan: () => void;
  onAdjustItems: () => void;
  onRequestCustomQuote: () => void;
}

export function VanFullDialog({
  open,
  currentVehicleLabel,
  nextVehicleLabel,
  extraVans,
  maxExtraVans,
  feePerExtraVanGbp,
  extraDistanceRatePerMile,
  totalItems,
  onAddExtraVan,
  onAdjustItems,
  onRequestCustomQuote,
}: VanFullDialogProps) {
  const titleId = useId();
  const dialogRef = useNativeModalDialog(open, onAdjustItems);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, unknown>)}
      className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl text-slate-900"
    >
      <div className="bg-brand-purple px-6 py-5 text-white flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            <AlertTriangle className="h-3.5 w-3.5" />
            Van Capacity Reached
          </span>
          <h1 id={titleId} className="mt-1.5 font-heading text-xl font-extrabold">
            Your van is full — add another van?
          </h1>
        </div>
        <button
          type="button"
          onClick={onAdjustItems}
          aria-label="Close van full dialog"
          className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="p-6 space-y-4">
        <p className="text-sm text-slate-700 leading-relaxed">
          Your <strong>{totalItems} selected items</strong> fill your current vehicle (
          <strong>{currentVehicleLabel}</strong>). Add an extra Luton van and mover so everything fits safely in one trip.
        </p>

        <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-brand-purple text-sm">
              <Truck className="h-4 w-4 text-brand-orange shrink-0" />
              <span>+1 Luton Van &amp; +1 Extra Mover</span>
            </span>
            <span className="font-heading text-base font-extrabold text-brand-orange">
              +£{feePerExtraVanGbp}
            </span>
          </div>
          <ul className="space-y-1.5 text-slate-700">
            <li className="flex items-start gap-2">
              <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Upgraded fleet: <strong>{nextVehicleLabel}</strong>
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Your property size &amp; room count stay the same
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                +£{extraDistanceRatePerMile.toFixed(2)}/mile extra only after 15 miles
              </span>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5 pt-1">
          {extraVans < maxExtraVans && (
            <Button
              type="button"
              size="lg"
              className="w-full"
              onClick={onAddExtraVan}
            >
              Add Another Van &amp; Mover (+£{feePerExtraVanGbp})
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="md"
            className="w-full"
            onClick={onAdjustItems}
          >
            Adjust My Items Instead
          </Button>
          <button
            type="button"
            onClick={onRequestCustomQuote}
            className="w-full text-center text-xs font-semibold text-slate-500 hover:text-brand-purple hover:underline pt-1"
          >
            Prefer a bespoke custom quote instead?
          </button>
        </div>
      </div>
    </dialog>
  );
}
