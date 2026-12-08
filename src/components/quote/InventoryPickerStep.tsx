"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Armchair,
  ArrowLeft,
  ArrowRight,
  Bath,
  BedDouble,
  Box,
  ChevronDown,
  ChevronRight,
  MapPin,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Trees,
  Truck,
  Utensils,
  UtensilsCrossed,
} from "lucide-react";
import {
  INVENTORY_CATALOG_BY_ID,
  INVENTORY_CATALOG_ITEMS,
  ROOM_CATEGORIES,
  type CustomInventoryEntry,
  type InventoryCatalogItem,
  type InventoryEntry,
  type InventoryPricingCounts,
  type InventorySummaryMetrics,
  type RoomId,
} from "@/config/inventoryCatalog";
import {
  CustomItemDialog,
  ItemDimensionsDialog,
  MobileSummaryDialog,
} from "@/components/quote/InventoryDialogs";
import { Button } from "@/components/ui/Button";

const ROOM_ICONS: Record<RoomId, React.ComponentType<{ className?: string }>> = {
  bedrooms: BedDouble,
  living: Armchair,
  dining: Utensils,
  kitchen: UtensilsCrossed,
  bathroom: Bath,
  garden: Trees,
  boxes: Box,
};

export interface InventoryPickerStepProps {
  presetLabel: string;
  includedBulkyItems: number;
  onResetPreset: () => void;
  onClearInventory: () => void;
  inventoryPricingCounts: InventoryPricingCounts;
  inventory: Record<string, InventoryEntry>;
  customItems: CustomInventoryEntry[];
  metrics: InventorySummaryMetrics;
  onSetItemQty: (itemId: string, nextQty: number) => void;
  onUpdateItemDimensions: (
    itemId: string,
    dims: { lengthCm: number; widthCm: number; heightCm: number; weightKg: number }
  ) => void;
  onAddCustomItem: (entry: CustomInventoryEntry) => void;
  onUpdateCustomQty: (customId: string, nextQty: number) => void;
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
  isCapacityOverLimit: boolean;
  extraVans: number;
  maxExtraVans: number;
  extraVanFeeGbp: number;
  onAddExtraVan: () => void;
  onRemoveExtraVan: () => void;
  isCircuitBreaker: boolean;
  testMode: boolean;
  onBack: () => void;
  onContinue: () => void;
}

