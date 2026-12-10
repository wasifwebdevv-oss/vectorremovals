"use client";

import { useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  Minus,
  PackageCheck,
  Phone,
  Plus,
  Route,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Wand2,
  Wrench,
} from "lucide-react";
import { BRAND, getWhatsAppUrl } from "@/config/brand";
import {
  ACCESS_LEVEL_OPTIONS,
  EXTRA_VAN_PRICING,
  EXTRAS_PRICING,
  LONG_CARRY_SURCHARGE_GBP,
  PRICING_TIERS,
  PROPERTY_OPTIONS,
  type AccessLevelId,
  type InstantTierId,
  type PackageTierId,
  type PricingMode,
  type PropertySizeId,
} from "@/config/quotePricing";
import {
  INVENTORY_CATALOG_BY_ID,
  PROPERTY_TYPE_GROUPS,
  buildPresetInventoryMap,
  calculateInventoryMetrics,
  findPropertySubtype,
  formatInventoryTextSummary,
  summarizeInventoryForPricing,
  type CustomInventoryEntry,
  type InventoryEntry,
} from "@/config/inventoryCatalog";
import {
  calculateFunnelQuote,
  evaluateMoveDateMultiplier,
  formatGbp,
  isValidUkPostcodeOrOutcode,
  normalizeUkPostcode,
  resolveRegionalPricing,
} from "@/lib/quoteCalculator";
import { getAttribution } from "@/lib/attribution";
import { trackEvent } from "@/lib/tracking";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { InventoryPickerStep } from "@/components/quote/InventoryPickerStep";
import { VanFullDialog } from "@/components/quote/InventoryDialogs";

export interface QuoteFunnelProps {
  defaultMoveType?: string;
  defaultVanSize?: string;
  compactHeader?: boolean;
  initialTestModeEnabled?: boolean;
  stripeCheckoutEnabled?: boolean;
}

const STEPS = [
  { num: 1, label: "Route & Property" },
  { num: 2, label: "Inventory" },
  { num: 3, label: "Your Details" },
  { num: 4, label: "Packages" },
  { num: 5, label: "Checkout" },
] as const;

function mapInitialSubtype(typeParam: string | null): string {
  if (!typeParam) return "2-bed-house";
  if (typeParam === "studio-1bed" || typeParam === "small") return "1-bed-flat";
  if (typeParam === "2bed" || typeParam === "home") return "2-bed-house";
  if (typeParam === "3bed") return "3-bed-house";
  if (typeParam === "4bed-plus") return "4-bed-plus";
  if (typeParam === "commercial" || typeParam === "office") return "commercial";
  if (typeParam === "packing") return "2-bed-house";
  return "2-bed-house";
}

