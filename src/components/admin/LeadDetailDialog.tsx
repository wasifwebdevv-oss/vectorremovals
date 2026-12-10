"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  CheckSquare,
  Copy,
  CreditCard,
  FileText,
  Link2,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquarePlus,
  Minus,
  Package,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Route,
  Save,
  Search,
  Send,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { getCustomerWhatsAppUrl } from "@/config/brand";
import {
  INVENTORY_CATALOG_BY_ID,
  INVENTORY_CATALOG_ITEMS,
  ROOM_CATEGORIES,
  calculateInventoryMetrics,
  formatInventoryTextSummary,
  summarizeInventoryForPricing,
  type CustomInventoryEntry,
  type InventoryEntry,
  type RoomId,
} from "@/config/inventoryCatalog";
import {
  ACCESS_LEVEL_OPTIONS,
  PRICING_TIERS,
  type AccessLevelId,
  type PricingMode,
  type PropertySizeId,
} from "@/config/quotePricing";
import { calculateFunnelQuote, formatGbp } from "@/lib/quoteCalculator";
import { Badge } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import {
  buildDriverWhatsAppText,
  openCustomerQuoteReceiptPrint,
  openDriverJobSheetPrint,
} from "@/components/admin/printDocuments";
import {
  DISPATCH_VAN_OPTIONS,
  LOST_REASONS,
  PIPELINE_STATUSES,
  deriveExtraVansFromDispatchOption,
  formatAccessLabel,
  formatEmailStatusLabel,
  formatPackageLabel,
  formatPaymentBadge,
  formatStageLabel,
  getLeadDisplayValueGbp,
  getNextManualVanOption,
  getNextVanUpgradeOption,
  getVanCapacityStatus,
  hydrateLeadInventoryState,
  parseChecklist,
  resolveDispatchVanOptionId,
  type DispatchVanOptionId,
  type EmailLogRecord,
  type EmailTemplateRecord,
  type MoveChecklistItem,
  type QuoteLeadRecord,
} from "@/components/admin/types";

type ModalTab = "overview" | "inventory" | "messages" | "payments";
type PriceMode = "keep" | "recalculate" | "custom";

interface LeadDetailDialogProps {
  lead: QuoteLeadRecord | null;
  templates: EmailTemplateRecord[];
  emailLogs: EmailLogRecord[];
  defaultChecklistLabels: string[];
  onClose: () => void;
  onLeadUpdated: () => Promise<void>;
  onDeleteLead: (id: string, referenceCode: string) => Promise<void>;
}

function normalizePropertySize(moveType: string | null | undefined): PropertySizeId {
  if (
    moveType === "studio-1bed" ||
    moveType === "2bed" ||
    moveType === "3bed" ||
    moveType === "4bed-plus" ||
    moveType === "commercial"
  ) {
    return moveType;
  }
  return "2bed";
}

function normalizeAccessLevel(floor: string | null | undefined): AccessLevelId {
  if (
    floor === "ground-or-lift" ||
    floor === "stairs-1-2" ||
    floor === "stairs-3-plus"
  ) {
    return floor;
  }
  return "ground-or-lift";
}

function liftValueForFloor(access: AccessLevelId): string {
  return access === "ground-or-lift" ? "Ground / Lift" : "No";
}

function applyTemplatePlaceholders(
  raw: string,
  lead: QuoteLeadRecord,
  priceOverride?: number | null
): string {
  const firstName = lead.fullName.trim().split(/\s+/)[0] || "there";
  const total = priceOverride ?? lead.totalQuoteGbp ?? lead.estimatedMaxGbp;
  const rate = lead.depositRate && lead.depositRate > 0 ? lead.depositRate : 0.2;
  const deposit =
    total !== null && total !== undefined
      ? Math.round(total * rate * 100) / 100
      : lead.depositDueGbp;
  const balance =
    total !== null && total !== undefined && deposit !== null && deposit !== undefined
      ? Math.round((total - deposit) * 100) / 100
      : lead.balanceDueGbp;

  return raw
    .replaceAll("{{firstName}}", firstName)
    .replaceAll("{{fullName}}", lead.fullName)
    .replaceAll("{{referenceCode}}", lead.referenceCode)
    .replaceAll("{{moveDate}}", lead.moveDate || "TBC")
    .replaceAll("{{fromPostcode}}", lead.fromPostcode)
    .replaceAll("{{toPostcode}}", lead.toPostcode)
    .replaceAll(
      "{{totalQuote}}",
      total !== null && total !== undefined ? `£${total.toFixed(2)}` : "To be confirmed"
    )
    .replaceAll(
      "{{depositDue}}",
      deposit !== null && deposit !== undefined ? `£${deposit.toFixed(2)}` : "TBC"
    )
    .replaceAll(
      "{{balanceDue}}",
      balance !== null && balance !== undefined ? `£${balance.toFixed(2)}` : "TBC"
    )
    .replaceAll("{{promoCode}}", "VECTO5");
}