export function InventoryPickerStep({
  presetLabel,
  includedBulkyItems,
  onResetPreset,
  onClearInventory,
  inventoryPricingCounts,
  inventory,
  customItems,
  metrics,
  onSetItemQty,
  onUpdateItemDimensions,
  onAddCustomItem,
  onUpdateCustomQty,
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
  isCapacityOverLimit,
  extraVans,
  maxExtraVans,
  extraVanFeeGbp,
  onAddExtraVan,
  onRemoveExtraVan,
  isCircuitBreaker,
  testMode,
  onBack,
  onContinue,
}: InventoryPickerStepProps) {
  const [activeRoom, setActiveRoom] = useState<RoomId>("bedrooms");
  const [searchQuery, setSearchQuery] = useState("");

  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [customDialogOpen, setCustomDialogOpen] = useState(false);
  const [customSeedName, setCustomSeedName] = useState("");
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const roomCounts = useMemo(() => {
    const counts: Record<RoomId, number> = {
      bedrooms: 0,
      living: 0,
      dining: 0,
      kitchen: 0,
      bathroom: 0,
      garden: 0,
      boxes: 0,
    };
    for (const entry of Object.values(inventory)) {
      if (!entry || entry.qty <= 0) continue;
      const cat = INVENTORY_CATALOG_BY_ID[entry.itemId];
      if (cat) counts[cat.roomId] += entry.qty;
    }
    return counts;
  }, [inventory]);

  const activeRoomItems = useMemo(
    () =>
      INVENTORY_CATALOG_ITEMS.filter(
        (item) => item.roomId === activeRoom && !item.searchOnly
      ),
    [activeRoom]
  );

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const searchMatches = useMemo(() => {
    if (!trimmedQuery) return [];
    const direct = INVENTORY_CATALOG_ITEMS.filter((item) =>
      item.name.toLowerCase().includes(trimmedQuery)
    ).slice(0, 6);
    if (direct.length > 0) return direct;
    // Suggest common boxes/wrapping items if no exact match
    return INVENTORY_CATALOG_ITEMS.filter((it) =>
      ["large-box", "medium-box", "wardrobe-box", "upright-piano"].includes(it.id)
    );
  }, [trimmedQuery]);

  function renderItemRow(item: InventoryCatalogItem) {
    const entry = inventory[item.id];
    const qty = entry?.qty ?? 0;

    return (
      <div
        key={item.id}
        className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors ${
          qty > 0 ? "bg-orange-50/45" : "bg-white hover:bg-slate-50/70"
        }`}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-sm ${
                qty > 0 ? "font-semibold text-brand-purple" : "font-medium text-slate-800"
              }`}
            >
              {item.name}
            </span>
            {item.isSpecialtyHeavy && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                Heavy / Specialist
              </span>
            )}
          </div>
          {item.subtitle && (
            <p className="text-xs text-slate-500 mt-0.5">{item.subtitle}</p>
          )}
        </div>

        {qty === 0 ? (
          <button
            type="button"
            onClick={() => onSetItemQty(item.id, 1)}
            aria-label={`Add ${item.name}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-700 hover:border-brand-orange hover:bg-brand-orange hover:text-white transition-colors"
          >
            <Plus className="h-4 w-4" />
          </button>
        ) : (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setEditingItemId(item.id)}
              title="Edit dimensions & weight"
              aria-label={`Edit dimensions for ${item.name}`}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-brand-purple hover:text-brand-purple"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onSetItemQty(item.id, qty - 1)}
              aria-label={`Remove one ${item.name}`}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <input
              type="text"
              inputMode="numeric"
              aria-label={`${item.name} quantity`}
              value={qty}
              onChange={(e) => {
                const parsed = parseInt(e.target.value.replace(/\D/g, ""), 10);
                onSetItemQty(item.id, Number.isFinite(parsed) ? Math.min(99, parsed) : 0);
              }}
              className="h-9 w-11 rounded-lg border border-slate-200 bg-white text-center text-sm font-bold text-brand-purple focus:border-brand-purple focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onSetItemQty(item.id, qty + 1)}
              aria-label={`Add one more ${item.name}`}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-brand-purple bg-brand-purple text-white hover:bg-brand-purple-light"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    );
  }

  const editingCatalogItem = editingItemId
    ? INVENTORY_CATALOG_BY_ID[editingItemId] || null
    : null;
  const editingDims = editingItemId && inventory[editingItemId]
    ? {
        lengthCm:
          inventory[editingItemId].lengthCm ??
          editingCatalogItem?.lengthCm ??
          100,
        widthCm:
          inventory[editingItemId].widthCm ?? editingCatalogItem?.widthCm ?? 60,
        heightCm:
          inventory[editingItemId].heightCm ??
          editingCatalogItem?.heightCm ??
          80,
        weightKg:
          inventory[editingItemId].weightKg ??
          editingCatalogItem?.weightKg ??
          25,
      }
    : null;

  const displayFillPercent = metrics.totalItems > 0 ? vanFillPercent : 0;

  return (
    <div className="space-y-6">
      {/* Mobile Sticky Summary Bar */}
      <div className="lg:hidden sticky top-16 z-20 -mx-1 rounded-xl border border-slate-200 bg-white/95 backdrop-blur px-3.5 py-2.5 shadow-sm flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setMobileSummaryOpen(true)}
          className="flex items-center gap-2 text-left text-xs font-bold text-brand-purple"
        >
          <span>
            Your move • {metrics.totalItems} item
            {metrics.totalItems === 1 ? "" : "s"}
          </span>
          <ChevronRight className="h-4 w-4 text-brand-orange shrink-0" />
        </button>
        <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 shrink-0">
          £50k Cover Free
        </span>
      </div>

      {/* Clean Header + Quick Reset / Clear Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5">
        <div>
          <h3 className="font-heading text-xl font-bold text-brand-purple">
            What are you moving?
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            We&apos;ve pre-filled a typical <strong>{presetLabel}</strong> list (includes up to{" "}
            <strong>{includedBulkyItems} large items</strong>). Adjust quantities below or add extra items.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-center shrink-0">
          <button
            type="button"
            onClick={onResetPreset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-brand-purple hover:border-brand-purple/40 hover:bg-slate-50 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5 text-brand-orange" />
            <span>Reset typical list</span>
          </button>
          {metrics.totalItems > 0 && (
            <button
              type="button"
              onClick={onClearInventory}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-red-200 hover:text-red-700 hover:bg-red-50/40 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear all</span>
            </button>
          )}
        </div>
      </div>

      {/* Two-column AnyVan Inventory Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN (8 cols): Room Tabs / Accordions + Items + Search */}
        <div className="lg:col-span-8 space-y-5">
          {/* Desktop Horizontal Room Tabs */}
          <div className="hidden md:block">
            <div
              role="tablist"
              aria-label="Room categories"
              className="grid grid-cols-7 gap-1.5"
            >
              {ROOM_CATEGORIES.map((room) => {
                const Icon = ROOM_ICONS[room.id];
                const count = roomCounts[room.id];
                const isActive = activeRoom === room.id;

                return (
                  <button
                    key={room.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveRoom(room.id)}
                    className={`relative flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-center transition-all ${
                      isActive
                        ? "border-brand-purple bg-brand-purple text-white shadow-sm"
                        : room.accent
                        ? "border-amber-200 bg-amber-50/75 text-slate-800 hover:border-brand-orange"
                        : "border-slate-200 bg-white text-slate-700 hover:border-brand-purple/40"
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${
                        isActive
                          ? "text-brand-orange"
                          : room.accent
                          ? "text-amber-700"
                          : "text-brand-purple"
                      }`}
                    />
                    <span className="text-[11px] font-bold leading-tight">
                      {room.label}
                    </span>
                    {count > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${
                          isActive
                            ? "bg-brand-orange text-white"
                            : "bg-brand-purple text-white"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Room List (Desktop) */}
            <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
              {activeRoom === "boxes" && (
                <div className="bg-amber-50/70 px-4 py-2.5 text-xs text-amber-950 flex items-center justify-between gap-2">
                  <span>
                    Estimate roughly 8–12 mixed boxes per bedroom plus suitcases or holdalls.
                  </span>
                  <span className="font-bold whitespace-nowrap">
                    {roomCounts.boxes} selected
                  </span>
                </div>
              )}
              {activeRoomItems.map(renderItemRow)}
            </div>
          </div>

          {/* Mobile Vertical Native Accordions (< md) */}
          <div className="md:hidden space-y-2.5">
            {ROOM_CATEGORIES.map((room, index) => {
              const Icon = ROOM_ICONS[room.id];
              const count = roomCounts[room.id];
              const roomItems = INVENTORY_CATALOG_ITEMS.filter(
                (it) => it.roomId === room.id && !it.searchOnly
              );

              return (
                <details
                  key={room.id}
                  open={index === 0}
                  className={`overflow-hidden rounded-xl border ${
                    room.accent
                      ? "border-amber-200 bg-amber-50/50"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-sm font-bold text-brand-purple">
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-brand-orange shrink-0" />
                      <span>{room.label}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      {count > 0 && (
                        <span className="rounded-full bg-brand-purple px-2.5 py-0.5 text-[11px] font-bold text-white">
                          {count} item{count === 1 ? "" : "s"}
                        </span>
                      )}
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    </span>
                  </summary>
                  <div className="border-t border-slate-100 divide-y divide-slate-100 bg-white">
                    {roomItems.map(renderItemRow)}
                  </div>
                </details>
              );
            })}
          </div>

          {/* Custom Items List (if user added any) */}
          {customItems.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-purple">
                  Your Custom Items
                </span>
                <span className="text-xs text-slate-500">
                  {customItems.reduce((acc, c) => acc + c.qty, 0)} items
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {customItems.map((custom) => (
                  <div
                    key={custom.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 bg-orange-50/35"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-brand-purple">
                          {custom.name}
                        </span>
                        {custom.isSpecialtyHeavy && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                            Heavy / Specialist
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {custom.lengthCm} × {custom.widthCm} × {custom.heightCm} cm •{" "}
                        {custom.weightKg} kg
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateCustomQty(custom.id, custom.qty - 1)}
                        aria-label={`Remove one ${custom.name}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-bold text-brand-purple">
                        {custom.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateCustomQty(custom.id, custom.qty + 1)}
                        aria-label={`Add one more ${custom.name}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-brand-purple bg-brand-purple text-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Search & Custom Item Fallback */}
          <search className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label
                htmlFor="inventory-item-search"
                className="text-xs font-bold uppercase tracking-wider text-brand-purple"
              >
                Can&apos;t see an item above? Search or add custom items
              </label>
              <button
                type="button"
                onClick={() => {
                  setCustomSeedName(searchQuery.trim());
                  setCustomDialogOpen(true);
                }}
                className="text-xs font-bold text-brand-orange hover:underline self-start sm:self-auto"
              >
                + Add custom item with dimensions
              </button>
            </div>

            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                id="inventory-item-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for more items here (e.g. Upright Piano, Safe, Corner Sofa, BBQ)..."
                className="w-full h-11 rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-purple focus:outline-none focus:ring-2 focus:ring-brand-purple/20"
              />
            </div>

            {trimmedQuery && (
              <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Suggested items
                </div>
                {searchMatches.map((match) => {
                  const qty = inventory[match.id]?.qty ?? 0;

                  return (
                    <div
                      key={match.id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                    >
                      <div>
                        <span className="font-medium text-slate-800">{match.name}</span>
                        {match.subtitle && (
                          <span className="ml-2 text-xs text-slate-500">
                            ({match.subtitle})
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSetItemQty(match.id, qty + 1);
                          setSearchQuery("");
                        }}
                        className="rounded-lg bg-brand-purple px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-orange transition-colors shrink-0"
                      >
                        {qty > 0 ? `Added (${qty}) +1` : "Add"}
                      </button>
                    </div>
                  );
                })}
                <div className="px-3.5 py-2 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Custom item
                </div>
                <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <span className="text-slate-800">
                    <strong>{searchQuery.trim()}</strong>{" "}
                    <span className="text-xs text-slate-500">(enter dimensions)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomSeedName(searchQuery.trim());
                      setCustomDialogOpen(true);
                    }}
                    className="rounded-lg border border-brand-orange px-3 py-1.5 text-xs font-bold text-brand-orange hover:bg-brand-orange hover:text-white transition-colors shrink-0"
                  >
                    Add
                  </button>
                </div>
              </div>
            )}
          </search>
        </div>

        {/* RIGHT COLUMN (4 cols): Consolidated Clean Move Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 shadow-xs">
            {/* Route Header */}
            <div className="border-b border-slate-100 pb-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-brand-orange" />
                  Your Move Summary
                </span>
                <button
                  type="button"
                  onClick={onBack}
                  className="text-xs font-semibold text-brand-orange hover:underline"
                >
                  Edit route
                </button>
              </div>
              <p className="font-heading text-sm font-bold text-brand-purple">
                {fromPostcode || "Pickup"} → {toPostcode || "Drop-off"}
                {hasValidDistance ? (
                  <span className="ml-1.5 font-normal text-slate-500">
                    ({distanceMiles} mi)
                  </span>
                ) : null}
              </p>
              <p className="text-xs text-slate-600">
                {pickupTypeLabel} to {dropoffTypeLabel}
              </p>
            </div>

            {/* Subtle Van Allocation */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-brand-purple">
                  <Truck className="h-3.5 w-3.5 text-brand-orange shrink-0" />
                  <span>{vehicleLabel}</span>
                </span>
                <span className="text-[11px] font-medium text-slate-500">
                  {metrics.totalItems} item{metrics.totalItems === 1 ? "" : "s"} ({displayFillPercent}% full)
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isCapacityOverLimit
                      ? "bg-amber-500"
                      : vanFillPercent > 80
                      ? "bg-brand-orange"
                      : "bg-emerald-500"
                  }`}
                  style={{
                    width: `${metrics.totalItems > 0 ? Math.min(100, Math.max(4, vanFillPercent)) : 0}%`,
                  }}
                />
              </div>

              {extraVans > 0 && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/80 px-2.5 py-1.5 text-xs">
                  <span className="font-semibold text-emerald-900">
                    +{extraVans} Extra Van &amp; Mover (+£{extraVans * extraVanFeeGbp})
                  </span>
                  <button
                    type="button"
                    onClick={onRemoveExtraVan}
                    className="text-[11px] font-semibold text-slate-600 hover:text-red-700 underline shrink-0"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            {/* Calm Safeguard Alert (ONLY when an instant-booking limit is triggered) */}
            {(metrics.hasSpecialtyHeavyItem || isCapacityOverLimit) && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-950 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    {metrics.hasSpecialtyHeavyItem
                      ? "Includes a heavy or specialist item — we'll arrange a tailored quote next."
                      : extraVans < maxExtraVans
                      ? "Your current van is full — add an extra van & mover to keep instant checkout."
                      : "Large move load — we'll arrange a tailored multi-crew quote next."}
                  </span>
                </div>
                {!metrics.hasSpecialtyHeavyItem &&
                  isCapacityOverLimit &&
                  extraVans < maxExtraVans && (
                    <button
                      type="button"
                      onClick={onAddExtraVan}
                      className="w-full rounded-lg bg-brand-orange px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-orange/90 transition-colors"
                    >
                      + Add Another Van &amp; Mover (+£{extraVanFeeGbp})
                    </button>
                  )}
              </div>
            )}

            {/* Selected Items Grouped Cleanly */}
            {metrics.roomGroups.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-5 px-3 text-center space-y-2">
                <p className="text-xs text-slate-500">
                  No items selected yet. Pick items on the left or load a starter list.
                </p>
                <button
                  type="button"
                  onClick={onResetPreset}
                  className="text-xs font-bold text-brand-orange hover:underline"
                >
                  Load typical {presetLabel} list
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {metrics.roomGroups.map((group) => (
                  <details
                    key={group.roomId}
                    open
                    className="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs"
                  >
                    <summary className="flex cursor-pointer items-center justify-between font-bold text-brand-purple">
                      <span>
                        {group.label} ({group.totalItems})
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                    </summary>
                    <ul className="mt-1.5 space-y-1 border-t border-slate-200/70 pt-1.5 text-slate-700">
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

            {/* Single-line Trust Footer */}
            <div className="border-t border-slate-100 pt-3 flex items-center gap-2 text-xs text-emerald-800 font-medium">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Free £50,000 transit cover included</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-200 pt-5">
        <div className="flex items-center gap-3">
          <Button type="button" variant="outline" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </Button>
          <p className="text-xs text-slate-500">
            You can add or update items up to 24 hours before your move.
          </p>
        </div>

        <Button
          type="button"
          size="lg"
          disabled={!testMode && metrics.totalItems === 0}
          onClick={onContinue}
        >
          <span>
            {isCircuitBreaker ? "Request Custom Quote" : "Continue to Your Details"}
          </span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Native <dialog> Modals */}
      <ItemDimensionsDialog
        open={Boolean(editingCatalogItem)}
        item={editingCatalogItem}
        initialDimensions={editingDims}
        onClose={() => setEditingItemId(null)}
        onSave={onUpdateItemDimensions}
      />

      <CustomItemDialog
        open={customDialogOpen}
        initialName={customSeedName}
        onClose={() => setCustomDialogOpen(false)}
        onAddCustomItem={(entry) => {
          onAddCustomItem(entry);
          setSearchQuery("");
        }}
      />

      <MobileSummaryDialog
        open={mobileSummaryOpen}
        onClose={() => setMobileSummaryOpen(false)}
        fromPostcode={fromPostcode}
        toPostcode={toPostcode}
        pickupTypeLabel={pickupTypeLabel}
        dropoffTypeLabel={dropoffTypeLabel}
        distanceMiles={distanceMiles}
        hasValidDistance={hasValidDistance}
        vehicleLabel={vehicleLabel}
        vanCapacityM3={vanCapacityM3}
        vanFillPercent={vanFillPercent}
        isVolumeOverLimit={isVolumeOverLimit}
        metrics={metrics}
        onEditRoute={onBack}
      />
    </div>
  );
}