export function QuoteFunnel({
  defaultMoveType = "",
  compactHeader = false,
  initialTestModeEnabled = false,
  stripeCheckoutEnabled = true,
}: QuoteFunnelProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const formUid = useId();

  const isTestModeAvailable =
    Boolean(initialTestModeEnabled) ||
    process.env.NEXT_PUBLIC_QUOTE_TEST_MODE === "true" ||
    searchParams.get("test") === "1";

  const [testMode, setTestMode] = useState(isTestModeAvailable);
  const [step, setStep] = useState<number>(1);
  const [inCircuitBreaker, setInCircuitBreaker] = useState(false);

  // Step 1: Route, Property Subtype, Access & Estimated Date
  const [fromAddress, setFromAddress] = useState("");
  const [fromPostcode, setFromPostcode] = useState("");
  const [pickupSubtypeId, setPickupSubtypeId] = useState<string>(() =>
    mapInitialSubtype(defaultMoveType)
  );
  const [pickupAccess, setPickupAccess] =
    useState<AccessLevelId>("ground-or-lift");
  const [pickupLongCarry, setPickupLongCarry] = useState(false);

  const [toAddress, setToAddress] = useState("");
  const [toPostcode, setToPostcode] = useState("");
  const [dropoffSubtypeId, setDropoffSubtypeId] = useState<string>(() =>
    mapInitialSubtype(defaultMoveType)
  );
  const [dropoffTypeTouched, setDropoffTypeTouched] = useState(false);
  const [dropoffAccess, setDropoffAccess] =
    useState<AccessLevelId>("ground-or-lift");
  const [dropoffLongCarry, setDropoffLongCarry] = useState(false);

  const [distanceInput, setDistanceInput] = useState<string>("");
  const [distanceLookupBusy, setDistanceLookupBusy] = useState(false);
  const [distanceLookupFailed, setDistanceLookupFailed] = useState(false);
  const [distanceLookupNote, setDistanceLookupNote] = useState("");

  const [moveDate, setMoveDate] = useState("");
  const [noMoveDateYet, setNoMoveDateYet] = useState(false);
  const [preferredTime, setPreferredTime] = useState("Morning (8am – 12pm)");
  const [todayIso, setTodayIso] = useState("");

  // Step 2: Pre-filled Inventory (silent room count & auto mode under the hood)
  const [inventoryTouched, setInventoryTouched] = useState(false);
  const [inventory, setInventory] = useState<Record<string, InventoryEntry>>(() => {
    const initialSubtype = findPropertySubtype(mapInitialSubtype(defaultMoveType));
    return buildPresetInventoryMap(initialSubtype?.propertySizeId ?? "2bed");
  });
  const [customItems, setCustomItems] = useState<CustomInventoryEntry[]>([]);
  const [extraVans, setExtraVans] = useState(0);
  const [vanFullDialogOpen, setVanFullDialogOpen] = useState(false);
  const [dismissedOverloadAtVans, setDismissedOverloadAtVans] = useState<number | null>(
    null
  );

  // Step 3 & Step 4: Lead Capture Before Pricing, Package Comparison & Circuit Breakers
  const [unlockSaving, setUnlockSaving] = useState(false);
  const [capturedLeadId, setCapturedLeadId] = useState<string | null>(null);
  const [selectedPackage, setSelectedPackage] = useState<PackageTierId>(
    defaultMoveType === "packing" ? "premium" : "standard"
  );
  const [dismantleCount, setDismantleCount] = useState(0);
  const [hasManualHeavyItems, setHasManualHeavyItems] = useState(false);
  const [hasOverloadSpaces, setHasOverloadSpaces] = useState(false);
  const [needsClearanceCrossSell, setNeedsClearanceCrossSell] = useState(false);

  // Step 4 / Circuit Breaker Contact & Confirmation
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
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
      const mapped = mapInitialSubtype(paramType);
      setPickupSubtypeId(mapped);
      setDropoffSubtypeId(mapped);
      if (paramType === "packing") setSelectedPackage("premium");
    }
    const paramFrom = searchParams.get("from")?.trim();
    if (paramFrom) {
      setFromPostcode(paramFrom.toUpperCase());
    }
    const paramTo = searchParams.get("to")?.trim();
    if (paramTo) {
      setToPostcode(paramTo.toUpperCase());
    }
    if (searchParams.get("test") === "1") {
      setTestMode(true);
    }
  }, [searchParams]);

  const pickupSubtype = useMemo(
    () => findPropertySubtype(pickupSubtypeId),
    [pickupSubtypeId]
  );
  const dropoffSubtype = useMemo(
    () => findPropertySubtype(dropoffSubtypeId),
    [dropoffSubtypeId]
  );

  // Use whichever property size is higher-tier for pricing/circuit breaker
  const propertySize: PropertySizeId = useMemo(() => {
    const order: Record<PropertySizeId, number> = {
      "studio-1bed": 1,
      "2bed": 2,
      "3bed": 3,
      "4bed-plus": 4,
      commercial: 5,
    };
    const p1 = pickupSubtype?.propertySizeId ?? "2bed";
    const p2 = dropoffSubtype?.propertySizeId ?? p1;
    return order[p2] > order[p1] ? p2 : p1;
  }, [pickupSubtype, dropoffSubtype]);

  const presetLabel = pickupSubtype?.presetLabel || "2 Bed House";

  const inventoryMetrics = useMemo(
    () => calculateInventoryMetrics(inventory, customItems),
    [inventory, customItems]
  );

  const inventoryPricingCounts = useMemo(
    () => summarizeInventoryForPricing(inventory, customItems),
    [inventory, customItems]
  );

  useEffect(() => {
    if (inventoryTouched) return;
    setInventory(buildPresetInventoryMap(propertySize));
  }, [propertySize, inventoryTouched]);

  const pricingMode: PricingMode =
    inventoryMetrics.totalItems > 0 && inventoryPricingCounts.bulkyItemCount <= 4
      ? "manual"
      : "fixed";

  const activeNonBoxRooms = useMemo(() => {
    const rooms = new Set<string>();
    for (const entry of Object.values(inventory)) {
      if (!entry || entry.qty <= 0) continue;
      const cat = INVENTORY_CATALOG_BY_ID[entry.itemId];
      if (cat && cat.roomId !== "boxes") {
        rooms.add(cat.roomId);
      }
    }
    return rooms.size;
  }, [inventory]);

  const roomCount = useMemo(() => {
    const baseRooms =
      propertySize === "studio-1bed" ||
      propertySize === "2bed" ||
      propertySize === "3bed"
        ? PRICING_TIERS[propertySize].defaultRooms
        : propertySize === "4bed-plus"
        ? 7
        : 5;
    return Math.max(baseRooms, activeNonBoxRooms);
  }, [propertySize, activeNonBoxRooms]);

  const inventorySummaryText = useMemo(
    () => formatInventoryTextSummary(inventoryMetrics),
    [inventoryMetrics]
  );

  const tierConfig = useMemo(() => {
    const key: InstantTierId =
      propertySize === "studio-1bed" || propertySize === "2bed" || propertySize === "3bed"
        ? propertySize
        : "2bed";
    return PRICING_TIERS[key];
  }, [propertySize]);

  const regionInfo = useMemo(
    () => resolveRegionalPricing(fromPostcode),
    [fromPostcode]
  );

  const hasSpecialtyItems =
    inventoryMetrics.hasSpecialtyHeavyItem || hasManualHeavyItems;

  const distanceMiles = useMemo(() => {
    const n = Number(distanceInput);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }, [distanceInput]);

  const hasValidDistance =
    distanceInput.trim() !== "" &&
    Number.isFinite(Number(distanceInput)) &&
    Number(distanceInput) >= 0;

  useEffect(() => {
    if (
      !isValidUkPostcodeOrOutcode(fromPostcode) ||
      !isValidUkPostcodeOrOutcode(toPostcode)
    ) {
      return;
    }
    if (hasValidDistance) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setDistanceLookupBusy(true);
      setDistanceLookupFailed(false);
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

        if (cancelled) return;
        if (res.ok && data.ok && typeof data.distanceMiles === "number") {
          setDistanceInput(String(data.distanceMiles));
          setDistanceLookupFailed(false);
          setDistanceLookupNote(
            data.precision === "outcode"
              ? `${data.distanceMiles} road miles (estimated) — first 15 miles free`
              : `${data.distanceMiles} road miles — first 15 miles free`
          );
        } else {
          setDistanceLookupFailed(true);
          setDistanceLookupNote(
            data.error ||
              "Could not calculate automatically — please enter estimated miles below."
          );
        }
      } catch {
        if (!cancelled) {
          setDistanceLookupFailed(true);
          setDistanceLookupNote(
            "Distance lookup unavailable — please enter estimated miles below."
          );
        }
      } finally {
        if (!cancelled) {
          setDistanceLookupBusy(false);
        }
      }
    }, 450);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [fromPostcode, toPostcode, hasValidDistance]);

  const activeVolumeInput =
    inventoryMetrics.totalVolumeM3 > 0
      ? inventoryMetrics.totalVolumeM3
      : undefined;

  // Pricing calculation across Standard Removal vs Full Pack & Move
  const standardCalculation = useMemo(
    () =>
      calculateFunnelQuote({
        fromPostcode,
        toPostcode,
        distanceMiles,
        propertySize,
        pricingMode,
        roomCount,
        bulkyItemCount: inventoryPricingCounts.bulkyItemCount,
        largeBoxCount: inventoryPricingCounts.largeBoxCount,
        mediumBoxCount: inventoryPricingCounts.mediumBoxCount,
        smallBoxOrItemCount: inventoryPricingCounts.smallBoxOrItemCount,
        totalBoxCount: inventoryPricingCounts.totalBoxCount,
        pickupAccess,
        pickupLongCarry,
        dropoffAccess,
        dropoffLongCarry,
        fullPacking: false,
        packageTier: "standard",
        totalVolumeM3: activeVolumeInput,
        dismantleCount,
        hasSpecialtyItems,
        hasOverloadSpaces,
        needsClearanceCrossSell,
        moveDate,
        extraVans,
      }),
    [
      fromPostcode,
      toPostcode,
      distanceMiles,
      propertySize,
      pricingMode,
      roomCount,
      inventoryPricingCounts,
      pickupAccess,
      pickupLongCarry,
      dropoffAccess,
      dropoffLongCarry,
      activeVolumeInput,
      dismantleCount,
      hasSpecialtyItems,
      hasOverloadSpaces,
      needsClearanceCrossSell,
      moveDate,
      extraVans,
    ]
  );

  const premiumCalculation = useMemo(
    () =>
      calculateFunnelQuote({
        fromPostcode,
        toPostcode,
        distanceMiles,
        propertySize,
        pricingMode,
        roomCount,
        bulkyItemCount: inventoryPricingCounts.bulkyItemCount,
        largeBoxCount: inventoryPricingCounts.largeBoxCount,
        mediumBoxCount: inventoryPricingCounts.mediumBoxCount,
        smallBoxOrItemCount: inventoryPricingCounts.smallBoxOrItemCount,
        totalBoxCount: inventoryPricingCounts.totalBoxCount,
        pickupAccess,
        pickupLongCarry,
        dropoffAccess,
        dropoffLongCarry,
        fullPacking: true,
        packageTier: "premium",
        totalVolumeM3: activeVolumeInput,
        dismantleCount,
        hasSpecialtyItems,
        hasOverloadSpaces,
        needsClearanceCrossSell,
        moveDate,
        extraVans,
      }),
    [
      fromPostcode,
      toPostcode,
      distanceMiles,
      propertySize,
      pricingMode,
      roomCount,
      inventoryPricingCounts,
      pickupAccess,
      pickupLongCarry,
      dropoffAccess,
      dropoffLongCarry,
      activeVolumeInput,
      dismantleCount,
      hasSpecialtyItems,
      hasOverloadSpaces,
      needsClearanceCrossSell,
      moveDate,
      extraVans,
    ]
  );

  const activeCalculation =
    selectedPackage === "premium" ? premiumCalculation : standardCalculation;

  const isCapacityOverLimit =
    inventoryMetrics.totalVolumeM3 > activeCalculation.volumeCapM3 ||
    inventoryPricingCounts.bulkyItemCount > activeCalculation.maxBulkyInstant ||
    inventoryPricingCounts.totalBoxCount > activeCalculation.maxBoxesInstant;

  const nextExtraVanPreview = useMemo(() => {
    const nextCount = Math.min(EXTRA_VAN_PRICING.maxExtraVans, extraVans + 1);
    return calculateFunnelQuote({
      fromPostcode,
      toPostcode,
      distanceMiles,
      propertySize,
      pricingMode,
      roomCount,
      pickupAccess,
      pickupLongCarry,
      dropoffAccess,
      dropoffLongCarry,
      fullPacking: selectedPackage === "premium",
      dismantleCount,
      hasSpecialtyItems: false,
      moveDate,
      extraVans: nextCount,
    });
  }, [
    extraVans,
    fromPostcode,
    toPostcode,
    distanceMiles,
    propertySize,
    pricingMode,
    roomCount,
    pickupAccess,
    pickupLongCarry,
    dropoffAccess,
    dropoffLongCarry,
    selectedPackage,
    dismantleCount,
    moveDate,
  ]);

  useEffect(() => {
    setExtraVans(0);
    setDismissedOverloadAtVans(null);
  }, [propertySize]);

  useEffect(() => {
    if (
      step !== 2 ||
      inCircuitBreaker ||
      propertySize === "4bed-plus" ||
      propertySize === "commercial"
    ) {
      setVanFullDialogOpen(false);
      return;
    }

    if (
      isCapacityOverLimit &&
      !hasSpecialtyItems &&
      extraVans < EXTRA_VAN_PRICING.maxExtraVans &&
      dismissedOverloadAtVans !== extraVans
    ) {
      setVanFullDialogOpen(true);
    } else if (!isCapacityOverLimit && dismissedOverloadAtVans !== null) {
      setDismissedOverloadAtVans(null);
    }
  }, [
    step,
    inCircuitBreaker,
    propertySize,
    isCapacityOverLimit,
    hasSpecialtyItems,
    extraVans,
    dismissedOverloadAtVans,
  ]);

  const dateEval = useMemo(
    () => evaluateMoveDateMultiplier(moveDate),
    [moveDate]
  );

  function getDefaultSampleDate(): string {
    const target = new Date();
    target.setUTCDate(target.getUTCDate() + 10);
    while (target.getUTCDay() !== 5) {
      target.setUTCDate(target.getUTCDate() + 1);
    }
    return target.toISOString().split("T")[0] || "2026-12-18";
  }

  function fillSampleData() {
    const sampleDate = getDefaultSampleDate();

    setFromAddress("12 Princes Street");
    setFromPostcode("EH1 1AA");
    setPickupSubtypeId("2-bed-house");
    setPickupAccess("stairs-1-2");
    setPickupLongCarry(true);

    setToAddress("45 Ingram Street");
    setToPostcode("G1 1AX");
    setDropoffSubtypeId("2-bed-house");
    setDropoffTypeTouched(true);
    setDropoffAccess("ground-or-lift");
    setDropoffLongCarry(false);

    setDistanceInput("11");
    setDistanceLookupFailed(false);
    setDistanceLookupNote("11 road miles — first 15 miles free");

    setMoveDate(sampleDate);
    setNoMoveDateYet(false);
    setPreferredTime("Morning (8am – 12pm)");

    setInventoryTouched(true);
    setInventory(buildPresetInventoryMap("2bed"));
    setCustomItems([]);
    setExtraVans(0);
    setDismissedOverloadAtVans(null);
    setVanFullDialogOpen(false);

    setSelectedPackage("standard");
    setDismantleCount(1);
    setHasManualHeavyItems(false);
    setHasOverloadSpaces(false);
    setNeedsClearanceCrossSell(false);

    setFullName("Alex Tester");
    setEmail("alex@example.co.uk");
    setPhone("07700 900555");
    setTermsAccepted(true);
    setStepError("");
  }

  function handleResetPreset() {
    setInventoryTouched(false);
    setInventory(buildPresetInventoryMap(propertySize));
    setCustomItems([]);
    setExtraVans(0);
    setDismissedOverloadAtVans(null);
    setVanFullDialogOpen(false);
  }

  function handleClearInventory() {
    setInventoryTouched(true);
    setInventory({});
    setCustomItems([]);
    setExtraVans(0);
    setDismissedOverloadAtVans(null);
    setVanFullDialogOpen(false);
  }

  function handleAddExtraVan() {
    setExtraVans((v) => Math.min(EXTRA_VAN_PRICING.maxExtraVans, v + 1));
    setDismissedOverloadAtVans(null);
    setVanFullDialogOpen(false);
  }

  function handleRemoveExtraVan() {
    setExtraVans((v) => Math.max(0, v - 1));
    setDismissedOverloadAtVans(null);
  }

  function handleSetItemQty(itemId: string, nextQty: number) {
    setInventoryTouched(true);
    setInventory((prev) => {
      const copy = { ...prev };
      if (nextQty <= 0) {
        delete copy[itemId];
      } else {
        copy[itemId] = {
          ...(copy[itemId] || { itemId }),
          itemId,
          qty: Math.min(99, nextQty),
        };
      }
      return copy;
    });
  }

  function handleUpdateItemDimensions(
    itemId: string,
    dims: { lengthCm: number; widthCm: number; heightCm: number; weightKg: number }
  ) {
    setInventoryTouched(true);
    setInventory((prev) => ({
      ...prev,
      [itemId]: {
        ...(prev[itemId] || { itemId, qty: 1 }),
        itemId,
        qty: prev[itemId]?.qty || 1,
        ...dims,
      },
    }));
  }

  function handleAddCustomItem(entry: CustomInventoryEntry) {
    setInventoryTouched(true);
    setCustomItems((prev) => [...prev, entry]);
  }

  function handleUpdateCustomQty(customId: string, nextQty: number) {
    setInventoryTouched(true);
    setCustomItems((prev) =>
      nextQty <= 0
        ? prev.filter((it) => it.id !== customId)
        : prev.map((it) =>
            it.id === customId ? { ...it, qty: Math.min(99, nextQty) } : it
          )
    );
  }

  async function handleLookupDistance(): Promise<number | null> {
    setStepError("");
    setDistanceLookupNote("");

    if (
      !isValidUkPostcodeOrOutcode(fromPostcode) ||
      !isValidUkPostcodeOrOutcode(toPostcode)
    ) {
      setStepError(
        "Enter valid UK postcodes (e.g. E11 1AA and SW1A 1AA) to calculate distance."
      );
      return null;
    }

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
        setDistanceLookupFailed(false);
        setDistanceLookupNote(
          data.precision === "outcode"
            ? `${data.distanceMiles} road miles (estimated) — first 15 miles free`
            : `${data.distanceMiles} road miles — first 15 miles free`
        );
        return data.distanceMiles;
      }

      setDistanceLookupFailed(true);
      setDistanceLookupNote(
        data.error ||
          "Could not calculate automatically — please enter estimated miles below."
      );
      return null;
    } catch {
      setDistanceLookupFailed(true);
      setDistanceLookupNote(
        "Distance lookup unavailable — please enter estimated miles below."
      );
      return null;
    } finally {
      setDistanceLookupBusy(false);
    }
  }

  async function handleStep1Continue() {
    setStepError("");

    if (testMode) {
      setStep(2);
      return;
    }

    if (fromAddress.trim().length < 3) {
      setStepError("Please enter your pickup street address.");
      return;
    }
    if (!isValidUkPostcodeOrOutcode(fromPostcode)) {
      setStepError("Please enter a valid UK pickup postcode (e.g. E11 1AA).");
      return;
    }

    if (toAddress.trim().length < 3) {
      setStepError("Please enter your drop-off street address.");
      return;
    }
    if (!isValidUkPostcodeOrOutcode(toPostcode)) {
      setStepError("Please enter a valid UK drop-off postcode (e.g. SW1A 1AA).");
      return;
    }

    if (!noMoveDateYet) {
      if (!moveDate) {
        setStepError(
          "Please select a move date or tick 'I don't have a move date yet'."
        );
        return;
      }
      if (todayIso && moveDate < todayIso) {
        setStepError("Please choose today or a future moving date.");
        return;
      }
    }

    if (!hasValidDistance) {
      const lookedUp = await handleLookupDistance();
      if (lookedUp === null) {
        setDistanceLookupFailed(true);
        setStepError(
          "Please enter your approximate driving miles below to continue."
        );
        return;
      }
    }

    const pickupProp = PROPERTY_OPTIONS.find((p) => p.id === propertySize);
    if (
      !regionInfo.isInstantEligible ||
      pickupProp?.circuitBreaker ||
      dateEval.isUrgentUnder48h
    ) {
      setInCircuitBreaker(true);
      return;
    }

    setStep(2);
  }

  function handleStep2Continue() {
    setStepError("");

    if (!testMode && inventoryMetrics.totalItems === 0) {
      setStepError(
        "Please add at least 1 item or toggle our starter inventory list above."
      );
      return;
    }

    if (!testMode && activeCalculation.isCircuitBreaker) {
      setInCircuitBreaker(true);
      return;
    }

    setStep(3);
  }

  function handleSelectPackage(pkg: PackageTierId) {
    setStepError("");
    setSelectedPackage(pkg);
    if (!testMode && activeCalculation.isCircuitBreaker) {
      setInCircuitBreaker(true);
      return;
    }
    setStep(5);
  }

  function handleGoToStep(targetStep: number) {
    setStepError("");
    setInCircuitBreaker(false);
    setStep(targetStep);
  }

  async function handleStep3DetailsContinue(e: React.FormEvent) {
    e.preventDefault();
    if (unlockSaving) return;
    setStepError("");

    const resolvedName = fullName.trim() || (testMode ? "Alex Tester" : "");
    const resolvedEmail = email.trim() || (testMode ? "alex@example.co.uk" : "");
    const resolvedPhone = phone.trim() || (testMode ? "07700 900555" : "");

    if (testMode) {
      if (!fullName.trim()) setFullName(resolvedName);
      if (!email.trim()) setEmail(resolvedEmail);
      if (!phone.trim()) setPhone(resolvedPhone);
    }

    if (resolvedName.length < 2) {
      setStepError("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resolvedEmail)) {
      setStepError("Please enter a valid email address.");
      return;
    }
    if (resolvedPhone.length < 7 || resolvedPhone.length > 30) {
      setStepError("Please enter a valid UK phone number.");
      return;
    }

    setUnlockSaving(true);
    try {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isPriceUnlockLead: true,
          isCustomQuote: false,
          existingLeadId: capturedLeadId || undefined,
          fullName: resolvedName,
          email: resolvedEmail,
          phone: resolvedPhone,
          fromAddress: fromAddress.trim() || "To be confirmed",
          toAddress: toAddress.trim() || "To be confirmed",
          fromPostcode: normalizeUkPostcode(fromPostcode || "EH1 1AA"),
          toPostcode: normalizeUkPostcode(toPostcode || "G1 1AX"),
          fromFloor: pickupAccess,
          fromLift: pickupLongCarry ? "long-carry" : "standard",
          toFloor: dropoffAccess,
          toLift: dropoffLongCarry ? "long-carry" : "standard",
          moveDate: moveDate || "Flexible / TBC",
          preferredTime,
          moveType: propertySize,
          pickupPropertyType: pickupSubtype?.label || "2 Bed House",
          dropoffPropertyType: dropoffSubtype?.label || "2 Bed House",
          vanSize: activeCalculation.vanSizeSlug,
          vehicleLabel: activeCalculation.vehicleLabel,
          helpers: activeCalculation.helpersSlug,
          needsPacking: selectedPackage === "premium",
          needsStorage: false,
          packageTier: selectedPackage,
          inventoryItemCount: inventoryMetrics.totalItems,
          inventoryVolumeM3: inventoryMetrics.totalVolumeM3,
          inventoryJson: JSON.stringify(inventoryMetrics.roomGroups),
          largeItems: inventorySummaryText
            ? inventorySummaryText.slice(0, 3900)
            : undefined,
          pricingMode,
          roomCount,
          extraVans,
          bulkyItemCount: inventoryPricingCounts.bulkyItemCount,
          largeBoxCount: inventoryPricingCounts.largeBoxCount,
          mediumBoxCount: inventoryPricingCounts.mediumBoxCount,
          smallBoxOrItemCount: inventoryPricingCounts.smallBoxOrItemCount,
          totalBoxCount: inventoryPricingCounts.totalBoxCount,
          pickupLongCarry,
          dropoffLongCarry,
          dismantleCount,
          hasSpecialtyItems,
          hasOverloadSpaces,
          needsClearanceCrossSell,
          distanceMiles: hasValidDistance ? distanceMiles : 0,
          attribution: getAttribution(),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        id?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setStepError(
          data.error ||
            "Could not save your details. Please check your entries and try again."
        );
        return;
      }
      if (data.id) {
        setCapturedLeadId(data.id);
      }
      setStep(4);
    } catch {
      setStepError("Connection issue while saving your quote. Please try again.");
    } finally {
      setUnlockSaving(false);
    }
  }

  async function handleCustomQuoteSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStepError("");

    const resolvedName = fullName.trim() || (testMode ? "Alex Tester" : "");
    const resolvedEmail = email.trim() || (testMode ? "alex@example.co.uk" : "");
    const resolvedPhone = phone.trim() || (testMode ? "07700 900555" : "");

    if (testMode) {
      if (!fullName.trim()) setFullName(resolvedName);
      if (!email.trim()) setEmail(resolvedEmail);
      if (!phone.trim()) setPhone(resolvedPhone);
    }

    setSubmitting(true);

    try {
      const propLabel =
        PROPERTY_OPTIONS.find((p) => p.id === propertySize)?.label ||
        pickupSubtype?.label ||
        "Custom";
      const accessSummary = [
        `Route Properties: ${pickupSubtype?.label || propLabel} → ${dropoffSubtype?.label || propLabel}`,
        hasValidDistance ? `Distance: ${distanceMiles} miles` : null,
        `Pickup access: ${pickupAccess}${pickupLongCarry ? " + Long carry (>30m)" : ""}`,
        `Drop-off access: ${dropoffAccess}${dropoffLongCarry ? " + Long carry (>30m)" : ""}`,
        selectedPackage === "premium" ? "Premium Full Pack & Move requested" : null,
        dismantleCount > 0 ? `Dismantling items: ${dismantleCount}` : null,
        inventoryMetrics.totalItems > 0 ? inventorySummaryText : null,
      ]
        .filter(Boolean)
        .join(" | ");

      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isCustomQuote: true,
          existingLeadId: capturedLeadId || undefined,
          fullName: resolvedName,
          email: resolvedEmail,
          phone: resolvedPhone,
          fromAddress: fromAddress || "To be confirmed",
          toAddress: toAddress || "To be confirmed",
          fromPostcode: normalizeUkPostcode(fromPostcode || "E1 1AA"),
          toPostcode: normalizeUkPostcode(toPostcode || "SW1A 1AA"),
          fromFloor: pickupAccess,
          fromLift: pickupLongCarry ? "long-carry" : "standard",
          toFloor: dropoffAccess,
          toLift: dropoffLongCarry ? "long-carry" : "standard",
          moveDate: moveDate || "Flexible / TBC",
          preferredTime,
          moveType: propertySize || "custom",
          pickupPropertyType: pickupSubtype?.label || propLabel,
          dropoffPropertyType: dropoffSubtype?.label || propLabel,
          vanSize: activeCalculation.vanSizeSlug || "not-sure",
          vehicleLabel: activeCalculation.vehicleLabel,
          helpers: activeCalculation.helpersSlug || "driver-2-helpers",
          needsPacking: selectedPackage === "premium",
          needsStorage: false,
          packageTier: selectedPackage,
          inventoryItemCount: inventoryMetrics.totalItems,
          inventoryVolumeM3: inventoryMetrics.totalVolumeM3,
          inventoryJson: JSON.stringify(inventoryMetrics.roomGroups),
          pricingMode,
          roomCount,
          extraVans,
          pickupLongCarry,
          dropoffLongCarry,
          dismantleCount,
          hasSpecialtyItems,
          hasOverloadSpaces,
          needsClearanceCrossSell,
          distanceMiles: hasValidDistance ? distanceMiles : undefined,
          circuitBreakerReasons: activeCalculation.circuitBreakerReasons,
          largeItems:
            inventoryMetrics.totalItems > 0
              ? inventorySummaryText.slice(0, 3900)
              : hasSpecialtyItems
              ? "Piano / Safe / >100kg specialist item"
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

    const resolvedFromAddress =
      fromAddress.trim() || (testMode ? "12 Princes Street, Edinburgh" : "");
    const resolvedToAddress =
      toAddress.trim() || (testMode ? "45 Ingram Street, Glasgow" : "");
    const resolvedFromPostcode =
      fromPostcode.trim() || (testMode ? "EH1 1AA" : "");
    const resolvedToPostcode =
      toPostcode.trim() || (testMode ? "G1 1AX" : "");
    const resolvedMoveDate =
      moveDate || (testMode ? getDefaultSampleDate() : "");
    const resolvedFullName =
      fullName.trim() || (testMode ? "Alex Tester" : "");
    const resolvedEmail =
      email.trim() || (testMode ? "alex@example.co.uk" : "");
    const resolvedPhone =
      phone.trim() || (testMode ? "07700 900555" : "");
    const resolvedTermsAccepted = termsAccepted || testMode;

    if (testMode) {
      if (!fromAddress.trim()) setFromAddress(resolvedFromAddress);
      if (!toAddress.trim()) setToAddress(resolvedToAddress);
      if (!fromPostcode.trim()) setFromPostcode(resolvedFromPostcode);
      if (!toPostcode.trim()) setToPostcode(resolvedToPostcode);
      if (!moveDate) setMoveDate(resolvedMoveDate);
      if (!fullName.trim()) setFullName(resolvedFullName);
      if (!email.trim()) setEmail(resolvedEmail);
      if (!phone.trim()) setPhone(resolvedPhone);
      if (!termsAccepted) setTermsAccepted(true);
    }

    if (
      !resolvedFromAddress ||
      !resolvedToAddress ||
      !resolvedFromPostcode ||
      !resolvedToPostcode
    ) {
      setStepError(
        "Please ensure both full addresses and postcodes are completed in Step 1."
      );
      return;
    }

    if (!resolvedMoveDate) {
      setStepError("Please choose your exact moving date before booking your deposit.");
      return;
    }

    if (todayIso && resolvedMoveDate < todayIso) {
      setStepError("Please choose today or a future moving date.");
      return;
    }

    if (!testMode && activeCalculation.isCircuitBreaker) {
      setInCircuitBreaker(true);
      return;
    }

    if (!resolvedTermsAccepted) {
      setStepError(
        "Please tick the confirmation box verifying your property size, access, and listed items are accurate."
      );
      return;
    }

    setSubmitting(true);
    try {
      const normalizedFrom = normalizeUkPostcode(resolvedFromPostcode);
      const normalizedTo = normalizeUkPostcode(resolvedToPostcode);

      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          existingLeadId: capturedLeadId || undefined,
          fullName: resolvedFullName,
          email: resolvedEmail,
          phone: resolvedPhone,
          fromAddress: resolvedFromAddress,
          toAddress: resolvedToAddress,
          fromPostcode: normalizedFrom,
          toPostcode: normalizedTo,
          distanceMiles: hasValidDistance ? distanceMiles : 11,
          propertySize: activeCalculation.isCircuitBreaker ? "2bed" : propertySize,
          pricingMode,
          roomCount,
          extraVans,
          bulkyItemCount: inventoryPricingCounts.bulkyItemCount,
          largeBoxCount: inventoryPricingCounts.largeBoxCount,
          mediumBoxCount: inventoryPricingCounts.mediumBoxCount,
          smallBoxOrItemCount: inventoryPricingCounts.smallBoxOrItemCount,
          totalBoxCount: inventoryPricingCounts.totalBoxCount,
          pickupPropertyType: pickupSubtype?.label || "2 Bed House",
          dropoffPropertyType: dropoffSubtype?.label || "2 Bed House",
          pickupAccess,
          pickupLongCarry,
          dropoffAccess,
          dropoffLongCarry,
          fullPacking: selectedPackage === "premium",
          packageTier: selectedPackage,
          dismantleCount,
          hasSpecialtyItems: testMode ? false : hasSpecialtyItems,
          hasOverloadSpaces: testMode ? false : hasOverloadSpaces,
          needsClearanceCrossSell,
          moveDate: resolvedMoveDate,
          preferredTime,
          inventoryItemCount: inventoryMetrics.totalItems,
          inventoryVolumeM3: inventoryMetrics.totalVolumeM3,
          inventorySummary: inventorySummaryText,
          inventoryJson: JSON.stringify(inventoryMetrics.roomGroups),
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
    step >= 4 &&
    !activeCalculation.isCircuitBreaker;

  const circuitBreakerHeading = dateEval.isUrgentUnder48h
    ? "Urgent Slot Check Required (< 48 Hours)"
    : !regionInfo.isInstantEligible
    ? "Nationwide Partner Network Quote"
    : hasOverloadSpaces ||
      inventoryMetrics.totalVolumeM3 > activeCalculation.volumeCapM3
    ? "2-Minute WhatsApp Video Walkthrough"
    : "Bespoke Assessment Required";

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
                ? circuitBreakerHeading
                : step === 1
                ? "Where are you moving from and to?"
                : step === 2
                ? "Tell us what you're moving"
                : step === 3
                ? "Where should we send your instant quote?"
                : step === 4
                ? "Select a moving package"
                : `Review breakdown & pay ${activeCalculation.depositPercent}% refundable deposit`}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {inCircuitBreaker
                ? "Our senior dispatcher will confirm your tailored fixed quote and crew availability within 30 minutes (no card charge or fee today)."
                : step === 1
                ? "Enter both UK addresses, property sizes, and move date to build your inventory."
                : step === 2
                ? "We've pre-filled a typical starter list — adjust any items before continuing."
                : step === 3
                ? "Enter your details below to unlock your fixed Standard and Full Pack prices — we'll keep your quote saved for you."
                : step === 4
                ? `Compare Standard Removal vs Full Pack & Move, then lock your slot with a ${activeCalculation.depositPercent}% refundable deposit.`
                : `Verify your route and contact details below to lock your slot with a ${activeCalculation.depositPercent}% refundable deposit.`}
            </p>
          </div>

          {showLiveEstimatePill ? (
            <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-2.5 text-left sm:text-right shrink-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-brand-orange">
                {selectedPackage === "premium"
                  ? "Full Pack & Move"
                  : "Standard Removal"}
              </p>
              <p className="font-heading text-xl font-extrabold text-brand-purple">
                {formatGbp(activeCalculation.totalQuote)}
              </p>
              <p className="text-xs text-slate-600">
                {activeCalculation.depositPercent}% Deposit:{" "}
                <strong>{formatGbp(activeCalculation.depositDueNow)}</strong>
              </p>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-brand-orange border border-orange-200 shrink-0">
              <ShieldCheck className="h-4 w-4" />
              £50k Cover • Fixed Pricing
            </span>
          )}
        </div>
      )}

      {/* 5-Step Progress Tracker */}
      {!inCircuitBreaker && (
        <nav aria-label="Quote progress" className="mb-7">
          <ol className="grid grid-cols-5 gap-1.5 sm:gap-2">
            {STEPS.map((item) => {
              const isActive = step === item.num;
              const isCompleted = step > item.num;
              const canJump = testMode || isCompleted;

              return (
                <li key={item.num} className="flex flex-col items-center">
                  <button
                    type="button"
                    disabled={!canJump}
                    onClick={() => {
                      if (!canJump) return;
                      handleGoToStep(item.num);
                    }}
                    aria-current={isActive ? "step" : undefined}
                    className={`flex flex-col items-center group ${
                      canJump ? "cursor-pointer" : "cursor-default"
                    }`}
                  >
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                        isCompleted
                          ? "bg-brand-orange text-white"
                          : isActive
                          ? "bg-brand-purple text-white ring-4 ring-brand-purple/15"
                          : canJump
                          ? "bg-slate-200 text-slate-700 group-hover:bg-brand-purple/20"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : item.num}
                    </div>
                    <span
                      className={`mt-1.5 text-[11px] sm:text-xs font-semibold text-center leading-tight ${
                        isActive
                          ? "text-brand-purple"
                          : isCompleted
                          ? "text-brand-orange"
                          : canJump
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

      {/* CIRCUIT BREAKER: REQUEST CUSTOM QUOTE */}
      {inCircuitBreaker ? (
        <form noValidate={testMode} onSubmit={handleCustomQuoteSubmit} className="space-y-6">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <Badge variant="orange" className="mb-2">
                  {circuitBreakerHeading}
                </Badge>
                <h3 className="font-heading text-lg font-bold text-slate-900">
                  Let Our Dispatch Coordinator Confirm This Move Manually
                </h3>
                <ul className="mt-2 space-y-1 text-sm text-slate-700">
                  {(activeCalculation.circuitBreakerReasons.length > 0
                    ? activeCalculation.circuitBreakerReasons
                    : ["Tailored crew & multi-van assessment requested."]
                  ).map((reason) => (
                    <li key={reason} className="flex items-start gap-2">
                      <span className="text-brand-orange font-bold">•</span>
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={getWhatsAppUrl(
                      `Hi Vectoremovals, I need a custom quote from ${normalizeUkPostcode(
                        fromPostcode || "UK"
                      )} to ${normalizeUkPostcode(toPostcode || "UK")} on ${
                        moveDate || "flexible dates"
                      }.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-whatsapp px-3.5 py-2 text-xs font-bold text-white hover:bg-whatsapp-hover"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Fast-Track on WhatsApp</span>
                  </a>
                  <a
                    href={BRAND.phoneHref}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3.5 py-2 text-xs font-bold text-brand-purple hover:bg-amber-100"
                  >
                    <Phone className="h-3.5 w-3.5 text-brand-orange" />
                    <span>Call {BRAND.phoneDisplay}</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:text-sm text-slate-700 space-y-1.5">
            <p className="font-heading font-bold text-brand-purple uppercase tracking-wider text-xs">
              Details Already Captured
            </p>
            <p>
              <strong>From:</strong>{" "}
              {[fromAddress, normalizeUkPostcode(fromPostcode)]
                .filter(Boolean)
                .join(", ") || "Not entered"}{" "}
              ({pickupSubtype?.label || "Property"})
            </p>
            <p>
              <strong>To:</strong>{" "}
              {[toAddress, normalizeUkPostcode(toPostcode)]
                .filter(Boolean)
                .join(", ") || "Not entered"}{" "}
              ({dropoffSubtype?.label || "Property"})
              {hasValidDistance ? ` • ${distanceMiles} miles` : ""}
            </p>
            <p>
              <strong>Access:</strong> Pickup ({pickupAccess}
              {pickupLongCarry ? ", Long Carry" : ""}) • Drop-off ({dropoffAccess}
              {dropoffLongCarry ? ", Long Carry" : ""})
            </p>
            {inventoryMetrics.totalItems > 0 && (
              <p>
                <strong>Inventory Captured:</strong> {inventorySummaryText}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor={`${formUid}-cb-name`}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Full Name *
              </label>
              <Input
                id={`${formUid}-cb-name`}
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Sarah Jenkins"
              />
            </div>
            <div>
              <label
                htmlFor={`${formUid}-cb-email`}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Email Address *
              </label>
              <Input
                id={`${formUid}-cb-email`}
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. sarah@example.co.uk"
              />
            </div>
            <div>
              <label
                htmlFor={`${formUid}-cb-phone`}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                UK Phone Number *
              </label>
              <Input
                id={`${formUid}-cb-phone`}
                required
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 07700 900123"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={`${formUid}-cb-notes`}
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Notes (Preferred Dates, Heavy Items, Parking Details)
            </label>
            <Textarea
              id={`${formUid}-cb-notes`}
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="Tell us about your flexible dates, piano/safe details, or anything else…"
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
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setInCircuitBreaker(false);
                setStepError("");
              }}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back &amp; Edit Details</span>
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
          {/* STAGE 1: ANYVAN-STYLE ROUTE, PROPERTY TYPES & MOVE DATE */}
          {step === 1 && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
              <div className="lg:col-span-8 space-y-5">
                {/* Pickup Card */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-purple text-xs font-bold text-white">
                      A
                    </span>
                    <span className="font-heading text-sm font-bold text-slate-900">
                      Pickup Details
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`${formUid}-from-addr`}
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                      >
                        Pickup Street Address *
                      </label>
                      <Input
                        id={`${formUid}-from-addr`}
                        autoComplete="shipping street-address"
                        value={fromAddress}
                        onChange={(e) => setFromAddress(e.target.value)}
                        placeholder="e.g. Flat 2, 12 High Road, Leytonstone"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`${formUid}-from-pc`}
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                      >
                        Pickup Postcode *
                      </label>
                      <Input
                        id={`${formUid}-from-pc`}
                        autoComplete="shipping postal-code"
                        value={fromPostcode}
                        onChange={(e) => {
                          setFromPostcode(e.target.value);
                          setDistanceInput("");
                          setDistanceLookupNote("");
                        }}
                        placeholder="e.g. E11 1AA"
                        className="uppercase placeholder:normal-case"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`${formUid}-from-type`}
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                      >
                        Pickup Property Type *
                      </label>
                      <Select
                        id={`${formUid}-from-type`}
                        value={pickupSubtypeId}
                        onChange={(e) => {
                          setPickupSubtypeId(e.target.value);
                          if (!dropoffTypeTouched) {
                            setDropoffSubtypeId(e.target.value);
                          }
                        }}
                      >
                        {PROPERTY_TYPE_GROUPS.map((grp) => (
                          <optgroup key={grp.group} label={grp.group}>
                            {grp.options.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </Select>
                    </div>

                    <div>
                      <label
                        htmlFor={`${formUid}-from-floor`}
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                      >
                        Floor &amp; Lift Access
                      </label>
                      <Select
                        id={`${formUid}-from-floor`}
                        value={pickupAccess}
                        onChange={(e) =>
                          setPickupAccess(e.target.value as AccessLevelId)
                        }
                      >
                        {ACCESS_LEVEL_OPTIONS.map((opt) => {
                          const fee =
                            propertySize === "3bed"
                              ? opt.surchargeThreeBed
                              : opt.surchargeStandard;
                          return (
                            <option key={opt.id} value={opt.id}>
                              {opt.label} {fee === 0 ? "(Included)" : `(+£${fee})`}
                            </option>
                          );
                        })}
                      </Select>
                    </div>
                  </div>

                  {regionInfo.prefix && (
                    <div
                      className={`rounded-lg px-3 py-2 text-xs font-medium flex items-center justify-between gap-2 ${
                        regionInfo.isInstantEligible
                          ? "bg-white border border-slate-200 text-slate-700"
                          : "bg-amber-50 border border-amber-200 text-amber-900"
                      }`}
                    >
                      <span>
                        {regionInfo.isInstantEligible ? (
                          <>
                            <span className="font-semibold text-emerald-700">✓ We cover</span>{" "}
                            <strong>{regionInfo.label}</strong>
                          </>
                        ) : (
                          <>
                            Outside Scotland &amp; London instant zones — click{" "}
                            <strong>Next Step</strong> for a fast partner custom quote.
                          </>
                        )}
                      </span>
                    </div>
                  )}

                  <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pickupLongCarry}
                      onChange={(e) => setPickupLongCarry(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                    />
                    <span>
                      Van needs to park over 30m from front door (+£
                      {LONG_CARRY_SURCHARGE_GBP})
                    </span>
                  </label>
                </div>

                {/* Delivery Card */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-orange text-xs font-bold text-white">
                      B
                    </span>
                    <span className="font-heading text-sm font-bold text-slate-900">
                      Delivery Details
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`${formUid}-to-addr`}
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                      >
                        Drop-Off Street Address *
                      </label>
                      <Input
                        id={`${formUid}-to-addr`}
                        value={toAddress}
                        onChange={(e) => setToAddress(e.target.value)}
                        placeholder="e.g. 4 Whitehall, Westminster"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`${formUid}-to-pc`}
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                      >
                        Drop-Off Postcode *
                      </label>
                      <Input
                        id={`${formUid}-to-pc`}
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

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`${formUid}-to-type`}
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                      >
                        Delivery Property Type *
                      </label>
                      <Select
                        id={`${formUid}-to-type`}
                        value={dropoffSubtypeId}
                        onChange={(e) => {
                          setDropoffTypeTouched(true);
                          setDropoffSubtypeId(e.target.value);
                        }}
                      >
                        {PROPERTY_TYPE_GROUPS.map((grp) => (
                          <optgroup key={grp.group} label={grp.group}>
                            {grp.options.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </Select>
                    </div>

                    <div>
                      <label
                        htmlFor={`${formUid}-to-floor`}
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                      >
                        Floor &amp; Lift Access
                      </label>
                      <Select
                        id={`${formUid}-to-floor`}
                        value={dropoffAccess}
                        onChange={(e) =>
                          setDropoffAccess(e.target.value as AccessLevelId)
                        }
                      >
                        {ACCESS_LEVEL_OPTIONS.map((opt) => {
                          const fee =
                            propertySize === "3bed"
                              ? opt.surchargeThreeBed
                              : opt.surchargeStandard;
                          return (
                            <option key={opt.id} value={opt.id}>
                              {opt.label} {fee === 0 ? "(Included)" : `(+£${fee})`}
                            </option>
                          );
                        })}
                      </Select>
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dropoffLongCarry}
                      onChange={(e) => setDropoffLongCarry(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                    />
                    <span>
                      Van needs to park over 30m from front door (+£
                      {LONG_CARRY_SURCHARGE_GBP})
                    </span>
                  </label>
                </div>

                {/* Distance + Move Date Card */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 flex flex-col justify-between">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                          Route Distance
                        </p>
                        {distanceLookupBusy ? (
                          <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-brand-purple">
                            <Loader2 className="h-4 w-4 animate-spin text-brand-orange shrink-0" />
                            <span>Calculating UK driving distance…</span>
                          </div>
                        ) : hasValidDistance && !distanceLookupFailed ? (
                          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2.5 text-xs">
                            <span className="font-semibold text-emerald-900">
                              ✓ {distanceMiles} road miles — first 15 miles free
                            </span>
                            <button
                              type="button"
                              onClick={() => setDistanceLookupFailed(true)}
                              className="text-[11px] font-semibold text-slate-500 hover:text-brand-purple underline shrink-0"
                            >
                              Edit
                            </button>
                          </div>
                        ) : distanceLookupFailed ? (
                          <div className="mt-2 space-y-2">
                            <div className="flex gap-2">
                              <Input
                                id={`${formUid}-dist`}
                                type="number"
                                min={0}
                                max={1500}
                                value={distanceInput}
                                onChange={(e) => setDistanceInput(e.target.value)}
                                placeholder="Enter approx. miles"
                              />
                              <Button
                                type="button"
                                variant="secondary"
                                disabled={distanceLookupBusy}
                                onClick={() => void handleLookupDistance()}
                                className="shrink-0"
                              >
                                <Route className="h-4 w-4 text-brand-orange" />
                                <span>Retry</span>
                              </Button>
                            </div>
                            {distanceLookupNote && (
                              <p className="text-[11px] text-amber-800">{distanceLookupNote}</p>
                            )}
                          </div>
                        ) : (
                          <p className="mt-2.5 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
                            Enter both postcodes above to calculate miles automatically.
                          </p>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500">
                        First 15 miles included free • No distance limit.
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                      <label
                        htmlFor={`${formUid}-movedate`}
                        className="block text-xs font-semibold uppercase tracking-wide text-slate-700"
                      >
                        Estimated Move Date *
                      </label>
                      <Input
                        id={`${formUid}-movedate`}
                        type="date"
                        min={todayIso || undefined}
                        disabled={noMoveDateYet}
                        value={moveDate}
                        onChange={(e) => {
                          setMoveDate(e.target.value);
                          setNoMoveDateYet(false);
                        }}
                      />
                      <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={noMoveDateYet}
                          onChange={(e) => setNoMoveDateYet(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                        />
                        <span>I don&apos;t have an exact move date yet</span>
                      </label>
                      {moveDate && !noMoveDateYet && (
                        <p
                          className={`text-[11px] font-semibold ${
                            dateEval.isUrgentUnder48h || dateEval.multiplier > 1
                              ? "text-amber-700"
                              : "text-emerald-700"
                          }`}
                        >
                          {dateEval.isUrgentUnder48h
                            ? "Within 48 hours — we check urgent crew availability before any deposit is taken."
                            : dateEval.isShortNotice
                            ? "Short-notice move date (2–6 days away)"
                            : dateEval.isPeakDay
                            ? "Peak weekend or month-end moving date"
                            : "✓ Standard midweek rate"}
                        </p>
                      )}
                    </div>
                  </div>

                {stepError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                  >
                    {stepError}
                  </div>
                )}

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-slate-500">
                    Next step: Review your room inventory.
                  </p>
                  <Button
                    type="button"
                    size="lg"
                    disabled={distanceLookupBusy}
                    onClick={() => void handleStep1Continue()}
                  >
                    <span>
                      {!testMode &&
                      (!regionInfo.isInstantEligible ||
                        PROPERTY_OPTIONS.find((p) => p.id === propertySize)
                          ?.circuitBreaker ||
                        dateEval.isUrgentUnder48h)
                        ? "Continue to Custom Quote"
                        : "Next Step: Build Inventory"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Right Column: Reviews & Trust Sidebar (AnyVan Step 1 Pattern) */}
              <aside className="lg:col-span-4 space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-brand-purple p-5 text-white space-y-3">
                  <div className="flex items-center gap-1 text-brand-orange">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className="h-4 w-4 fill-brand-orange text-brand-orange" />
                    ))}
                    <span className="ml-1.5 text-xs font-bold text-white">
                      {BRAND.googleRating} / 5 Rated UK Movers
                    </span>
                  </div>
                  <p className="font-heading text-base font-bold leading-snug">
                    &ldquo;Super smooth London to Manchester move. Everything protected with blankets, zero hidden fees.&rdquo;
                  </p>
                  <p className="text-xs text-slate-300">
                    — Oliver H., Verified UK Home Move
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3 text-xs text-slate-700">
                  <p className="font-heading text-sm font-bold text-brand-purple">
                    Included with every quote
                  </p>
                  {[
                    "Trained uniformed crew + Luton/Maxi fleet with blankets & straps",
                    "£50,000 complimentary goods-in-transit insurance",
                    "First 15 driving miles included at £0 extra charge",
                    "Lock your slot with a 15%–20% refundable deposit (100% refunded if crew unavailable)",
                  ].map((line) => (
                    <div key={line} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{line}</span>
                    </div>
                  ))}
                </div>
              </aside>
            </div>
          )}

          {/* STAGE 2: ROOM-BASED INVENTORY PICKER */}
          {step === 2 && (
            <div className="space-y-4">
              <InventoryPickerStep
                presetLabel={presetLabel}
                includedBulkyItems={standardCalculation.includedBulkyItems}
                onResetPreset={handleResetPreset}
                onClearInventory={handleClearInventory}
                inventoryPricingCounts={inventoryPricingCounts}
                inventory={inventory}
                customItems={customItems}
                metrics={inventoryMetrics}
                onSetItemQty={handleSetItemQty}
                onUpdateItemDimensions={handleUpdateItemDimensions}
                onAddCustomItem={handleAddCustomItem}
                onUpdateCustomQty={handleUpdateCustomQty}
                fromPostcode={normalizeUkPostcode(fromPostcode) || fromPostcode}
                toPostcode={normalizeUkPostcode(toPostcode) || toPostcode}
                pickupTypeLabel={pickupSubtype?.label || "Pickup Property"}
                dropoffTypeLabel={dropoffSubtype?.label || "Delivery Property"}
                distanceMiles={distanceMiles}
                hasValidDistance={hasValidDistance}
                vehicleLabel={activeCalculation.vehicleLabel}
                vanCapacityM3={activeCalculation.volumeCapM3}
                vanFillPercent={activeCalculation.vanFillPercent}
                isVolumeOverLimit={
                  inventoryMetrics.totalVolumeM3 > activeCalculation.volumeCapM3
                }
                isCapacityOverLimit={isCapacityOverLimit}
                extraVans={extraVans}
                maxExtraVans={EXTRA_VAN_PRICING.maxExtraVans}
                extraVanFeeGbp={EXTRA_VAN_PRICING.feePerExtraVanGbp}
                onAddExtraVan={handleAddExtraVan}
                onRemoveExtraVan={handleRemoveExtraVan}
                isCircuitBreaker={activeCalculation.isCircuitBreaker}
                testMode={testMode}
                onBack={() => handleGoToStep(1)}
                onContinue={handleStep2Continue}
              />

              {stepError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                >
                  {stepError}
                </div>
              )}
            </div>
          )}

          {/* STAGE 3: MANDATORY CONTACT DETAILS BEFORE PRICING */}
          {step === 3 && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
              <form
                noValidate
                onSubmit={handleStep3DetailsContinue}
                className="lg:col-span-8 space-y-5"
              >
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 sm:p-6 space-y-5">
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-orange">
                      <Sparkles className="h-3.5 w-3.5" />
                      Quote Ready
                    </span>
                    <h3 className="font-heading text-lg sm:text-xl font-bold text-brand-purple">
                      Your fixed Standard &amp; Full Pack prices are calculated
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600">
                      Enter your contact details below to reveal your prices and save your quote summary so you can revisit it anytime.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label
                        htmlFor={`${formUid}-d3-name`}
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                      >
                        Full Name *
                      </label>
                      <Input
                        id={`${formUid}-d3-name`}
                        autoFocus
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Sarah Jenkins"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor={`${formUid}-d3-email`}
                          className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                        >
                          Email Address *
                        </label>
                        <Input
                          id={`${formUid}-d3-email`}
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="e.g. sarah@example.co.uk"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`${formUid}-d3-phone`}
                          className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                        >
                          UK Phone Number *
                        </label>
                        <Input
                          id={`${formUid}-d3-phone`}
                          type="tel"
                          autoComplete="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="e.g. 07700 900123"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-emerald-950">
                    <Lock className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      No obligation and no spam — your details simply save your quote so you can return anytime without re-entering your items.
                    </span>
                  </div>
                </div>

                {stepError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                  >
                    {stepError}
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={unlockSaving}
                    onClick={() => handleGoToStep(2)}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back to Inventory</span>
                  </Button>
                  <Button
                    type="submit"
                    size="lg"
                    disabled={unlockSaving}
                    className="w-full sm:w-auto min-w-[240px]"
                  >
                    {unlockSaving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Preparing Your Prices…</span>
                      </>
                    ) : (
                      <>
                        <span>View My Instant Prices</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </form>

              {/* Right Column: Price-Free Move Summary */}
              <aside className="lg:col-span-4 space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5 text-xs">
                  <p className="font-heading text-sm font-bold text-brand-purple">
                    Move Summary
                  </p>
                  <div className="space-y-2 text-slate-700">
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 text-brand-orange shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-slate-900">
                          {normalizeUkPostcode(fromPostcode || "Origin")} →{" "}
                          {normalizeUkPostcode(toPostcode || "Destination")}
                        </p>
                        <p className="text-slate-500">
                          {pickupSubtype?.label || "Pickup"} to{" "}
                          {dropoffSubtype?.label || "Delivery"}
                          {hasValidDistance ? ` • ${distanceMiles} miles` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-brand-orange shrink-0" />
                      <span>
                        Move date:{" "}
                        <strong>
                          {moveDate && !noMoveDateYet ? moveDate : "Flexible / TBC"}
                        </strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Truck className="h-4 w-4 text-brand-orange shrink-0" />
                      <span>
                        <strong>{activeCalculation.vehicleLabel}</strong> •{" "}
                        {inventoryMetrics.totalItems} item
                        {inventoryMetrics.totalItems === 1 ? "" : "s"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-2.5 text-xs text-slate-700">
                  <p className="font-heading text-sm font-bold text-brand-purple">
                    Every fixed quote includes
                  </p>
                  {[
                    "£50,000 complimentary goods-in-transit cover",
                    "Fixed stair fee — no hourly stair meter",
                    "Dedicated local crew — no multi-drop sharing",
                  ].map((line) => (
                    <div key={line} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{line}</span>
                    </div>
                  ))}
                </div>
              </aside>
            </div>
          )}

          {/* STAGE 4: PACKAGE SELECTION (UNLOCKED — PRICES FIRST + COMPACT EXTRAS BELOW) */}
          {step === 4 && (
            <div className="space-y-6">
              {/* Two Package Cards FIRST (Above the Fold) */}
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {/* 1. Standard Removal Card */}
                <div className="flex flex-col justify-between rounded-2xl border-2 border-slate-200 bg-white overflow-hidden shadow-card">
                  <div>
                    <div className="bg-brand-purple px-5 py-5 text-white flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                          Standard
                        </p>
                        <h3 className="mt-0.5 font-heading text-xl font-extrabold">
                          Removal Service
                        </h3>
                        <p className="mt-1 text-xs text-slate-200">
                          Dedicated Luton van &amp; uniformed local crew
                        </p>
                      </div>
                      <Truck className="h-6 w-6 text-brand-orange shrink-0" />
                    </div>

                    <div className="p-5 space-y-4">
                      <div className="border-b border-slate-100 pb-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Fixed Total Price (Inc. VAT)
                        </p>
                        <p className="mt-1 font-heading text-3xl font-extrabold text-brand-purple">
                          {formatGbp(standardCalculation.totalQuote)}
                        </p>
                        <p className="text-xs text-slate-600 mt-1">
                          {standardCalculation.depositPercent}% refundable deposit today:{" "}
                          <strong className="text-brand-orange">
                            {formatGbp(standardCalculation.depositDueNow)}
                          </strong>{" "}
                          • {standardCalculation.balancePercent}% payable on move day:{" "}
                          <strong>{formatGbp(standardCalculation.balanceDue)}</strong>
                        </p>
                      </div>

                      <ul className="space-y-2 text-xs text-slate-700">
                        {[
                          standardCalculation.vehicleLabel,
                          ...(extraVans > 0
                            ? [
                                `+${extraVans} Extra Luton Van & +${extraVans} Extra Mover included`,
                              ]
                            : []),
                          pricingMode === "fixed"
                            ? `Up to ${standardCalculation.includedBulkyItems} large furniture items & listed boxes included`
                            : "Sized to your listed items with £250 minimum base",
                          "Complimentary £50,000 goods-in-transit cover",
                          "First 15 driving miles included free",
                          "Fixed stair fee — no hourly stair meter",
                        ].map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="px-5 pb-5">
                    <Button
                      type="button"
                      variant={selectedPackage === "standard" ? "primary" : "secondary"}
                      size="lg"
                      className="w-full"
                      onClick={() => handleSelectPackage("standard")}
                    >
                      <span>Select Standard</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* 2. Premium Full Pack & Move Card */}
                <div className="flex flex-col justify-between rounded-2xl border-2 border-brand-orange bg-white overflow-hidden shadow-elevated">
                  <div>
                    <div className="bg-brand-orange px-5 py-5 text-white flex items-start justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-purple px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                          <Sparkles className="h-3 w-3 text-brand-orange" />
                          Stress-Free • Full Pack
                        </span>
                        <h3 className="mt-1.5 font-heading text-xl font-extrabold">
                          Full Pack &amp; Move
                        </h3>
                        <p className="mt-1 text-xs text-orange-50">
                          Full packing crew + all boxes, tape &amp; materials (+
                          {formatGbp(tierConfig.packingFee)})
                        </p>
                      </div>
                      <PackageCheck className="h-6 w-6 text-white shrink-0" />
                    </div>

                    <div className="p-5 space-y-4">
                      <div className="border-b border-slate-100 pb-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Fixed Total Price (Inc. VAT)
                        </p>
                        <p className="mt-1 font-heading text-3xl font-extrabold text-brand-purple">
                          {formatGbp(premiumCalculation.totalQuote)}
                        </p>
                        <p className="text-xs text-slate-600 mt-1">
                          {premiumCalculation.depositPercent}% refundable deposit today:{" "}
                          <strong className="text-brand-orange">
                            {formatGbp(premiumCalculation.depositDueNow)}
                          </strong>{" "}
                          • {premiumCalculation.balancePercent}% payable on move day:{" "}
                          <strong>{formatGbp(premiumCalculation.balanceDue)}</strong>
                        </p>
                      </div>

                      <ul className="space-y-2 text-xs text-slate-700">
                        {[
                          "Everything included in Standard Removal",
                          "Full home & fragile packing service",
                          "Double-walled boxes, bubble wrap & kraft paper included",
                          "Dedicated local crew — no multi-drop part-load sharing",
                          "Priority morning dispatch guarantee",
                        ].map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <Check className="h-4 w-4 text-brand-orange shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="px-5 pb-5">
                    <Button
                      type="button"
                      variant="primary"
                      size="lg"
                      className="w-full"
                      onClick={() => handleSelectPackage("premium")}
                    >
                      <span>Select Full Pack &amp; Move</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Conversion Highlights directly under the price cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 flex items-center gap-2.5 text-xs font-bold text-emerald-900">
                  <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span>Fixed Stair Fee — No Hourly Stair Meter</span>
                </div>
                <div className="rounded-xl border border-brand-purple/20 bg-brand-slate px-4 py-2.5 flex items-center gap-2.5 text-xs font-bold text-brand-purple">
                  <Truck className="h-4 w-4 text-brand-orange shrink-0" />
                  <span>Dedicated Local Crew — No Multi-Drop Part-Load Sharing</span>
                </div>
              </div>

              {/* One Compact Card Below Prices: Optional Extras & Move Checks */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
                <p className="font-heading text-xs font-bold uppercase tracking-wider text-brand-purple">
                  Optional Extras &amp; Move Checks
                </p>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-center">
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                    <div>
                      <p className="font-heading text-sm font-bold text-slate-900">
                        Furniture Dismantling
                      </p>
                      <p className="text-xs text-slate-500">
                        Beds &amp; wardrobes (+£{EXTRAS_PRICING.dismantlePerItemGbp}/item)
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-label="Decrease dismantle count"
                        onClick={() => setDismantleCount((c) => Math.max(0, c - 1))}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white hover:bg-slate-100"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center font-heading text-sm font-bold text-brand-purple">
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
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white hover:bg-slate-100"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`${formUid}-pkg-time`}
                      className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Preferred Arrival Window
                    </label>
                    <Select
                      id={`${formUid}-pkg-time`}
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

                {(!moveDate || noMoveDateYet) && (
                  <div className="sm:max-w-xs">
                    <label
                      htmlFor={`${formUid}-pkg-date`}
                      className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Confirmed Move Date
                    </label>
                    <Input
                      id={`${formUid}-pkg-date`}
                      type="date"
                      min={todayIso || undefined}
                      value={moveDate}
                      onChange={(e) => {
                        setMoveDate(e.target.value);
                        setNoMoveDateYet(false);
                      }}
                    />
                  </div>
                )}

                <div className="border-t border-slate-200 pt-3 grid grid-cols-1 gap-2 text-xs sm:text-sm">
                  <label className="flex items-start gap-2.5 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={hasManualHeavyItems}
                      onChange={(e) => setHasManualHeavyItems(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                    />
                    <span>
                      Move includes a piano, safe, or item over 100kg
                    </span>
                  </label>
                  <label className="flex items-start gap-2.5 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={hasOverloadSpaces}
                      onChange={(e) => setHasOverloadSpaces(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                    />
                    <span>
                      Includes full loft, garage, or shed contents
                    </span>
                  </label>
                  <label className="flex items-start gap-2.5 cursor-pointer text-slate-700">
                    <input
                      type="checkbox"
                      checked={needsClearanceCrossSell}
                      onChange={(e) => setNeedsClearanceCrossSell(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                    />
                    <span>
                      Also interested in unwanted furniture / item clearance{" "}
                      <span className="text-emerald-700 font-semibold">
                        (£0 added today)
                      </span>
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                <Button type="button" variant="outline" onClick={() => handleGoToStep(2)}>
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Inventory</span>
                </Button>
                <p className="text-xs text-slate-500">
                  {inventoryMetrics.totalItems} item{inventoryMetrics.totalItems === 1 ? "" : "s"} selected
                </p>
              </div>
            </div>
          )}

          {/* STAGE 5: CHECKOUT & PRE-AUTH DEPOSIT HOLD */}
          {step === 5 && (
            <form noValidate={testMode} onSubmit={handleDepositCheckout} className="space-y-6">
              {/* Conversion Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 flex items-center gap-2.5 text-xs font-bold text-emerald-900">
                  <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span>Fixed Stair Fee — No Hourly Stair Meter</span>
                </div>
                <div className="rounded-xl border border-brand-purple/20 bg-brand-slate px-4 py-2.5 flex items-center gap-2.5 text-xs font-bold text-brand-purple">
                  <Truck className="h-4 w-4 text-brand-orange shrink-0" />
                  <span>Dedicated Local Crew — No Multi-Drop Part-Load Sharing</span>
                </div>
              </div>

              {/* Clean Plain-English Price Breakdown (non-£0 lines only) */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3 text-sm">
                {pricingMode === "manual" && activeCalculation.minimumFloorAdjustment > 0 ? (
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      Small Move Base (Minimum £250)
                    </span>
                    <span className="font-semibold text-slate-900">
                      {formatGbp(activeCalculation.step1Total)}
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-600">
                        {PRICING_TIERS[activeCalculation.effectiveTierId].label} Removal Package
                      </span>
                      <span className="font-semibold text-slate-900">
                        {formatGbp(activeCalculation.baseRate)}
                      </span>
                    </div>
                    {activeCalculation.extraBulkyFee > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-600">
                          {pricingMode === "manual"
                            ? `Large Furniture Items (${activeCalculation.extraBulkyCount})`
                            : `Extra Large Items (${activeCalculation.extraBulkyCount})`}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {formatGbp(activeCalculation.extraBulkyFee)}
                        </span>
                      </div>
                    )}
                    {activeCalculation.boxesAndSmallFee > 0 && (
                      <div className="flex justify-between">
                        <span className="text-slate-600">
                          Boxes &amp; Small Items (
                          {activeCalculation.largeBoxCount +
                            activeCalculation.mediumBoxCount +
                            activeCalculation.smallBoxOrItemCount}
                          )
                        </span>
                        <span className="font-semibold text-slate-900">
                          {formatGbp(activeCalculation.boxesAndSmallFee)}
                        </span>
                      </div>
                    )}
                  </>
                )}
                {activeCalculation.extraVanFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      Extra Luton Van &amp; Mover (×{activeCalculation.extraVans})
                    </span>
                    <span className="font-semibold text-slate-900">
                      {formatGbp(activeCalculation.extraVanFee)}
                    </span>
                  </div>
                )}
                {activeCalculation.distanceFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      Driving Distance ({distanceMiles} miles — first 15 mi free)
                    </span>
                    <span className="font-semibold text-slate-900">
                      {formatGbp(activeCalculation.distanceFee)}
                    </span>
                  </div>
                )}
                {activeCalculation.pickupAccessFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      Pickup Access &amp; Stairs ({normalizeUkPostcode(fromPostcode)})
                    </span>
                    <span className="font-semibold text-slate-900">
                      {formatGbp(activeCalculation.pickupAccessFee)}
                    </span>
                  </div>
                )}
                {activeCalculation.dropoffAccessFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      Delivery Access &amp; Stairs ({normalizeUkPostcode(toPostcode)})
                    </span>
                    <span className="font-semibold text-slate-900">
                      {formatGbp(activeCalculation.dropoffAccessFee)}
                    </span>
                  </div>
                )}
                {activeCalculation.packingFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      Full Packing &amp; Materials
                    </span>
                    <span className="font-semibold text-slate-900">
                      {formatGbp(activeCalculation.packingFee)}
                    </span>
                  </div>
                )}
                {activeCalculation.dismantleFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">
                      Furniture Dismantling ({dismantleCount} item
                      {dismantleCount === 1 ? "" : "s"})
                    </span>
                    <span className="font-semibold text-slate-900">
                      {formatGbp(activeCalculation.dismantleFee)}
                    </span>
                  </div>
                )}
                {activeCalculation.regionalAdjustment > 0 && (
                  <div className="flex justify-between border-t border-slate-200 pt-2.5">
                    <span className="text-slate-600">
                      {activeCalculation.regionLabel} Service Area Rate
                    </span>
                    <span className="font-semibold text-slate-900">
                      +{formatGbp(activeCalculation.regionalAdjustment)}
                    </span>
                  </div>
                )}
                {activeCalculation.peakAdjustment > 0 && (
                  <div className="flex justify-between border-t border-slate-200 pt-2.5">
                    <span className="text-slate-600">
                      {dateEval.isShortNotice
                        ? "Short-Notice Date Rate"
                        : "Peak Weekend / Month-End Rate"}
                    </span>
                    <span className="font-semibold text-slate-900">
                      +{formatGbp(activeCalculation.peakAdjustment)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-300 pt-3 text-base font-bold text-brand-purple">
                  <span>Total Fixed Price (Inc. VAT)</span>
                  <span>{formatGbp(activeCalculation.totalQuote)}</span>
                </div>
                <div className="flex justify-between rounded-xl bg-brand-purple px-4 py-3 text-white font-bold">
                  <span>
                    {activeCalculation.depositPercent}% Refundable Deposit Today
                  </span>
                  <span className="text-brand-orange text-lg">
                    {formatGbp(activeCalculation.depositDueNow)}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs text-slate-600">
                  <span>
                    100% refunded if we cannot confirm your crew.
                  </span>
                  <span className="font-semibold text-slate-800">
                    {activeCalculation.balancePercent}% balance payable on move day:{" "}
                    {formatGbp(activeCalculation.balanceDue)}
                  </span>
                </div>
                {needsClearanceCrossSell && (
                  <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800 font-medium">
                    Pre-move clearance flagged — £0 added today; our coordinator will send a separate quote.
                  </p>
                )}
              </div>

              {/* Collapsible Inventory & Route Verification */}
              <details className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs sm:text-sm">
                <summary className="flex cursor-pointer items-center justify-between font-bold text-brand-purple">
                  <span>
                    Route &amp; Listed Inventory ({inventoryMetrics.totalItems} item
                    {inventoryMetrics.totalItems === 1 ? "" : "s"})
                  </span>
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                </summary>
                <div className="mt-3 border-t border-slate-100 pt-3 space-y-2 text-xs text-slate-700">
                  <p>
                    <strong>From:</strong> {fromAddress || "Not entered"},{" "}
                    {normalizeUkPostcode(fromPostcode)} ({pickupSubtype?.label})
                  </p>
                  <p>
                    <strong>To:</strong> {toAddress || "Not entered"},{" "}
                    {normalizeUkPostcode(toPostcode)} ({dropoffSubtype?.label})
                  </p>
                  <p>
                    <strong>Items:</strong> {inventorySummaryText}
                  </p>
                </div>
              </details>

              {/* Move Date Verification if user checked "don't have a move date yet" */}
              {(!moveDate || noMoveDateYet) && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                  <div>
                    <label
                      htmlFor={`${formUid}-final-date`}
                      className="mb-1 block text-xs font-bold uppercase tracking-wide text-amber-950"
                    >
                      Select Your Move Date to Lock Deposit *
                    </label>
                    <Input
                      id={`${formUid}-final-date`}
                      type="date"
                      required
                      min={todayIso || undefined}
                      value={moveDate}
                      onChange={(e) => {
                        setMoveDate(e.target.value);
                        setNoMoveDateYet(false);
                      }}
                    />
                  </div>
                  <p className="text-xs text-amber-900">
                    Need to confirm exact dates later? Call or request a callback — online deposit bookings reserve a specific moving day.
                  </p>
                </div>
              )}

              {/* Contact Details */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor={`${formUid}-ck-name`}
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                  >
                    Full Name *
                  </label>
                  <Input
                    id={`${formUid}-ck-name`}
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Sarah Jenkins"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`${formUid}-ck-email`}
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                  >
                    Email Address *
                  </label>
                  <Input
                    id={`${formUid}-ck-email`}
                    required
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. sarah@example.co.uk"
                  />
                </div>
                <div>
                  <label
                    htmlFor={`${formUid}-ck-phone`}
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                  >
                    UK Phone Number *
                  </label>
                  <Input
                    id={`${formUid}-ck-phone`}
                    required
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 07700 900123"
                  />
                </div>
              </div>

              {/* Mandatory Confirmation Checkbox */}
              <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-orange-50/40 p-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-orange focus:ring-brand-orange"
                />
                <span className="text-xs sm:text-sm leading-relaxed text-slate-700">
                  I confirm the property size, volume cap, and access details are accurate.
                  Undeclared items, stairs, or council parking bay suspensions may incur additional charges on moving day. ({" "}
                  <Link href="/terms" className="font-semibold text-brand-purple underline">
                    Terms &amp; Conditions
                  </Link>
                  )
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

              {!stripeCheckoutEnabled && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs sm:text-sm text-emerald-950">
                  <strong>No card needed right now:</strong> confirm your details
                  below to reserve your provisional slot and receive a secure
                  payment link or bank transfer details from our UK coordinator.
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => handleGoToStep(4)}>
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Packages</span>
                </Button>
                <Button
                  type="submit"
                  size="lg"
                  disabled={submitting}
                  className="w-full sm:w-auto min-w-[280px]"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>
                        {stripeCheckoutEnabled
                          ? "Preparing Secure Checkout…"
                          : "Saving Booking Request…"}
                      </span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="h-4 w-4" />
                      <span>
                        {stripeCheckoutEnabled
                          ? `Pay ${activeCalculation.depositPercent}% Refundable Deposit (${formatGbp(
                              activeCalculation.depositDueNow
                            )}) & Book`
                          : "Reserve Slot & Request Payment Link"}
                      </span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </>
      )}

      <VanFullDialog
        open={vanFullDialogOpen}
        currentVehicleLabel={activeCalculation.vehicleLabel}
        nextVehicleLabel={nextExtraVanPreview.vehicleLabel}
        extraVans={extraVans}
        maxExtraVans={EXTRA_VAN_PRICING.maxExtraVans}
        feePerExtraVanGbp={EXTRA_VAN_PRICING.feePerExtraVanGbp}
        extraDistanceRatePerMile={EXTRA_VAN_PRICING.distanceRatePerMilePerExtraVan}
        totalItems={inventoryMetrics.totalItems}
        onAddExtraVan={handleAddExtraVan}
        onAdjustItems={() => {
          setDismissedOverloadAtVans(extraVans);
          setVanFullDialogOpen(false);
        }}
        onRequestCustomQuote={() => {
          setVanFullDialogOpen(false);
          setInCircuitBreaker(true);
        }}
      />
    </div>
  );
}