export function LeadDetailDialog({
  lead,
  templates,
  emailLogs,
  defaultChecklistLabels,
  onClose,
  onLeadUpdated,
  onDeleteLead,
}: LeadDetailDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const prevLeadIdRef = useRef<string | null>(null);

  const [activeTab, setActiveTab] = useState<ModalTab>("overview");
  const [feedback, setFeedback] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [manualPayMethod, setManualPayMethod] = useState<
    "BACS" | "CASH" | "CARD_ON_DAY" | "STRIPE"
  >("BACS");
  const [sendPayReceipt, setSendPayReceipt] = useState(true);
  const [confirmRefundOpen, setConfirmRefundOpen] = useState(false);
  const [copiedPayLinkType, setCopiedPayLinkType] = useState<
    null | "deposit" | "balance"
  >(null);
  const [copiedDriver, setCopiedDriver] = useState(false);
  const [calcMilesBusy, setCalcMilesBusy] = useState(false);

  // Editable CRM & Job Details
  const [status, setStatus] = useState("NEW");
  const [lostReason, setLostReason] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [assignedDriver, setAssignedDriver] = useState("");
  const [assignedVan, setAssignedVan] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [checklist, setChecklist] = useState<MoveChecklistItem[]>([]);
  const [newChecklistLabel, setNewChecklistLabel] = useState("");

  // Editable Customer & Route Details
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [moveDate, setMoveDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("Morning (8am – 12pm)");
  const [fromAddress, setFromAddress] = useState("");
  const [fromPostcode, setFromPostcode] = useState("");
  const [toAddress, setToAddress] = useState("");
  const [toPostcode, setToPostcode] = useState("");
  const [distanceInput, setDistanceInput] = useState("10");

  // Editable Property, Access & Service Options
  const [moveType, setMoveType] = useState<PropertySizeId>("2bed");
  const [vanOption, setVanOption] = useState<DispatchVanOptionId>("auto");
  const [pickupPropertyType, setPickupPropertyType] = useState("");
  const [dropoffPropertyType, setDropoffPropertyType] = useState("");
  const [fromFloor, setFromFloor] = useState<AccessLevelId>("ground-or-lift");
  const [toFloor, setToFloor] = useState<AccessLevelId>("ground-or-lift");
  const [pickupLongCarry, setPickupLongCarry] = useState(false);
  const [dropoffLongCarry, setDropoffLongCarry] = useState(false);
  const [packageTier, setPackageTier] = useState<"standard" | "plus" | "premium">("standard");
  const [dismantleCount, setDismantleCount] = useState(0);
  const [hasSpecialtyItems, setHasSpecialtyItems] = useState(false);
  const [hasOverloadSpaces, setHasOverloadSpaces] = useState(false);
  const [needsClearanceCrossSell, setNeedsClearanceCrossSell] = useState(false);

  // Editable Inventory State
  const [inventory, setInventory] = useState<Record<string, InventoryEntry>>({});
  const [customItems, setCustomItems] = useState<CustomInventoryEntry[]>([]);
  const [activeRoomTab, setActiveRoomTab] = useState<RoomId>("bedrooms");
  const [inventorySearch, setInventorySearch] = useState("");
  const [inventoryModified, setInventoryModified] = useState(false);
  const [newCustomName, setNewCustomName] = useState("");
  const [newCustomQty, setNewCustomQty] = useState("1");
  const [newCustomSideCm, setNewCustomSideCm] = useState("80");
  const [enforceVanLimit, setEnforceVanLimit] = useState(true);
  const [capacityAlert, setCapacityAlert] = useState("");

  // Re-Quoter Price Choice
  const [priceMode, setPriceMode] = useState<PriceMode>("keep");
  const [customPriceInput, setCustomPriceInput] = useState("");

  // Email Composer State
  const [selectedSlug, setSelectedSlug] = useState("");
  const [subject, setSubject] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [includePaymentLink, setIncludePaymentLink] = useState<
    "none" | "deposit" | "balance"
  >("deposit");
  const [markAsQuoted, setMarkAsQuoted] = useState(true);
  const [sendingEmail, setSendingEmail] = useState(false);

  // Two-Way Reply / Call Note Logger State
  const [replyDirection, setReplyDirection] = useState<"INBOUND" | "NOTE">("INBOUND");
  const [replyChannel, setReplyChannel] = useState<"WhatsApp" | "Phone" | "Email">("WhatsApp");
  const [replyMessage, setReplyMessage] = useState("");
  const [savingReply, setSavingReply] = useState(false);

  // Native <dialog> open/close sync
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (lead && !dialog.open) {
      dialog.showModal();
    } else if (!lead && dialog.open) {
      dialog.close();
    }
  }, [lead]);

  // Native <dialog> close + light-dismiss polyfill
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };
    dialog.addEventListener("close", handleClose);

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
        pressedOutside = false;
      };
      dialog.addEventListener("pointerdown", onDown);
      dialog.addEventListener("pointerup", onUp);
      return () => {
        dialog.removeEventListener("close", handleClose);
        dialog.removeEventListener("pointerdown", onDown);
        dialog.removeEventListener("pointerup", onUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
    };
  }, [onClose]);

  // Hydrate form state only when switching to a DIFFERENT lead (or closing)
  useEffect(() => {
    if (!lead) {
      prevLeadIdRef.current = null;
      return;
    }
    if (prevLeadIdRef.current === lead.id) {
      return;
    }
    prevLeadIdRef.current = lead.id;

    setActiveTab("overview");
    setFeedback("");
    setConfirmRefundOpen(false);
    setCopiedPayLinkType(null);
    setSendPayReceipt(true);
    setManualPayMethod("BACS");
    setStatus(lead.status);
    setLostReason(lead.lostReason || "");
    setFollowUpDate(lead.followUpDate || "");
    setAssignedDriver(lead.assignedDriver || "");
    setAssignedVan(lead.assignedVan || "");
    setInternalNotes(lead.internalNotes || "");
    setChecklist(parseChecklist(lead.checklistJson, defaultChecklistLabels));
    setNewChecklistLabel("");

    setFullName(lead.fullName);
    setPhone(lead.phone);
    setEmail(lead.email || "");
    setMoveDate(lead.moveDate || "");
    setPreferredTime(lead.preferredTime || "Morning (8am – 12pm)");
    setFromAddress(lead.fromAddress || "");
    setFromPostcode(lead.fromPostcode || "");
    setToAddress(lead.toAddress || "");
    setToPostcode(lead.toPostcode || "");
    setDistanceInput(
      lead.distanceMiles !== null && lead.distanceMiles !== undefined
        ? String(lead.distanceMiles)
        : "10"
    );

    setMoveType(normalizePropertySize(lead.moveType));
    setVanOption(resolveDispatchVanOptionId(lead.vanSize));
    setPickupPropertyType(lead.pickupPropertyType || "");
    setDropoffPropertyType(lead.dropoffPropertyType || "");
    setFromFloor(normalizeAccessLevel(lead.fromFloor));
    setToFloor(normalizeAccessLevel(lead.toFloor));
    setPickupLongCarry(Boolean(lead.pickupLongCarry));
    setDropoffLongCarry(Boolean(lead.dropoffLongCarry));
    setPackageTier(
      lead.packageTier === "premium" || lead.packageTier === "plus"
        ? lead.packageTier
        : "standard"
    );
    setDismantleCount(lead.dismantleCount || 0);
    setHasSpecialtyItems(Boolean(lead.hasSpecialtyItems));
    setHasOverloadSpaces(Boolean(lead.hasOverloadSpaces));
    setNeedsClearanceCrossSell(Boolean(lead.needsClearanceCrossSell));

    const hydratedInv = hydrateLeadInventoryState(lead.inventoryJson);
    setInventory(hydratedInv.inventory);
    setCustomItems(hydratedInv.customItems);
    setInventoryModified(false);
    setInventorySearch("");
    setEnforceVanLimit(true);
    setCapacityAlert("");

    const currentSaved = getLeadDisplayValueGbp(lead);
    setPriceMode("keep");
    setCustomPriceInput(currentSaved ? String(currentSaved) : "");

    // Prefill default email template
    const defaultTpl =
      templates.find((t) => t.slug === "quote-follow-up") || templates[0];
    if (defaultTpl) {
      setSelectedSlug(defaultTpl.slug);
      setSubject(applyTemplatePlaceholders(defaultTpl.subject, lead));
      setBodyText(applyTemplatePlaceholders(defaultTpl.bodyText, lead));
    } else {
      setSelectedSlug("direct-admin-email");
      setSubject(
        `Your Vectoremovals Move Quote — Ref ${lead.referenceCode} (${lead.fromPostcode} to ${lead.toPostcode})`
      );
      setBodyText(
        `Hi ${lead.fullName.split(/\s+/)[0] || "there"},\n\nThank you for your enquiry with Vectoremovals (${lead.referenceCode}). Please find your quote details attached below.\n\nReply directly to this email if you need any changes to your items, dates, or access.\n\nBest regards,\nVectoremovals Team`
      );
    }

    // Quietly mark unread reply as read when staff open the job
    if (lead.hasUnreadReply) {
      void fetch(`/api/admin/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hasUnreadReply: false }),
      })
        .then((res) => {
          if (res.ok) void onLeadUpdated();
        })
        .catch(() => {});
    }
  }, [lead, defaultChecklistLabels, templates, onLeadUpdated]);

  const inventoryMetrics = useMemo(
    () => calculateInventoryMetrics(inventory, customItems),
    [inventory, customItems]
  );

  const inventoryPricingCounts = useMemo(
    () => summarizeInventoryForPricing(inventory, customItems),
    [inventory, customItems]
  );

  const effectiveVolumeForCalc = useMemo(() => {
    if (inventoryMetrics.totalItems > 0) return inventoryMetrics.totalVolumeM3;
    if (!inventoryModified && lead?.inventoryVolumeM3 && lead.inventoryVolumeM3 > 0) {
      return lead.inventoryVolumeM3;
    }
    return undefined;
  }, [inventoryMetrics.totalItems, inventoryMetrics.totalVolumeM3, inventoryModified, lead?.inventoryVolumeM3]);

  const derivedExtraVans = useMemo(
    () => deriveExtraVansFromDispatchOption(vanOption, moveType),
    [vanOption, moveType]
  );

  const derivedPricingMode: PricingMode =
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

  const derivedRoomCount = useMemo(() => {
    const baseRooms =
      moveType === "studio-1bed" || moveType === "2bed" || moveType === "3bed"
        ? PRICING_TIERS[moveType].defaultRooms
        : moveType === "4bed-plus"
        ? 7
        : 5;
    return Math.max(baseRooms, activeNonBoxRooms);
  }, [moveType, activeNonBoxRooms]);

  const liveCalc = useMemo(() => {
    const miles = Number(distanceInput);
    return calculateFunnelQuote({
      fromPostcode: fromPostcode || "EH1",
      toPostcode: toPostcode || "EH1",
      distanceMiles: Number.isFinite(miles) && miles >= 0 ? miles : 10,
      propertySize: moveType,
      pricingMode: derivedPricingMode,
      roomCount: derivedRoomCount,
      extraVans: derivedExtraVans,
      bulkyItemCount: inventoryPricingCounts.bulkyItemCount,
      largeBoxCount: inventoryPricingCounts.largeBoxCount,
      mediumBoxCount: inventoryPricingCounts.mediumBoxCount,
      smallBoxOrItemCount: inventoryPricingCounts.smallBoxOrItemCount,
      totalBoxCount: inventoryPricingCounts.totalBoxCount,
      pickupAccess: fromFloor,
      pickupLongCarry,
      dropoffAccess: toFloor,
      dropoffLongCarry,
      fullPacking: packageTier === "premium",
      packageTier,
      totalVolumeM3: effectiveVolumeForCalc,
      dismantleCount,
      hasSpecialtyItems: hasSpecialtyItems || inventoryMetrics.hasSpecialtyHeavyItem,
      hasOverloadSpaces,
      needsClearanceCrossSell,
      moveDate,
    });
  }, [
    distanceInput,
    fromPostcode,
    toPostcode,
    moveType,
    derivedPricingMode,
    derivedRoomCount,
    derivedExtraVans,
    inventoryPricingCounts,
    fromFloor,
    pickupLongCarry,
    toFloor,
    dropoffLongCarry,
    packageTier,
    effectiveVolumeForCalc,
    dismantleCount,
    hasSpecialtyItems,
    inventoryMetrics.hasSpecialtyHeavyItem,
    hasOverloadSpaces,
    needsClearanceCrossSell,
    moveDate,
  ]);

  const vanStatus = useMemo(
    () =>
      getVanCapacityStatus(
        moveType,
        inventoryMetrics.totalItems > 0
          ? inventoryMetrics.totalVolumeM3
          : effectiveVolumeForCalc,
        vanOption
      ),
    [
      moveType,
      inventoryMetrics.totalItems,
      inventoryMetrics.totalVolumeM3,
      effectiveVolumeForCalc,
      vanOption,
    ]
  );

  const nextUpgrade = useMemo(() => getNextVanUpgradeOption(moveType), [moveType]);
  const nextManualVanUpgrade = useMemo(
    () => getNextManualVanOption(vanOption),
    [vanOption]
  );

  function handleSelectVanOption(nextId: DispatchVanOptionId) {
    setVanOption(nextId);
    setCapacityAlert("");
    const preview = getVanCapacityStatus(moveType, vanStatus.vol, nextId);
    setFeedback(
      `Vans Going updated to ${preview.vanSummary}${
        preview.capacityM3 ? ` (up to ${preview.capacityM3} m³)` : ""
      }. Remember to save changes!`
    );
  }

  function handleUpgradeVanSize(targetMoveType: PropertySizeId) {
    setMoveType(targetMoveType);
    setCapacityAlert("");
    const upgraded = getVanCapacityStatus(targetMoveType, vanStatus.vol, vanOption);
    setFeedback(
      `Upgraded move size to ${upgraded.vanSummary}${
        upgraded.capacityM3 ? ` (up to ${upgraded.capacityM3} m³)` : ""
      }. Remember to save changes!`
    );
  }

  const filteredCatalog = useMemo(() => {
    const q = inventorySearch.trim().toLowerCase();
    if (q) {
      return INVENTORY_CATALOG_ITEMS.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          (item.subtitle && item.subtitle.toLowerCase().includes(q))
      );
    }
    return INVENTORY_CATALOG_ITEMS.filter(
      (item) => item.roomId === activeRoomTab && !item.searchOnly
    );
  }, [inventorySearch, activeRoomTab]);

  async function handleCalculateMiles() {
    if (!fromPostcode.trim() || !toPostcode.trim()) {
      setFeedback("Please enter both pickup and delivery postcodes to calculate miles.");
      return;
    }
    setCalcMilesBusy(true);
    setFeedback("");
    try {
      const res = await fetch(
        `/api/distance?from=${encodeURIComponent(fromPostcode)}&to=${encodeURIComponent(
          toPostcode
        )}`
      );
      const json = (await res.json()) as {
        ok: boolean;
        distanceMiles?: number;
        fromPostcode?: string;
        toPostcode?: string;
        error?: string;
      };
      if (res.ok && json.ok && typeof json.distanceMiles === "number") {
        setDistanceInput(String(json.distanceMiles));
        if (json.fromPostcode) setFromPostcode(json.fromPostcode);
        if (json.toPostcode) setToPostcode(json.toPostcode);
        setFeedback(`Driving distance updated: ${json.distanceMiles} miles.`);
      } else {
        setFeedback(json.error || "Could not look up postcode distance right now.");
      }
    } finally {
      setCalcMilesBusy(false);
    }
  }

  function buildFullLeadPayload(
    checklistOverride?: MoveChecklistItem[],
    modeOverride?: PriceMode
  ) {
    if (!lead) return {};
    const miles = Number(distanceInput);
    const activePriceMode = modeOverride ?? priceMode;

    const payload: Record<string, unknown> = {
      status,
      lostReason: status === "LOST" ? lostReason || null : null,
      followUpDate: followUpDate || null,
      assignedDriver: assignedDriver.trim() || null,
      assignedVan: assignedVan.trim() || null,
      internalNotes: internalNotes.trim() || null,
      checklistJson: JSON.stringify(checklistOverride ?? checklist),

      fullName: fullName.trim() || lead.fullName,
      phone: phone.trim() || lead.phone,
      email: email.trim(),
      moveDate: moveDate.trim() || lead.moveDate,
      preferredTime,
      fromAddress: fromAddress.trim(),
      fromPostcode: fromPostcode.trim() || lead.fromPostcode,
      fromFloor,
      fromLift: liftValueForFloor(fromFloor),
      toAddress: toAddress.trim(),
      toPostcode: toPostcode.trim() || lead.toPostcode,
      toFloor,
      toLift: liftValueForFloor(toFloor),
      moveType,
      pickupPropertyType: pickupPropertyType.trim() || null,
      dropoffPropertyType: dropoffPropertyType.trim() || null,
      distanceMiles: Number.isFinite(miles) && miles >= 0 ? miles : null,

      pickupLongCarry,
      dropoffLongCarry,
      packageTier,
      needsPacking: packageTier === "premium",
      dismantleCount,
      hasSpecialtyItems: hasSpecialtyItems || inventoryMetrics.hasSpecialtyHeavyItem,
      hasOverloadSpaces,
      needsClearanceCrossSell,
      hasUnreadReply: false,
    };

    if (inventoryModified || inventoryMetrics.totalItems > 0) {
      payload.inventoryItemCount = inventoryMetrics.totalItems;
      payload.inventoryVolumeM3 =
        inventoryMetrics.totalItems > 0 ? inventoryMetrics.totalVolumeM3 : null;
      payload.inventoryJson =
        inventoryMetrics.totalItems > 0
          ? JSON.stringify(inventoryMetrics.roomGroups)
          : null;
      payload.largeItems =
        inventoryMetrics.totalItems > 0
          ? formatInventoryTextSummary(inventoryMetrics)
          : null;
    }

    const rate =
      liveCalc.commissionRate && liveCalc.commissionRate > 0
        ? liveCalc.commissionRate
        : lead.depositRate && lead.depositRate > 0
        ? lead.depositRate
        : 0.2;

    if (activePriceMode === "recalculate" && !liveCalc.isCircuitBreaker) {
      const total = liveCalc.totalQuote;
      const deposit = liveCalc.depositDueNow;
      const balance = liveCalc.balanceDue;
      payload.totalQuoteGbp = total;
      payload.estimatedMinGbp = Math.round(total);
      payload.estimatedMaxGbp = Math.round(total);
      payload.depositDueGbp = deposit;
      payload.balanceDueGbp = balance;
      payload.depositRate = rate;
      payload.regionalMultiplier = liveCalc.regionalMultiplier;
      payload.peakMultiplier = liveCalc.peakMultiplier;
      payload.peakReason = liveCalc.peakReason;
      payload.vehicleLabel = liveCalc.vehicleLabel;
      payload.vanSize = liveCalc.vanSizeSlug;
      payload.helpers = liveCalc.helpersSlug;
      payload.isCustomQuote = false;
      payload.circuitBreakerReasons = null;
      if (lead.paymentStatus === "CUSTOM_PENDING") {
        payload.paymentStatus = "UNPAID";
      }
    } else if (activePriceMode === "custom") {
      const parsed = Number(customPriceInput);
      if (Number.isFinite(parsed) && parsed >= 50) {
        const rounded = Math.round(parsed * 100) / 100;
        const deposit = Math.round(rounded * rate * 100) / 100;
        const balance = Math.round((rounded - deposit) * 100) / 100;
        payload.totalQuoteGbp = rounded;
        payload.estimatedMinGbp = Math.round(rounded);
        payload.estimatedMaxGbp = Math.round(rounded);
        payload.depositDueGbp = deposit;
        payload.balanceDueGbp = balance;
        payload.depositRate = rate;
        payload.isCustomQuote = true;
        if (lead.paymentStatus === "CUSTOM_PENDING") {
          payload.paymentStatus = "UNPAID";
        }
      }
    }

    const manualVanOpt =
      vanOption !== "auto"
        ? DISPATCH_VAN_OPTIONS.find((opt) => opt.id === vanOption)
        : undefined;
    const prevManualOptId = resolveDispatchVanOptionId(lead.vanSize);

    if (manualVanOpt && manualVanOpt.vehicleLabel) {
      payload.vanSize = manualVanOpt.id;
      payload.vehicleLabel =
        derivedExtraVans > 0 &&
        moveType !== "4bed-plus" &&
        moveType !== "commercial"
          ? liveCalc.vehicleLabel
          : manualVanOpt.vehicleLabel;
      payload.helpers = liveCalc.helpersSlug;
    } else if (
      prevManualOptId !== "auto" ||
      moveType !== lead.moveType ||
      activePriceMode === "recalculate"
    ) {
      payload.vehicleLabel =
        moveType === "4bed-plus" || moveType === "commercial"
          ? "Custom Multi-Van / 7.5t+ Lorry"
          : liveCalc.vehicleLabel;
      payload.vanSize =
        moveType === "4bed-plus" || moveType === "commercial"
          ? "multi-van"
          : liveCalc.vanSizeSlug;
      payload.helpers = liveCalc.helpersSlug;
    }

    return payload;
  }

  async function persistLeadChanges(
    checklistOverride?: MoveChecklistItem[],
    customMessage?: string,
    modeOverride?: PriceMode
  ): Promise<{ ok: boolean; savedPrice: number | null }> {
    if (!lead) return { ok: false, savedPrice: null };

    if (vanStatus.isOverloaded) {
      setFeedback(
        `Cannot save overloaded van: ${vanStatus.vol} m³ will not fit in ${vanStatus.vanSummary} (max ${vanStatus.capacityM3} m³). Please remove excess items or click Upgrade Van Size first.`
      );
      return { ok: false, savedPrice: null };
    }

    if (
      (modeOverride ?? priceMode) === "custom" &&
      (!Number.isFinite(Number(customPriceInput)) || Number(customPriceInput) < 50)
    ) {
      setFeedback("Please enter a valid custom price of at least £50.");
      return { ok: false, savedPrice: null };
    }

    setSavingMeta(true);
    setFeedback("");
    try {
      const payload = buildFullLeadPayload(checklistOverride, modeOverride);
      const res = await fetch(`/api/admin/leads/${lead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as { error?: string };
        setFeedback(errJson.error || "Could not save changes.");
        return { ok: false, savedPrice: null };
      }

      const savedPrice =
        typeof payload.totalQuoteGbp === "number"
          ? payload.totalQuoteGbp
          : getLeadDisplayValueGbp(lead);
      setPriceMode("keep");
      await onLeadUpdated();
      setFeedback(customMessage || "All job details saved.");
      return { ok: true, savedPrice };
    } finally {
      setSavingMeta(false);
    }
  }

  async function handleSaveAndOpenQuoteEmail() {
    if (!lead) return;
    const { ok, savedPrice } = await persistLeadChanges(
      undefined,
      "Job updated! Review your quote email below and click Send Email to Customer."
    );
    if (!ok) return;

    const updatedQuoteText =
      savedPrice !== null ? `£${savedPrice.toFixed(2)}` : "as discussed";
    const rate =
      liveCalc.commissionRate > 0 ? liveCalc.commissionRate : lead.depositRate || 0.2;
    const dep =
      savedPrice !== null
        ? `£${(Math.round(savedPrice * rate * 100) / 100).toFixed(2)}`
        : "TBC";
    const bal =
      savedPrice !== null
        ? `£${(
            Math.round((savedPrice - Math.round(savedPrice * rate * 100) / 100) * 100) /
            100
          ).toFixed(2)}`
        : "TBC";

    setSubject(
      `Updated Removal Quote — ${lead.referenceCode} (${fromPostcode || lead.fromPostcode} → ${toPostcode || lead.toPostcode})`
    );
    setBodyText(
      `Hi ${(fullName || lead.fullName).split(/\s+/)[0] || "there"},\n\nThank you for updating us on your move (${lead.referenceCode}) for ${moveDate || lead.moveDate || "TBC"}.\n\nYour updated fixed quote summary:\n• Total Fixed Price: ${updatedQuoteText}\n• Deposit to Book Slot: ${dep}\n• Remaining Move-Day Balance: ${bal}\n• Crew & Van: ${liveCalc.vehicleLabel}\n\nIf you would like to go ahead and lock in this date, use the secure deposit payment button below or reply directly to this email.\n\nWarm regards,\nVectoremovals Team`
    );
    setIncludePaymentLink("deposit");
    setMarkAsQuoted(true);
    setActiveTab("messages");
  }

  function handleSelectTemplate(slug: string) {
    setSelectedSlug(slug);
    if (!lead) return;
    const tpl = templates.find((t) => t.slug === slug);
    if (tpl) {
      setSubject(applyTemplatePlaceholders(tpl.subject, lead));
      setBodyText(applyTemplatePlaceholders(tpl.bodyText, lead));
    }
  }

  async function handleSendLeadEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!lead) return;
    if (!email.trim()) {
      setFeedback("Please add the customer's email address in Job & Price first.");
      return;
    }

    setSendingEmail(true);
    setFeedback("");
    try {
      const res = await fetch(`/api/admin/leads/${lead.id}/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          bodyText,
          templateSlug: selectedSlug || "direct-admin-email",
          includePaymentLink,
          markAsQuoted,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        emailLog?: EmailLogRecord;
        paymentLinkUrl?: string | null;
      };
      if (!res.ok || !json.ok) {
        setFeedback(json.error || "Could not send the email.");
      } else {
        await onLeadUpdated();
        const statusNote =
          json.emailLog?.status === "LOGGED_DEV"
            ? "Saved in Local Test Mode (live emails are not sent from local dev)."
            : "Email sent to customer and saved to conversation history.";
        setFeedback(
          json.paymentLinkUrl ? `${statusNote} Online payment link attached.` : statusNote
        );
      }
    } finally {
      setSendingEmail(false);
    }
  }

  async function handleSaveReplyOrNote(e: React.FormEvent) {
    e.preventDefault();
    if (!lead || !replyMessage.trim()) return;
    setSavingReply(true);
    setFeedback("");
    try {
      const res = await fetch(`/api/admin/leads/${lead.id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          direction: replyDirection,
          channel: replyChannel,
          message: replyMessage.trim(),
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setFeedback(json.error || "Could not save reply or note.");
      } else {
        setReplyMessage("");
        await onLeadUpdated();
        setFeedback(
          replyDirection === "INBOUND"
            ? "Customer reply saved to timeline."
            : "Call / WhatsApp note saved to timeline."
        );
      }
    } finally {
      setSavingReply(false);
    }
  }

  async function handlePaymentAction(
    action:
      | "MARK_DEPOSIT_BACS"
      | "MARK_BALANCE_PAID"
      | "CAPTURE_STRIPE_HOLD"
      | "RELEASE_STRIPE_HOLD"
      | "REFUND_STRIPE_DEPOSIT",
    paymentMethod?: "STRIPE" | "BACS" | "CASH" | "CARD_ON_DAY"
  ) {
    if (!lead) return;
    if (
      action === "RELEASE_STRIPE_HOLD" &&
      !window.confirm("Release the customer's held card without charging them?")
    ) {
      return;
    }

    setPaymentBusy(true);
    setFeedback("");
    try {
      const res = await fetch(`/api/admin/leads/${lead.id}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          paymentMethod,
          sendReceipt: sendPayReceipt,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        message?: string;
        error?: string;
      };
      if (res.ok && json.ok) {
        setConfirmRefundOpen(false);
        await onLeadUpdated();
        setFeedback(json.message || "Payment status updated.");
      } else {
        setFeedback(json.error || "Could not update payment status.");
      }
    } finally {
      setPaymentBusy(false);
    }
  }

  async function handleCopyPaymentLink(linkType: "deposit" | "balance") {
    if (!lead) return;
    setPaymentBusy(true);
    setFeedback("");
    try {
      const res = await fetch(`/api/admin/leads/${lead.id}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "GENERATE_PAYMENT_LINK",
          linkType,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        paymentLinkUrl?: string;
        message?: string;
        error?: string;
      };
      if (res.ok && json.ok && json.paymentLinkUrl) {
        await navigator.clipboard.writeText(json.paymentLinkUrl);
        setCopiedPayLinkType(linkType);
        setTimeout(() => setCopiedPayLinkType(null), 3000);
        setFeedback(
          `${json.message || "Payment link ready."} Copied to clipboard for WhatsApp/SMS.`
        );
      } else {
        setFeedback(json.error || "Could not generate payment link.");
      }
    } finally {
      setPaymentBusy(false);
    }
  }

  function adjustCatalogQty(itemId: string, delta: number) {
    const cat = INVENTORY_CATALOG_BY_ID[itemId];
    if (delta > 0 && enforceVanLimit && vanStatus.capacityM3 !== null && cat) {
      const projectedVol =
        Math.round((inventoryMetrics.totalVolumeM3 + cat.volumeM3 * delta) * 100) /
        100;
      if (projectedVol > vanStatus.capacityM3) {
        const maxAddable = Math.max(
          0,
          Math.floor(
            (vanStatus.capacityM3 - inventoryMetrics.totalVolumeM3 + 1e-6) /
              cat.volumeM3
          )
        );
        setCapacityAlert(
          `Cannot add ${cat.name} — ${projectedVol.toFixed(1)} m³ exceeds the ${vanStatus.capacityM3} m³ limit for ${vanStatus.vanSummary}. ${
            maxAddable > 0
              ? `Only ${maxAddable} more can fit.`
              : "This van is full."
          } Upgrade the van size above or switch to Multi-Van Custom Quote.`
        );
        return;
      }
    }

    setCapacityAlert("");
    setInventoryModified(true);
    setInventory((prev) => {
      const currentQty = prev[itemId]?.qty ?? 0;
      const nextQty = Math.max(0, currentQty + delta);
      if (nextQty === 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: { itemId, qty: nextQty } };
    });
  }

  function setCatalogQty(itemId: string, rawQty: number) {
    const targetQty = Math.max(0, Math.min(500, Math.floor(rawQty) || 0));
    const currentQty = inventory[itemId]?.qty ?? 0;
    if (targetQty === currentQty) return;

    const cat = INVENTORY_CATALOG_BY_ID[itemId];
    if (
      targetQty > currentQty &&
      enforceVanLimit &&
      vanStatus.capacityM3 !== null &&
      cat
    ) {
      const addedQty = targetQty - currentQty;
      const projectedVol =
        Math.round(
          (inventoryMetrics.totalVolumeM3 + cat.volumeM3 * addedQty) * 100
        ) / 100;
      if (projectedVol > vanStatus.capacityM3) {
        const maxTotalForItem =
          currentQty +
          Math.max(
            0,
            Math.floor(
              (vanStatus.capacityM3 - inventoryMetrics.totalVolumeM3 + 1e-6) /
                cat.volumeM3
            )
          );
        setCapacityAlert(
          `Cannot set ${cat.name} to ${targetQty} — ${projectedVol.toFixed(1)} m³ exceeds the ${vanStatus.capacityM3} m³ limit for ${vanStatus.vanSummary}. Up to ${maxTotalForItem} total can fit in this van. Upgrade the van size above or switch to Multi-Van Custom Quote.`
        );
        return;
      }
    }

    setCapacityAlert("");
    setInventoryModified(true);
    setInventory((prev) => {
      if (targetQty === 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: { itemId, qty: targetQty } };
    });
  }

  function handleAddCustomItem() {
    const name = newCustomName.trim();
    if (!name) return;
    const qty = Math.max(1, Number(newCustomQty) || 1);
    const side = Math.max(15, Number(newCustomSideCm) || 80);
    const addedVol =
      Math.round(((side * side * side) / 1_000_000) * qty * 100) / 100;
    if (
      enforceVanLimit &&
      vanStatus.capacityM3 !== null &&
      inventoryMetrics.totalVolumeM3 + addedVol > vanStatus.capacityM3
    ) {
      setCapacityAlert(
        `Cannot add ${qty}× ${name} (+${addedVol.toFixed(2)} m³) — would push the load to ${(
          inventoryMetrics.totalVolumeM3 + addedVol
        ).toFixed(1)} m³, which exceeds the ${vanStatus.capacityM3} m³ limit for ${vanStatus.vanSummary}. Upgrade the van size above or reduce other items.`
      );
      return;
    }

    setCapacityAlert("");
    setInventoryModified(true);
    setCustomItems((prev) => [
      ...prev,
      {
        id: `custom_${Date.now()}`,
        name,
        qty,
        lengthCm: side,
        widthCm: side,
        heightCm: side,
        weightKg: 25,
      },
    ]);
    setNewCustomName("");
    setNewCustomQty("1");
  }

  function handleToggleChecklistItem(itemId: string) {
    const next = checklist.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    setChecklist(next);
    void persistLeadChanges(next, "Move-Day Checklist saved.");
  }

  function handleAddChecklistItem() {
    const label = newChecklistLabel.trim();
    if (!label) return;
    const next: MoveChecklistItem[] = [
      ...checklist,
      { id: `chk_${Date.now()}`, label, done: false },
    ];
    setChecklist(next);
    setNewChecklistLabel("");
    void persistLeadChanges(next, "Checklist item added.");
  }

  function handleDeleteChecklistItem(itemId: string) {
    const next = checklist.filter((item) => item.id !== itemId);
    setChecklist(next);
    void persistLeadChanges(next, "Checklist item removed.");
  }

  function handleResetChecklistDefaults() {
    const next = defaultChecklistLabels.map((label, idx) => ({
      id: `default_${idx + 1}_${Date.now()}`,
      label,
      done: false,
    }));
    setChecklist(next);
    void persistLeadChanges(next, "Checklist reset to defaults.");
  }

  const leadLogs = lead
    ? emailLogs.filter(
        (l) => l.leadId === lead.id || l.referenceCode === lead.referenceCode
      )
    : [];
  const savedPrice = lead ? getLeadDisplayValueGbp(lead) : null;
  const payBadge = lead
    ? formatPaymentBadge(lead.paymentStatus)
    : { label: "Not Paid Yet", variant: "slate" as const };
  const depositPct = lead?.depositRate ? Math.round(lead.depositRate * 100) : 18;
  const doneChecklistCount = checklist.filter((c) => c.done).length;

  const whatsappTemplates = lead
    ? [
        {
          label: "Ask for Photos / Video",
          text: `Hi ${fullName || lead.fullName}, thanks for your Vectoremovals enquiry ${lead.referenceCode} (${fromPostcode || lead.fromPostcode} to ${toPostcode || lead.toPostcode}). Could you send 2–3 quick photos or a short video of your rooms here so we can double-check everything?`,
        },
        {
          label: "Follow Up on Quote",
          text: `Hi ${fullName || lead.fullName}, just checking in on your quote ${lead.referenceCode}${
            savedPrice ? ` (£${savedPrice.toFixed(2)} fixed)` : ""
          } for ${moveDate || lead.moveDate}. Let us know if you'd like to reserve this moving date!`,
        },
        {
          label: "48h Crew ETA & Balance",
          text: `Hi ${fullName || lead.fullName}, your Vectoremovals crew (${lead.referenceCode}) is confirmed for ${moveDate || lead.moveDate} (${preferredTime || lead.preferredTime}). We'll call 20 mins before arrival. Remaining balance: ${
            lead.balanceDueGbp !== null ? `£${lead.balanceDueGbp.toFixed(2)}` : "as agreed"
          }.`,
        },
        {
          label: "Ask for Google Review",
          text: `Hi ${fullName || lead.fullName}, hope everything went smoothly on your move (${lead.referenceCode})! If our crew looked after you well, we'd really appreciate a quick 30-second Google review.`,
        },
      ]
    : [];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, unknown>)}
      className="w-full max-w-5xl rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl text-slate-900"
    >
      {lead && (
        <div className="max-h-[90vh] flex flex-col">
          {/* Header */}
          <div className="bg-brand-purple text-white px-5 sm:px-6 py-4 shrink-0 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-brand-orange px-2 py-0.5 text-xs font-bold">
                    {lead.referenceCode}
                  </span>
                  <Badge variant="slate">{formatStageLabel(status)}</Badge>
                  <Badge variant={payBadge.variant}>{payBadge.label}</Badge>
                  {lead.needsClearanceCrossSell && (
                    <Badge variant="orange">+ Clearance Quote Needed</Badge>
                  )}
                </div>
                <h2
                  id={titleId}
                  className="mt-1.5 font-heading text-lg sm:text-xl font-bold"
                >
                  {fullName || lead.fullName} — {fromPostcode || lead.fromPostcode} →{" "}
                  {toPostcode || lead.toPostcode}
                </h2>
                <p className="text-xs text-slate-300">
                  {moveDate || "Date TBC"} ({preferredTime}) • {vanStatus.vanSummary} •{" "}
                  {savedPrice !== null ? `Saved Quote: ${formatGbp(savedPrice)}` : "Needs Manual Price"}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close customer details"
                onClick={() => dialogRef.current?.close()}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 4 Plain-English Tabs */}
            <div className="flex flex-wrap gap-1.5 border-t border-white/10 pt-3">
              {[
                { id: "overview" as const, label: "Job & Price" },
                {
                  id: "inventory" as const,
                  label: `Items List (${inventoryMetrics.totalItems || lead.inventoryItemCount})`,
                },
                {
                  id: "messages" as const,
                  label: `Messages & Replies (${leadLogs.length})`,
                },
                { id: "payments" as const, label: "Payments & Print" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                    activeTab === t.id
                      ? "bg-brand-orange text-white"
                      : "bg-white/10 text-slate-200 hover:bg-white/20"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {feedback && (
            <div
              className={`border-b px-6 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 shrink-0 ${
                feedback.startsWith("Cannot") ||
                feedback.startsWith("Could not") ||
                feedback.startsWith("Please")
                  ? "bg-red-50 border-red-200 text-red-900"
                  : "bg-emerald-50 border-emerald-200 text-emerald-900"
              }`}
            >
              <span>{feedback}</span>
              <button
                type="button"
                onClick={() => setFeedback("")}
                className="font-bold opacity-80 hover:opacity-100"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Body */}
          <div className="p-5 sm:p-6 overflow-y-auto flex-1 text-xs space-y-5">
            {/* TAB 1: JOB & PRICE EDITOR */}
            {activeTab === "overview" && (
              <div className="space-y-5">
                {status === "PRICE_CHECKED" && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-amber-950">
                    <div className="space-y-0.5">
                      <p className="font-bold text-xs sm:text-sm">
                        Price Checked (Missed Lead) — Customer saw{" "}
                        {savedPrice !== null ? formatGbp(savedPrice) : "instant prices"} on /quote
                      </p>
                      <p className="text-[11px] text-amber-900">
                        They entered their contact details to unlock prices before finishing checkout — ideal for a quick WhatsApp or call follow-up.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={getCustomerWhatsAppUrl(
                          phone || lead.phone,
                          `Hi ${(fullName || lead.fullName).split(/\s+/)[0]}, saw you checked your move quote (${lead.referenceCode}) from ${fromPostcode || lead.fromPostcode} to ${toPostcode || lead.toPostcode}. Would you like us to hold that slot for you?`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-whatsapp px-3 py-1.5 text-xs font-bold text-white hover:bg-whatsapp-hover transition"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>WhatsApp Follow-Up</span>
                      </a>
                      <a
                        href={`tel:${phone || lead.phone}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-brand-purple hover:bg-amber-100 transition"
                      >
                        <Phone className="h-3.5 w-3.5 text-brand-orange" />
                        <span>Call</span>
                      </a>
                    </div>
                  </div>
                )}

                {(vanStatus.isOverloaded || vanStatus.isNearFull) && (
                  <div
                    className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${
                      vanStatus.isOverloaded
                        ? "border-red-300 bg-red-50 text-red-900"
                        : "border-amber-300 bg-amber-50 text-amber-900"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle
                        className={`h-4 w-4 shrink-0 mt-0.5 ${
                          vanStatus.isOverloaded ? "text-red-600" : "text-amber-600"
                        }`}
                      />
                      <div>
                        <p className="font-bold">
                          {vanStatus.isOverloaded
                            ? `Van Overloaded: ${vanStatus.vol} m³ exceeds ${vanStatus.vanSummary} (max ${vanStatus.capacityM3} m³) by +${vanStatus.overByM3} m³`
                            : `Van Nearly Full: ${vanStatus.vol} m³ of ${vanStatus.capacityM3} m³ used (${vanStatus.fillPercent}% full — only ${vanStatus.remainingM3} m³ left)`}
                        </p>
                        <p className="text-[11px] opacity-90">
                          {vanStatus.isOverloaded
                            ? `This load will not fit on Move Day (needs ~${vanStatus.recommendedLutonVans} Luton Vans). Upgrade the van size or remove items before saving.`
                            : "Careful adding more bulky furniture or boxes — consider upgrading the van size if more items arrive."}
                        </p>
                      </div>
                    </div>
                    {(vanStatus.suggestedVanOption ||
                      vanStatus.suggestedUpgrade ||
                      nextUpgrade) && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          if (vanStatus.suggestedVanOption) {
                            handleSelectVanOption(vanStatus.suggestedVanOption.id);
                          } else {
                            handleUpgradeVanSize(
                              (vanStatus.suggestedUpgrade || nextUpgrade)!.moveType
                            );
                          }
                        }}
                      >
                        <Truck className="h-3.5 w-3.5" />
                        <span>
                          {vanStatus.suggestedVanOption
                            ? vanStatus.suggestedVanOption.label
                            : (vanStatus.suggestedUpgrade || nextUpgrade)!.label}
                        </span>
                      </Button>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Left: Customer, Route, House Size & Extras Editor */}
                  <div className="lg:col-span-7 space-y-4">
                    {/* Customer & Move Date */}
                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                      <p className="font-heading font-bold uppercase tracking-wider text-brand-purple">
                        Customer Contact &amp; Move Date
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Customer Name
                          </label>
                          <Input
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Phone Number
                          </label>
                          <Input
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Email Address
                          </label>
                          <Input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Optional if phone quote"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Moving Date
                          </label>
                          <Input
                            type="date"
                            value={moveDate}
                            onChange={(e) => setMoveDate(e.target.value)}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="mb-1 block font-semibold text-slate-600">
                            Arrival Window
                          </label>
                          <Select
                            value={preferredTime}
                            onChange={(e) => setPreferredTime(e.target.value)}
                          >
                            <option value="Morning (8am – 12pm)">Morning (8am – 12pm)</option>
                            <option value="Afternoon (12pm – 4pm)">Afternoon (12pm – 4pm)</option>
                            <option value="Flexible All Day">Flexible All Day</option>
                          </Select>
                        </div>
                      </div>
                    </div>

                    {/* Addresses, Postcodes & Distance */}
                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-heading font-bold uppercase tracking-wider text-brand-purple">
                          Pickup &amp; Delivery Route
                        </p>
                        <button
                          type="button"
                          disabled={calcMilesBusy}
                          onClick={() => void handleCalculateMiles()}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-brand-purple hover:bg-slate-200 disabled:opacity-50"
                        >
                          {calcMilesBusy ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Route className="h-3 w-3" />
                          )}
                          <span>Look Up Miles from Postcodes</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div className="sm:col-span-2">
                          <label className="mb-1 block font-semibold text-slate-600">
                            Pickup Street Address
                          </label>
                          <Input
                            value={fromAddress}
                            onChange={(e) => setFromAddress(e.target.value)}
                            placeholder="Street name / flat number"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Pickup Postcode
                          </label>
                          <Input
                            value={fromPostcode}
                            onChange={(e) => setFromPostcode(e.target.value.toUpperCase())}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="mb-1 block font-semibold text-slate-600">
                            Delivery Street Address
                          </label>
                          <Input
                            value={toAddress}
                            onChange={(e) => setToAddress(e.target.value)}
                            placeholder="Street name / flat number"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Delivery Postcode
                          </label>
                          <Input
                            value={toPostcode}
                            onChange={(e) => setToPostcode(e.target.value.toUpperCase())}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Driving Miles
                          </label>
                          <Input
                            type="number"
                            min={0}
                            step="1"
                            value={distanceInput}
                            onChange={(e) => setDistanceInput(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Pickup Property Label
                          </label>
                          <Input
                            value={pickupPropertyType}
                            onChange={(e) => setPickupPropertyType(e.target.value)}
                            placeholder="e.g. 2 Bed Flat"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Delivery Property Label
                          </label>
                          <Input
                            value={dropoffPropertyType}
                            onChange={(e) => setDropoffPropertyType(e.target.value)}
                            placeholder="e.g. 3 Bed House"
                          />
                        </div>
                      </div>
                    </div>

                    {/* House Size, Stairs, Parking & Extras */}
                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                      <p className="font-heading font-bold uppercase tracking-wider text-brand-purple">
                        Property Size, Stairs &amp; Extra Services
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Home / Move Size
                          </label>
                          <Select
                            value={moveType}
                            onChange={(e) => setMoveType(e.target.value as PropertySizeId)}
                          >
                            <option value="studio-1bed">Studio / 1-Bed Flat</option>
                            <option value="2bed">2-Bed Flat / House</option>
                            <option value="3bed">3-Bed House</option>
                            <option value="4bed-plus">4+ Bed House (Custom Quote)</option>
                            <option value="commercial">Office / Commercial (Custom)</option>
                          </Select>
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Pickup Stairs / Lift
                          </label>
                          <Select
                            value={fromFloor}
                            onChange={(e) => setFromFloor(e.target.value as AccessLevelId)}
                          >
                            {ACCESS_LEVEL_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Delivery Stairs / Lift
                          </label>
                          <Select
                            value={toFloor}
                            onChange={(e) => setToFloor(e.target.value as AccessLevelId)}
                          >
                            {ACCESS_LEVEL_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Packing Service Tier
                          </label>
                          <Select
                            value={packageTier}
                            onChange={(e) =>
                              setPackageTier(
                                e.target.value as "standard" | "plus" | "premium"
                              )
                            }
                          >
                            <option value="standard">Standard Removal</option>
                            {packageTier === "plus" && (
                              <option value="plus">Fragile Plus (Legacy)</option>
                            )}
                            <option value="premium">Full Pack &amp; Move</option>
                          </Select>
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Vans Going (+£200 / extra van)
                          </label>
                          <Select
                            value={vanOption}
                            onChange={(e) =>
                              handleSelectVanOption(e.target.value as DispatchVanOptionId)
                            }
                          >
                            {DISPATCH_VAN_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Dismantle Items (£35 each)
                          </label>
                          <Input
                            type="number"
                            min={0}
                            max={15}
                            value={dismantleCount}
                            onChange={(e) =>
                              setDismantleCount(
                                Math.max(0, Math.min(15, Number(e.target.value) || 0))
                              )
                            }
                          />
                        </div>
                        <div className="flex items-end sm:col-span-3">
                          <button
                            type="button"
                            onClick={() => setActiveTab("inventory")}
                            className="w-full rounded-xl border border-brand-purple/25 bg-brand-purple/5 px-3 py-2 font-semibold text-brand-purple hover:bg-brand-purple/10"
                          >
                            Edit Items List ({inventoryMetrics.totalItems || lead.inventoryItemCount} items •{" "}
                            {effectiveVolumeForCalc ?? "Auto"} m³) →
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px] font-medium text-slate-700">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={pickupLongCarry}
                            onChange={(e) => setPickupLongCarry(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 text-brand-orange"
                          />
                          <span>Pickup van parks over 30m away (+£50)</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={dropoffLongCarry}
                            onChange={(e) => setDropoffLongCarry(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 text-brand-orange"
                          />
                          <span>Delivery van parks over 30m away (+£50)</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={hasSpecialtyItems}
                            onChange={(e) => setHasSpecialtyItems(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 text-brand-orange"
                          />
                          <span>Heavy / fragile items (piano, safe, marble)</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={hasOverloadSpaces}
                            onChange={(e) => setHasOverloadSpaces(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 text-brand-orange"
                          />
                          <span>Extra loft, garage, shed or storage items</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer sm:col-span-2">
                          <input
                            type="checkbox"
                            checked={needsClearanceCrossSell}
                            onChange={(e) => setNeedsClearanceCrossSell(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 text-brand-orange"
                          />
                          <span>Customer also asked for rubbish / furniture clearance quote</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Right: Live Price Re-Quoter + Stage & Crew + Move-Day Checklist */}
                  <div className="lg:col-span-5 space-y-4">
                    {/* Live Price Re-Quoter */}
                    <div className="rounded-xl border-2 border-brand-orange/35 bg-amber-50/40 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-heading font-bold uppercase tracking-wider text-brand-purple inline-flex items-center gap-1.5">
                          <Calculator className="h-4 w-4 text-brand-orange" />
                          <span>Price &amp; Re-Quote Calculator</span>
                        </p>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {liveCalc.vehicleLabel}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                          <p className="text-[10px] font-bold uppercase text-slate-400">
                            Current Saved Price
                          </p>
                          <p className="mt-0.5 font-heading text-lg font-extrabold text-brand-purple">
                            {savedPrice !== null ? formatGbp(savedPrice) : "Needs Price"}
                          </p>
                        </div>
                        <div className="rounded-lg border border-brand-orange/30 bg-white p-2.5">
                          <p className="text-[10px] font-bold uppercase text-brand-orange">
                            Calculated from Details
                          </p>
                          <p className="mt-0.5 font-heading text-lg font-extrabold text-slate-900">
                            {liveCalc.isCircuitBreaker
                              ? "Manual Price Needed"
                              : formatGbp(liveCalc.totalQuote)}
                          </p>
                        </div>
                      </div>

                      {!liveCalc.isCircuitBreaker && (
                        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-600 space-y-1">
                          <div className="flex justify-between">
                            <span>
                              {liveCalc.pricingMode === "manual" &&
                              liveCalc.minimumFloorAdjustment > 0
                                ? "Small Move Base (Min £250)"
                                : `${PRICING_TIERS[liveCalc.effectiveTierId].label} Base`}
                            </span>
                            <span className="font-semibold text-slate-800">
                              {formatGbp(
                                liveCalc.pricingMode === "manual" &&
                                  liveCalc.minimumFloorAdjustment > 0
                                  ? liveCalc.step1Total
                                  : liveCalc.baseRate
                              )}
                            </span>
                          </div>
                          {!(
                            liveCalc.pricingMode === "manual" &&
                            liveCalc.minimumFloorAdjustment > 0
                          ) &&
                            liveCalc.extraBulkyFee > 0 && (
                              <div className="flex justify-between">
                                <span>
                                  {liveCalc.pricingMode === "manual"
                                    ? `Large Items (${liveCalc.extraBulkyCount})`
                                    : `Extra Large Items (${liveCalc.extraBulkyCount})`}
                                </span>
                                <span className="font-semibold text-slate-800">
                                  {formatGbp(liveCalc.extraBulkyFee)}
                                </span>
                              </div>
                            )}
                          {!(
                            liveCalc.pricingMode === "manual" &&
                            liveCalc.minimumFloorAdjustment > 0
                          ) &&
                            liveCalc.boxesAndSmallFee > 0 && (
                              <div className="flex justify-between">
                                <span>Boxes &amp; Small Items</span>
                                <span className="font-semibold text-slate-800">
                                  {formatGbp(liveCalc.boxesAndSmallFee)}
                                </span>
                              </div>
                            )}
                          {liveCalc.extraVanFee > 0 && (
                            <div className="flex justify-between text-emerald-800 font-semibold">
                              <span>Extra Van &amp; Mover (×{liveCalc.extraVans})</span>
                              <span>{formatGbp(liveCalc.extraVanFee)}</span>
                            </div>
                          )}
                          {liveCalc.distanceFee > 0 && (
                            <div className="flex justify-between">
                              <span>Driving Distance ({distanceInput || 0} mi)</span>
                              <span className="font-semibold text-slate-800">
                                {formatGbp(liveCalc.distanceFee)}
                              </span>
                            </div>
                          )}
                          {liveCalc.accessSurchargesTotal > 0 && (
                            <div className="flex justify-between">
                              <span>Stairs &amp; Long Carry</span>
                              <span className="font-semibold text-slate-800">
                                {formatGbp(liveCalc.accessSurchargesTotal)}
                              </span>
                            </div>
                          )}
                          {liveCalc.extrasTotal > 0 && (
                            <div className="flex justify-between">
                              <span>Packing &amp; Dismantling</span>
                              <span className="font-semibold text-slate-800">
                                {formatGbp(liveCalc.extrasTotal)}
                              </span>
                            </div>
                          )}
                          {(liveCalc.regionalAdjustment > 0 ||
                            liveCalc.peakAdjustment > 0) && (
                            <div className="flex justify-between">
                              <span>Region / Peak Uplift</span>
                              <span className="font-semibold text-slate-800">
                                +
                                {formatGbp(
                                  liveCalc.regionalAdjustment + liveCalc.peakAdjustment
                                )}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {liveCalc.isCircuitBreaker && (
                        <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-900 flex items-start gap-2">
                          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                          <span>
                            Too large or special for auto-pricing (
                            {liveCalc.circuitBreakerReasons.join(" • ")}). Choose{" "}
                            <strong>Enter a custom agreed price</strong> below.
                          </span>
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <p className="font-semibold text-slate-700">
                          What price should be saved?
                        </p>
                        <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                          <input
                            type="radio"
                            name="priceMode"
                            checked={priceMode === "keep"}
                            onChange={() => setPriceMode("keep")}
                          />
                          <span>
                            Keep current saved price (
                            {savedPrice !== null ? formatGbp(savedPrice) : "Manual TBC"})
                          </span>
                        </label>
                        <label
                          className={`flex items-center gap-2 ${
                            liveCalc.isCircuitBreaker
                              ? "opacity-50 cursor-not-allowed text-slate-400"
                              : "cursor-pointer text-slate-800 font-semibold"
                          }`}
                        >
                          <input
                            type="radio"
                            name="priceMode"
                            disabled={liveCalc.isCircuitBreaker}
                            checked={priceMode === "recalculate"}
                            onChange={() => setPriceMode("recalculate")}
                          />
                          <span>
                            Update to new calculated price (
                            {liveCalc.isCircuitBreaker
                              ? "Unavailable"
                              : formatGbp(liveCalc.totalQuote)}
                            )
                          </span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer text-slate-800 font-semibold">
                          <input
                            type="radio"
                            name="priceMode"
                            checked={priceMode === "custom"}
                            onChange={() => setPriceMode("custom")}
                          />
                          <span>Enter a custom / agreed price</span>
                        </label>
                        {priceMode === "custom" && (
                          <div className="pl-5 pt-1">
                            <Input
                              type="number"
                              min={50}
                              step="0.01"
                              value={customPriceInput}
                              onChange={(e) => setCustomPriceInput(e.target.value)}
                              placeholder="Agreed total in £ (e.g. 895)"
                            />
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        <Button
                          type="button"
                          disabled={savingMeta}
                          onClick={() => void persistLeadChanges()}
                          className="w-full"
                        >
                          {savingMeta ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Save className="h-3.5 w-3.5" />
                          )}
                          <span>Save Changes</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={savingMeta}
                          onClick={() => void handleSaveAndOpenQuoteEmail()}
                          className="w-full border-brand-purple/30 text-brand-purple"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          <span>Save &amp; Email Customer</span>
                        </Button>
                      </div>
                    </div>

                    {/* Job Stage & Crew */}
                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                      <p className="font-heading font-bold uppercase tracking-wider text-brand-purple">
                        Job Stage &amp; Assigned Crew
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Job Stage
                          </label>
                          <Select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                          >
                            {PIPELINE_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {formatStageLabel(s)}
                              </option>
                            ))}
                          </Select>
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Follow-Up Reminder Date
                          </label>
                          <Input
                            type="date"
                            value={followUpDate}
                            onChange={(e) => setFollowUpDate(e.target.value)}
                          />
                        </div>
                        {status === "LOST" && (
                          <div className="col-span-2">
                            <label className="mb-1 block font-semibold text-red-700">
                              Why Did Customer Not Book?
                            </label>
                            <Select
                              value={lostReason}
                              onChange={(e) => setLostReason(e.target.value)}
                            >
                              <option value="">Choose a reason…</option>
                              {LOST_REASONS.map((reason) => (
                                <option key={reason} value={reason}>
                                  {reason}
                                </option>
                              ))}
                            </Select>
                          </div>
                        )}
                        <div className="col-span-2">
                          <label className="mb-1 block font-semibold text-slate-600">
                            Number of Vans Going
                          </label>
                          <Select
                            aria-label="Number of Vans Going"
                            value={vanOption}
                            onChange={(e) =>
                              handleSelectVanOption(
                                e.target.value as DispatchVanOptionId
                              )
                            }
                          >
                            {DISPATCH_VAN_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </Select>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            Leave on Auto to follow move size, or pick exact vans needed
                          </p>
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Assigned Driver / Crew
                          </label>
                          <Input
                            value={assignedDriver}
                            onChange={(e) => setAssignedDriver(e.target.value)}
                            placeholder="e.g. Mark + 1 Porter"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Van / Registration
                          </label>
                          <Input
                            value={assignedVan}
                            onChange={(e) => setAssignedVan(e.target.value)}
                            placeholder="e.g. Luton #1 (VO24)"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block font-semibold text-slate-600">
                          Office Notes (Not shown to customer)
                        </label>
                        <Textarea
                          rows={2}
                          value={internalNotes}
                          onChange={(e) => setInternalNotes(e.target.value)}
                          placeholder="Parking details, agreed discounts, key collection, etc."
                        />
                      </div>
                    </div>

                    {/* Move-Day Checklist */}
                    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-heading font-bold uppercase tracking-wider text-brand-purple inline-flex items-center gap-1.5">
                          <CheckSquare className="h-4 w-4 text-brand-orange" />
                          <span>
                            Move-Day Checklist ({doneChecklistCount}/{checklist.length})
                          </span>
                        </p>
                        <button
                          type="button"
                          onClick={handleResetChecklistDefaults}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-brand-purple"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Reset</span>
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        {checklist.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5"
                          >
                            <input
                              type="checkbox"
                              checked={item.done}
                              onChange={() => handleToggleChecklistItem(item.id)}
                              className="h-4 w-4 shrink-0 rounded border-slate-300 text-brand-orange"
                            />
                            <input
                              type="text"
                              value={item.label}
                              onChange={(e) =>
                                setChecklist((prev) =>
                                  prev.map((row) =>
                                    row.id === item.id
                                      ? { ...row, label: e.target.value }
                                      : row
                                  )
                                )
                              }
                              onBlur={() => void persistLeadChanges(checklist)}
                              className={`flex-1 bg-transparent text-xs outline-none ${
                                item.done ? "line-through text-slate-400" : "text-slate-700"
                              }`}
                            />
                            <button
                              type="button"
                              aria-label={`Remove ${item.label}`}
                              onClick={() => handleDeleteChecklistItem(item.id)}
                              className="text-slate-400 hover:text-red-600 p-1"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="flex gap-2 pt-1">
                        <Input
                          value={newChecklistLabel}
                          onChange={(e) => setNewChecklistLabel(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddChecklistItem();
                            }
                          }}
                          placeholder="Add checklist task…"
                          className="h-8 text-xs"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={handleAddChecklistItem}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: EDITABLE ROOM INVENTORY */}
            {activeTab === "inventory" && (
              <div className="space-y-4">
                {/* Van Space & Load Capacity Guardrail Card */}
                <div
                  className={`rounded-xl border-2 p-4 space-y-3 ${
                    vanStatus.isOverloaded
                      ? "border-red-300 bg-red-50/70"
                      : vanStatus.isNearFull
                      ? "border-amber-300 bg-amber-50/60"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="font-heading font-bold text-sm text-brand-purple inline-flex items-center gap-1.5">
                        <Truck className="h-4 w-4 text-brand-orange" />
                        <span>
                          Van Space &amp; Load Capacity — {vanStatus.vanSummary}
                        </span>
                      </p>
                      <p className="text-slate-600">
                        {vanStatus.capacityM3 !== null ? (
                          <>
                            <strong
                              className={
                                vanStatus.isOverloaded
                                  ? "text-red-700"
                                  : vanStatus.isNearFull
                                  ? "text-amber-800"
                                  : "text-emerald-700"
                              }
                            >
                              {vanStatus.isOverloaded
                                ? `OVERLOADED: ${vanStatus.vol} m³ / ${vanStatus.capacityM3} m³ (${vanStatus.fillPercent}%)`
                                : `${vanStatus.vol} m³ / ${vanStatus.capacityM3} m³ (${vanStatus.fillPercent}% full)`}
                            </strong>{" "}
                            •{" "}
                            {vanStatus.isOverloaded ? (
                              <span className="font-bold text-red-700">
                                Over by +{vanStatus.overByM3} m³ (Needs ~
                                {vanStatus.recommendedLutonVans} Lutons)
                              </span>
                            ) : (
                              <span>{vanStatus.remainingM3} m³ space left</span>
                            )}
                          </>
                        ) : (
                          <span>
                            <strong>{vanStatus.vol} m³</strong> loaded •{" "}
                            <strong>Unlimited Multi-Van / Custom Fleet</strong> (~
                            {vanStatus.recommendedLutonVans} Lutons recommended)
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1.5">
                        <label
                          htmlFor="items-vans-going"
                          className="font-bold text-slate-700 whitespace-nowrap"
                        >
                          Vans Going:
                        </label>
                        <Select
                          id="items-vans-going"
                          value={vanOption}
                          onChange={(e) =>
                            handleSelectVanOption(
                              e.target.value as DispatchVanOptionId
                            )
                          }
                          className="h-8 py-1 text-xs min-w-[205px]"
                        >
                          {DISPATCH_VAN_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </Select>
                      </div>

                      <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={enforceVanLimit}
                          onChange={(e) => {
                            setEnforceVanLimit(e.target.checked);
                            setCapacityAlert("");
                          }}
                          className="h-4 w-4 rounded border-slate-300 text-brand-orange"
                        />
                        <span>Block adding items past van limit</span>
                      </label>
                    </div>
                  </div>

                  {vanStatus.capacityM3 !== null && (
                    <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          vanStatus.isOverloaded
                            ? "bg-red-600"
                            : vanStatus.isNearFull
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                        }`}
                        style={{
                          width: `${Math.min(100, vanStatus.fillPercent ?? 0)}%`,
                        }}
                      />
                    </div>
                  )}

                  {(capacityAlert || vanStatus.isOverloaded || vanStatus.isNearFull) && (
                    <div
                      className={`rounded-lg border px-3 py-2.5 flex flex-wrap items-center justify-between gap-2.5 ${
                        capacityAlert || vanStatus.isOverloaded
                          ? "border-red-300 bg-red-50 text-red-900"
                          : "border-amber-300 bg-amber-50 text-amber-900"
                      }`}
                    >
                      <div className="flex items-start gap-2 max-w-2xl">
                        <AlertTriangle
                          className={`h-4 w-4 shrink-0 mt-0.5 ${
                            capacityAlert || vanStatus.isOverloaded
                              ? "text-red-600"
                              : "text-amber-600"
                          }`}
                        />
                        <span className="font-semibold">
                          {capacityAlert ||
                            (vanStatus.isOverloaded
                              ? `This load (${vanStatus.vol} m³) is too big for ${vanStatus.vanSummary} (max ${vanStatus.capacityM3} m³). Upgrade the van size or remove items before saving.`
                              : `This van is ${vanStatus.fillPercent}% full — only ${vanStatus.remainingM3} m³ left before overload.`)}
                        </span>
                      </div>
                      {(vanStatus.suggestedVanOption ||
                        nextManualVanUpgrade ||
                        vanStatus.suggestedUpgrade ||
                        nextUpgrade) && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            const manualNext =
                              vanStatus.suggestedVanOption || nextManualVanUpgrade;
                            if (manualNext) {
                              handleSelectVanOption(manualNext.id);
                            } else {
                              handleUpgradeVanSize(
                                (vanStatus.suggestedUpgrade || nextUpgrade)!.moveType
                              );
                            }
                          }}
                        >
                          <Truck className="h-3.5 w-3.5" />
                          <span>
                            {(vanStatus.suggestedVanOption || nextManualVanUpgrade)
                              ? (vanStatus.suggestedVanOption || nextManualVanUpgrade)!
                                  .label
                              : (vanStatus.suggestedUpgrade || nextUpgrade)!.label}
                          </span>
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-heading font-bold text-sm text-brand-purple">
                      Live Room-by-Room Furniture &amp; Box List
                    </p>
                    <p className="text-slate-600">
                      {inventoryMetrics.totalItems} items selected • Total Load:{" "}
                      <strong className="text-brand-purple">
                        {inventoryMetrics.totalVolumeM3} m³
                      </strong>{" "}
                      • Estimated Price:{" "}
                      <strong className="text-brand-orange">
                        {liveCalc.isCircuitBreaker
                          ? "Manual Price Needed"
                          : formatGbp(liveCalc.totalQuote)}
                      </strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={savingMeta}
                      onClick={() =>
                        void persistLeadChanges(
                          undefined,
                          "Items list saved (kept current saved price).",
                          "keep"
                        )
                      }
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>Save Items Only</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={savingMeta || liveCalc.isCircuitBreaker}
                      onClick={() =>
                        void persistLeadChanges(
                          undefined,
                          "Items list and new calculated price saved!",
                          "recalculate"
                        )
                      }
                    >
                      <Calculator className="h-3.5 w-3.5" />
                      <span>Save Items &amp; Update Price</span>
                    </Button>
                  </div>
                </div>

                {/* Search & Room Filter */}
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                  <div className="flex flex-wrap gap-1.5">
                    {ROOM_CATEGORIES.map((room) => {
                      const active = !inventorySearch.trim() && activeRoomTab === room.id;
                      const roomCount = INVENTORY_CATALOG_ITEMS.filter(
                        (it) => it.roomId === room.id
                      ).reduce((acc, it) => acc + (inventory[it.id]?.qty ?? 0), 0);
                      return (
                        <button
                          key={room.id}
                          type="button"
                          onClick={() => {
                            setInventorySearch("");
                            setActiveRoomTab(room.id);
                          }}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            active
                              ? "bg-brand-purple text-white"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          {room.label}
                          {roomCount > 0 ? ` (${roomCount})` : ""}
                        </button>
                      );
                    })}
                  </div>
                  <div className="relative sm:w-64">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      value={inventorySearch}
                      onChange={(e) => setInventorySearch(e.target.value)}
                      placeholder="Search sofa, piano, boxes…"
                      className="pl-8 h-9 text-xs"
                    />
                  </div>
                </div>

                {/* Catalog Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {filteredCatalog.map((item) => {
                    const qty = inventory[item.id]?.qty ?? 0;
                    const wouldExceedNext =
                      enforceVanLimit &&
                      vanStatus.capacityM3 !== null &&
                      inventoryMetrics.totalVolumeM3 + item.volumeM3 >
                        vanStatus.capacityM3;
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
                          qty > 0
                            ? "border-brand-orange/40 bg-amber-50/40"
                            : "border-slate-200 bg-white"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 truncate">{item.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {item.volumeM3.toFixed(2)} m³ each
                            {item.isSpecialtyHeavy ? " • Heavy item" : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`Remove one ${item.name}`}
                            onClick={() => adjustCatalogQty(item.id, -1)}
                            disabled={qty === 0}
                            className="h-7 w-7 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <input
                            type="number"
                            min={0}
                            max={500}
                            aria-label={`Quantity for ${item.name}`}
                            value={qty}
                            onChange={(e) =>
                              setCatalogQty(item.id, Number(e.target.value))
                            }
                            className="w-12 h-7 rounded-lg border border-slate-200 bg-white text-center font-bold text-slate-900 text-xs focus:border-brand-purple focus:outline-none"
                          />
                          <button
                            type="button"
                            aria-label={`Add one ${item.name}`}
                            onClick={() => adjustCatalogQty(item.id, 1)}
                            title={
                              wouldExceedNext
                                ? `Adding ${item.name} exceeds ${vanStatus.capacityM3} m³ van limit`
                                : `Add one ${item.name}`
                            }
                            className={`h-7 w-7 rounded-lg border flex items-center justify-center transition ${
                              wouldExceedNext
                                ? "border-amber-300 bg-amber-50 text-amber-700 hover:bg-red-50 hover:border-red-300 hover:text-red-700"
                                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Custom / Unusual Items */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <p className="font-heading font-bold uppercase tracking-wider text-brand-purple inline-flex items-center gap-1.5">
                    <Package className="h-4 w-4 text-brand-orange" />
                    <span>Custom / Unusual Items ({customItems.length})</span>
                  </p>
                  {customItems.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {customItems.map((ci) => (
                        <div
                          key={ci.id}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5"
                        >
                          <span className="font-semibold text-slate-800">
                            {ci.qty}× {ci.name}
                          </span>
                          <button
                            type="button"
                            aria-label={`Delete ${ci.name}`}
                            onClick={() => {
                              setInventoryModified(true);
                              setCustomItems((prev) => prev.filter((x) => x.id !== ci.id));
                            }}
                            className="text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <div className="sm:col-span-2">
                      <Input
                        value={newCustomName}
                        onChange={(e) => setNewCustomName(e.target.value)}
                        placeholder="Item name (e.g. American Fridge, Hot Tub)"
                        className="h-9 text-xs"
                      />
                    </div>
                    <Input
                      type="number"
                      min={1}
                      value={newCustomQty}
                      onChange={(e) => setNewCustomQty(e.target.value)}
                      placeholder="Qty"
                      className="h-9 text-xs"
                    />
                    <div className="flex gap-2">
                      <Select
                        value={newCustomSideCm}
                        onChange={(e) => setNewCustomSideCm(e.target.value)}
                        className="h-9 text-xs"
                      >
                        <option value="50">Small (~0.13 m³)</option>
                        <option value="80">Medium (~0.51 m³)</option>
                        <option value="110">Large (~1.33 m³)</option>
                        <option value="140">Very Large (~2.74 m³)</option>
                      </Select>
                      <Button type="button" size="sm" onClick={handleAddCustomItem}>
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: MESSAGES & REPLIES (TWO-WAY EMAIL + PHONE/WHATSAPP) */}
            {activeTab === "messages" && (
              <div className="space-y-5">
                {/* Quick Call & WhatsApp Shortcuts */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-600 mr-1">Quick Shortcuts:</span>
                  <a
                    href={`tel:${phone || lead.phone}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-purple px-3 py-1.5 text-xs font-bold text-white"
                  >
                    <Phone className="h-3.5 w-3.5 text-brand-orange" />
                    <span>Call {phone || lead.phone}</span>
                  </a>
                  {whatsappTemplates.map((tpl) => (
                    <a
                      key={tpl.label}
                      href={getCustomerWhatsAppUrl(phone || lead.phone, tpl.text)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-whatsapp px-3 py-1.5 text-xs font-semibold text-white hover:bg-whatsapp-hover"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>WhatsApp: {tpl.label}</span>
                    </a>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Email Composer */}
                  <form
                    onSubmit={handleSendLeadEmail}
                    className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                  >
                    <p className="font-heading font-bold uppercase tracking-wider text-brand-purple">
                      Send Email to {email || "Customer"}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      When the customer replies to this email, click <strong>Check New Replies</strong>{" "}
                      at the top of the screen and their message appears on the right.
                    </p>

                    <div>
                      <label className="mb-1 block font-semibold text-slate-600">
                        Use Saved Message Template
                      </label>
                      <Select
                        value={selectedSlug}
                        onChange={(e) => handleSelectTemplate(e.target.value)}
                      >
                        <option value="direct-admin-email">Write blank message</option>
                        {templates.map((t) => (
                          <option key={t.id} value={t.slug}>
                            {t.name}
                          </option>
                        ))}
                      </Select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="mb-1 block font-semibold text-slate-600">
                          Attach Online Payment Button
                        </label>
                        <Select
                          value={includePaymentLink}
                          onChange={(e) =>
                            setIncludePaymentLink(
                              e.target.value as "none" | "deposit" | "balance"
                            )
                          }
                        >
                          <option value="deposit">Deposit Payment Link ({depositPct}%)</option>
                          <option value="balance">Remaining Balance Link</option>
                          <option value="none">No Payment Button</option>
                        </Select>
                      </div>
                      <label className="flex items-center gap-2 pt-4 cursor-pointer text-slate-700 font-semibold">
                        <input
                          type="checkbox"
                          checked={markAsQuoted}
                          onChange={(e) => setMarkAsQuoted(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-brand-orange"
                        />
                        <span>Move Job to Quote Sent</span>
                      </label>
                    </div>

                    <div>
                      <label className="mb-1 block font-semibold text-slate-600">
                        Email Subject
                      </label>
                      <Input
                        required
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-slate-600">
                        Message to Customer
                      </label>
                      <Textarea
                        rows={7}
                        required
                        value={bodyText}
                        onChange={(e) => setBodyText(e.target.value)}
                      />
                    </div>

                    <Button type="submit" disabled={sendingEmail} className="w-full">
                      {sendingEmail ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      <span>Send Email to Customer</span>
                    </Button>
                  </form>

                  {/* Two-Way Conversation Timeline + Reply Logger */}
                  <div className="lg:col-span-6 space-y-4">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                      <p className="font-heading font-bold uppercase tracking-wider text-brand-purple">
                        Conversation &amp; Reply History ({leadLogs.length})
                      </p>

                      {leadLogs.length === 0 ? (
                        <p className="text-slate-500 py-6 text-center">
                          No emails or customer replies recorded yet.
                        </p>
                      ) : (
                        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                          {leadLogs.map((log) => {
                            const isInbound = log.direction === "INBOUND";
                            const isNote = log.direction === "NOTE";
                            return (
                              <div
                                key={log.id}
                                className={`rounded-xl border p-3 space-y-1 ${
                                  isInbound
                                    ? "border-emerald-300 bg-emerald-50/70"
                                    : isNote
                                    ? "border-amber-200 bg-amber-50/60"
                                    : "border-slate-200 bg-white"
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-slate-900 truncate">
                                    {log.subject}
                                  </span>
                                  <Badge
                                    variant={
                                      isInbound ? "green" : isNote ? "orange" : "slate"
                                    }
                                  >
                                    {formatEmailStatusLabel(log.status, log.direction)}
                                  </Badge>
                                </div>
                                <p className="text-slate-700 whitespace-pre-line">
                                  {log.bodyPreview}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  {new Date(log.createdAt).toLocaleString("en-GB")}
                                  {log.paymentLinkUrl ? " • Payment button included" : ""}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Log Phone / WhatsApp / Email Reply Manually */}
                    <form
                      onSubmit={handleSaveReplyOrNote}
                      className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                    >
                      <p className="font-heading font-bold uppercase tracking-wider text-brand-purple inline-flex items-center gap-1.5">
                        <MessageSquarePlus className="h-4 w-4 text-brand-orange" />
                        <span>Log a Customer Reply or Phone / WhatsApp Note</span>
                      </p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            Entry Type
                          </label>
                          <Select
                            value={replyDirection}
                            onChange={(e) =>
                              setReplyDirection(e.target.value as "INBOUND" | "NOTE")
                            }
                          >
                            <option value="INBOUND">Customer Replied to Us</option>
                            <option value="NOTE">Internal Call / Note</option>
                          </Select>
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-slate-600">
                            How They Contacted Us
                          </label>
                          <Select
                            value={replyChannel}
                            onChange={(e) =>
                              setReplyChannel(
                                e.target.value as "WhatsApp" | "Phone" | "Email"
                              )
                            }
                          >
                            <option value="WhatsApp">WhatsApp</option>
                            <option value="Phone">Phone Call</option>
                            <option value="Email">Email</option>
                          </Select>
                        </div>
                      </div>
                      <Textarea
                        rows={2}
                        required
                        value={replyMessage}
                        onChange={(e) => setReplyMessage(e.target.value)}
                        placeholder="e.g. Customer said on WhatsApp they also have a washing machine and can move at 9am."
                      />
                      <Button
                        type="submit"
                        size="sm"
                        disabled={savingReply}
                        variant="outline"
                        className="w-full"
                      >
                        {savingReply ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                        <span>Save Reply / Note to Timeline</span>
                      </Button>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: PAYMENTS & PRINT */}
            {activeTab === "payments" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Payments, Links & Refunds */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-heading font-bold uppercase tracking-wider text-brand-purple">
                      Payments, Links &amp; Refunds
                    </p>
                    <Badge variant={payBadge.variant}>{payBadge.label}</Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center rounded-xl bg-slate-50 border border-slate-200 p-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Total Move Price
                      </p>
                      <p className="font-heading text-base font-extrabold text-brand-purple">
                        {savedPrice !== null ? formatGbp(savedPrice) : "TBC"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Deposit ({depositPct}%)
                      </p>
                      <p className="font-bold text-slate-800">
                        {lead.depositDueGbp !== null
                          ? formatGbp(lead.depositDueGbp)
                          : "TBC"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Move-Day Balance
                      </p>
                      <p className="font-bold text-slate-800">
                        {lead.balanceDueGbp !== null
                          ? formatGbp(lead.balanceDueGbp)
                          : "TBC"}
                      </p>
                    </div>
                  </div>

                  {/* Quick Copy Stripe Link for WhatsApp / SMS */}
                  {lead.paymentStatus !== "BALANCE_PAID" && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-slate-600 flex items-center gap-1.5 font-medium">
                        <CreditCard className="h-3.5 w-3.5 text-brand-orange shrink-0" />
                        <span>Share Stripe Checkout link on WhatsApp / SMS</span>
                      </span>
                      {lead.paymentStatus === "PAID" ||
                      lead.paymentStatus === "SIMULATED_PAID" ||
                      lead.paymentStatus === "PRE_AUTHORIZED" ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={paymentBusy}
                          onClick={() => void handleCopyPaymentLink("balance")}
                        >
                          <Link2 className="h-3.5 w-3.5 text-brand-orange" />
                          <span>
                            {copiedPayLinkType === "balance"
                              ? "Balance Link Copied!"
                              : "Copy Balance Payment Link"}
                          </span>
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={paymentBusy}
                          onClick={() => void handleCopyPaymentLink("deposit")}
                        >
                          <Link2 className="h-3.5 w-3.5 text-brand-orange" />
                          <span>
                            {copiedPayLinkType === "deposit"
                              ? "Deposit Link Copied!"
                              : `Copy ${depositPct}% Deposit Link`}
                          </span>
                        </Button>
                      )}
                    </div>
                  )}

                  {/* Legacy Pre-Auth Controls (only if lead used old hold flow) */}
                  {lead.paymentStatus === "PRE_AUTHORIZED" && (
                    <div className="flex flex-wrap gap-2 rounded-lg border border-purple-200 bg-purple-50/70 p-3">
                      <Button
                        type="button"
                        size="sm"
                        disabled={paymentBusy}
                        onClick={() =>
                          void handlePaymentAction("CAPTURE_STRIPE_HOLD", "STRIPE")
                        }
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Confirm Crew &amp; Capture Held Deposit</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={paymentBusy}
                        onClick={() =>
                          void handlePaymentAction("RELEASE_STRIPE_HOLD", "STRIPE")
                        }
                      >
                        <span>Release Card Hold (£0 Fee)</span>
                      </Button>
                    </div>
                  )}

                  {/* Manual Payment Method Selector + Action Buttons */}
                  {lead.paymentStatus !== "BALANCE_PAID" && (
                    <div className="rounded-lg border border-slate-200 p-3 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            Payment Method Received
                          </label>
                          <Select
                            value={manualPayMethod}
                            onChange={(e) =>
                              setManualPayMethod(
                                e.target.value as
                                  | "BACS"
                                  | "CASH"
                                  | "CARD_ON_DAY"
                                  | "STRIPE"
                              )
                            }
                          >
                            <option value="BACS">Bank Transfer (Faster Payments)</option>
                            <option value="CASH">Cash on Move Day</option>
                            <option value="CARD_ON_DAY">Card / SumUp on Move Day</option>
                            <option value="STRIPE">Stripe / Other Card</option>
                          </Select>
                        </div>

                        <label className="flex items-center gap-2 pt-3 sm:pt-4 cursor-pointer text-xs text-slate-700 font-medium">
                          <input
                            type="checkbox"
                            checked={sendPayReceipt}
                            onChange={(e) => setSendPayReceipt(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 text-brand-orange"
                          />
                          <span>Email payment receipt to customer</span>
                        </label>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {(lead.paymentStatus === "UNPAID" ||
                          lead.paymentStatus === "CUSTOM_PENDING" ||
                          lead.paymentStatus === "REFUNDED") && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={paymentBusy}
                            onClick={() =>
                              void handlePaymentAction(
                                "MARK_DEPOSIT_BACS",
                                manualPayMethod
                              )
                            }
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Mark Deposit Paid</span>
                          </Button>
                        )}

                        <Button
                          type="button"
                          size="sm"
                          variant={
                            lead.paymentStatus === "PAID" ||
                            lead.paymentStatus === "SIMULATED_PAID"
                              ? "primary"
                              : "outline"
                          }
                          disabled={paymentBusy}
                          onClick={() =>
                            void handlePaymentAction(
                              "MARK_BALANCE_PAID",
                              manualPayMethod
                            )
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Mark Paid in Full (Remaining Balance)</span>
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Refund Deposit (available once deposit is paid) */}
                  {(lead.paymentStatus === "PAID" ||
                    lead.paymentStatus === "SIMULATED_PAID") && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 flex flex-wrap items-center justify-between gap-2">
                      {!confirmRefundOpen ? (
                        <>
                          <span className="text-xs text-amber-950">
                            Need to cancel crew or issue a full deposit refund?
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={paymentBusy}
                            onClick={() => setConfirmRefundOpen(true)}
                          >
                            <span>Refund Deposit</span>
                          </Button>
                        </>
                      ) : (
                        <>
                          <span className="text-xs font-semibold text-red-700">
                            Refund {lead.depositDueGbp !== null ? formatGbp(lead.depositDueGbp) : "deposit"}
                            {lead.stripeSessionId && lead.stripeSessionId !== "cs_test_local"
                              ? " via Stripe"
                              : " & mark Refunded"}
                            ?
                          </span>
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              size="sm"
                              disabled={paymentBusy}
                              onClick={() =>
                                void handlePaymentAction(
                                  "REFUND_STRIPE_DEPOSIT",
                                  lead.paymentMethod === "BACS" ||
                                    lead.paymentMethod === "CASH" ||
                                    lead.paymentMethod === "CARD_ON_DAY"
                                    ? lead.paymentMethod
                                    : "STRIPE"
                                )
                              }
                            >
                              <span>Confirm Refund</span>
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={paymentBusy}
                              onClick={() => setConfirmRefundOpen(false)}
                            >
                              <span>Cancel</span>
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  <div className="border-t border-slate-100 pt-3 flex items-center justify-between gap-2 text-slate-500">
                    <span>
                      Access summary:{" "}
                      {formatAccessLabel(fromFloor, pickupLongCarry)} →{" "}
                      {formatAccessLabel(toFloor, dropoffLongCarry)} •{" "}
                      {formatPackageLabel(packageTier)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void onDeleteLead(lead.id, lead.referenceCode);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete Job</span>
                    </button>
                  </div>
                </div>

                {/* Printable Documents & Driver Dispatch */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3">
                  <p className="font-heading font-bold uppercase tracking-wider text-brand-purple">
                    Print Paperwork &amp; Send Job to Driver
                  </p>
                  <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3 text-[11px] text-slate-700 font-sans max-h-52 overflow-y-auto">
                    {buildDriverWhatsAppText(lead, defaultChecklistLabels)}
                  </pre>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        void navigator.clipboard.writeText(
                          buildDriverWhatsAppText(lead, defaultChecklistLabels)
                        );
                        setCopiedDriver(true);
                        setTimeout(() => setCopiedDriver(false), 2000);
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>
                        {copiedDriver ? "Copied for Driver!" : "Copy Text for Driver WhatsApp"}
                      </span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        openDriverJobSheetPrint(lead, defaultChecklistLabels)
                      }
                    >
                      <Printer className="h-3.5 w-3.5 text-brand-purple" />
                      <span>Print Driver Job Sheet</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openCustomerQuoteReceiptPrint(lead)}
                    >
                      <FileText className="h-3.5 w-3.5 text-brand-purple" />
                      <span>Print Customer Quote / Receipt</span>
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
