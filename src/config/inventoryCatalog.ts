import type { PropertySizeId } from "@/config/quotePricing";

export type RoomId =
  | "bedrooms"
  | "living"
  | "dining"
  | "kitchen"
  | "bathroom"
  | "garden"
  | "boxes";

export interface RoomCategory {
  id: RoomId;
  label: string;
  accent?: boolean;
}

export type InventoryPricingClass =
  | "bulky"
  | "large-box"
  | "medium-box"
  | "small-item";

export interface InventoryCatalogItem {
  id: string;
  name: string;
  roomId: RoomId;
  subtitle?: string;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  weightKg: number;
  volumeM3: number;
  pricingClass: InventoryPricingClass;
  isBox?: boolean;
  isSpecialtyHeavy?: boolean;
  searchOnly?: boolean;
}

export interface InventoryEntry {
  itemId: string;
  qty: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  weightKg?: number;
}

export interface CustomInventoryEntry {
  id: string;
  name: string;
  qty: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  weightKg: number;
  isSpecialtyHeavy?: boolean;
}

export interface PropertySubtypeOption {
  id: string;
  label: string;
  group: "House" | "Flat" | "Other";
  propertySizeId: PropertySizeId;
  presetLabel: string;
}

export const ROOM_CATEGORIES: RoomCategory[] = [
  { id: "bedrooms", label: "Bedrooms" },
  { id: "living", label: "Living" },
  { id: "dining", label: "Dining" },
  { id: "kitchen", label: "Kitchen" },
  { id: "bathroom", label: "Bathroom" },
  { id: "garden", label: "Garden" },
  { id: "boxes", label: "Boxes & Bags", accent: true },
];

export const PROPERTY_TYPE_GROUPS: Array<{
  group: "House" | "Flat" | "Other";
  options: PropertySubtypeOption[];
}> = [
  {
    group: "House",
    options: [
      {
        id: "1-bed-house",
        label: "1 Bed House",
        group: "House",
        propertySizeId: "studio-1bed",
        presetLabel: "1 Bed House",
      },
      {
        id: "2-bed-house",
        label: "2 Bed House",
        group: "House",
        propertySizeId: "2bed",
        presetLabel: "2 Bed House",
      },
      {
        id: "3-bed-house",
        label: "3 Bed House",
        group: "House",
        propertySizeId: "3bed",
        presetLabel: "3 Bed House",
      },
      {
        id: "4-bed-house",
        label: "4 Bed House",
        group: "House",
        propertySizeId: "4bed-plus",
        presetLabel: "4 Bed House",
      },
      {
        id: "5-bed-house",
        label: "5+ Bed House",
        group: "House",
        propertySizeId: "4bed-plus",
        presetLabel: "5+ Bed House",
      },
    ],
  },
  {
    group: "Flat",
    options: [
      {
        id: "1-bed-flat",
        label: "1 Bed Flat",
        group: "Flat",
        propertySizeId: "studio-1bed",
        presetLabel: "1 Bed Flat",
      },
      {
        id: "2-bed-flat",
        label: "2 Bed Flat",
        group: "Flat",
        propertySizeId: "2bed",
        presetLabel: "2 Bed Flat",
      },
      {
        id: "3-bed-flat",
        label: "3 Bed Flat",
        group: "Flat",
        propertySizeId: "3bed",
        presetLabel: "3 Bed Flat",
      },
      {
        id: "4-bed-flat",
        label: "4+ Bed Flat",
        group: "Flat",
        propertySizeId: "4bed-plus",
        presetLabel: "4+ Bed Flat",
      },
    ],
  },
  {
    group: "Other",
    options: [
      {
        id: "studio",
        label: "Studio",
        group: "Other",
        propertySizeId: "studio-1bed",
        presetLabel: "Studio",
      },
      {
        id: "commercial",
        label: "Commercial / Office",
        group: "Other",
        propertySizeId: "commercial",
        presetLabel: "Commercial Office",
      },
      {
        id: "storage-unit",
        label: "Storage Unit",
        group: "Other",
        propertySizeId: "studio-1bed",
        presetLabel: "Storage Unit",
      },
      {
        id: "flatshare",
        label: "Flatshare",
        group: "Other",
        propertySizeId: "studio-1bed",
        presetLabel: "Flatshare",
      },
    ],
  },
];

export const ALL_PROPERTY_SUBTYPES: PropertySubtypeOption[] =
  PROPERTY_TYPE_GROUPS.flatMap((g) => g.options);

export function findPropertySubtype(subtypeId: string): PropertySubtypeOption | undefined {
  return ALL_PROPERTY_SUBTYPES.find((opt) => opt.id === subtypeId);
}

function item(
  id: string,
  name: string,
  roomId: RoomId,
  lengthCm: number,
  widthCm: number,
  heightCm: number,
  weightKg: number,
  pricingClass: InventoryPricingClass,
  opts?: {
    subtitle?: string;
    volumeM3?: number;
    isBox?: boolean;
    isSpecialtyHeavy?: boolean;
    searchOnly?: boolean;
  }
): InventoryCatalogItem {
  const computedVol =
    Math.round(((lengthCm * widthCm * heightCm) / 1_000_000) * 100) / 100;
  return {
    id,
    name,
    roomId,
    lengthCm,
    widthCm,
    heightCm,
    weightKg,
    volumeM3: opts?.volumeM3 ?? computedVol,
    pricingClass,
    isBox: opts?.isBox,
    subtitle: opts?.subtitle,
    isSpecialtyHeavy: opts?.isSpecialtyHeavy,
    searchOnly: opts?.searchOnly,
  };
}

export const INVENTORY_CATALOG_ITEMS: InventoryCatalogItem[] = [
  // Bedrooms (10)
  item("single-bed-mattress", "Single Bed & Mattress", "bedrooms", 190, 90, 55, 45, "bulky", { volumeM3: 0.94 }),
  item("double-bed-mattress", "Double Bed & Mattress", "bedrooms", 190, 140, 60, 65, "bulky", { volumeM3: 1.55 }),
  item("kingsize-bed-mattress", "Kingsize Bed & Mattress", "bedrooms", 200, 150, 65, 75, "bulky", { volumeM3: 1.9 }),
  item("single-wardrobe", "Single Wardrobe", "bedrooms", 60, 60, 190, 45, "bulky", { volumeM3: 0.68 }),
  item("double-wardrobe", "Double Wardrobe", "bedrooms", 120, 60, 195, 75, "bulky", { volumeM3: 1.4 }),
  item("chest-of-drawers", "Chest Of Drawers", "bedrooms", 90, 45, 95, 38, "bulky", { volumeM3: 0.38 }),
  item("bedside-table", "Bedside Table", "bedrooms", 45, 40, 55, 14, "small-item", { volumeM3: 0.1 }),
  item("dressing-table", "Dressing Table", "bedrooms", 110, 45, 78, 35, "bulky", { volumeM3: 0.39 }),
  item("bedroom-tv", "Television", "bedrooms", 95, 18, 60, 14, "small-item", { volumeM3: 0.1 }),
  item("bedroom-side-table", "Side Table", "bedrooms", 50, 50, 55, 12, "small-item", { volumeM3: 0.14 }),

  // Living (13)
  item("two-seater-sofa", "Two Seater Sofa", "living", 165, 90, 85, 55, "bulky", { volumeM3: 1.26 }),
  item("three-seater-sofa", "Three Seater Sofa", "living", 215, 95, 85, 72, "bulky", { volumeM3: 1.74 }),
  item("armchair", "Armchair", "living", 88, 85, 85, 30, "bulky", { volumeM3: 0.64 }),
  item("coffee-table", "Coffee Table", "living", 110, 60, 45, 22, "bulky", { volumeM3: 0.3 }),
  item("small-tv", "Small TV", "living", 75, 16, 48, 10, "small-item", { volumeM3: 0.06 }),
  item("large-tv", "Large TV", "living", 130, 20, 78, 22, "small-item", { volumeM3: 0.2 }),
  item("tv-stand", "TV Stand", "living", 130, 42, 50, 26, "bulky", { volumeM3: 0.27 }),
  item("bookcase", "Bookcase", "living", 85, 35, 180, 36, "bulky", { volumeM3: 0.54 }),
  item("living-rug", "Rug", "living", 200, 22, 22, 12, "small-item", { volumeM3: 0.1 }),
  item("desk", "Desk", "living", 135, 65, 75, 32, "bulky", { volumeM3: 0.66 }),
  item("office-chair", "Office Chair", "living", 62, 62, 105, 16, "small-item", { volumeM3: 0.4 }),
  item("artwork", "Artwork", "living", 95, 8, 70, 6, "small-item", { volumeM3: 0.05 }),
  item("floor-lamp", "Floor Lamp", "living", 35, 35, 155, 8, "small-item", { volumeM3: 0.19 }),

  // Dining (6)
  item("dining-table-4", "4 Seater Dining Table", "dining", 140, 85, 76, 42, "bulky", { volumeM3: 0.9 }),
  item("dining-table-6", "6 Seater Dining Table", "dining", 185, 95, 76, 58, "bulky", { volumeM3: 1.34 }),
  item("dining-chair", "Dining Chair", "dining", 48, 50, 92, 7, "small-item", { volumeM3: 0.22 }),
  item("sideboard", "Sideboard", "dining", 150, 45, 82, 52, "bulky", { volumeM3: 0.55 }),
  item("display-cabinet", "Display Cabinet", "dining", 95, 42, 185, 55, "bulky", { volumeM3: 0.74 }),
  item("dining-rug", "Rug", "dining", 220, 24, 24, 14, "small-item", { volumeM3: 0.13 }),

  // Kitchen (10)
  item("fridge-freezer", "Fridge Freezer", "kitchen", 60, 65, 185, 70, "bulky", { volumeM3: 0.72 }),
  item("washing-machine", "Washing Machine", "kitchen", 60, 60, 85, 68, "bulky", { volumeM3: 0.31 }),
  item("microwave-oven", "Microwave Oven", "kitchen", 52, 40, 32, 14, "small-item", { volumeM3: 0.07 }),
  item("cooker", "Cooker", "kitchen", 60, 62, 90, 58, "bulky", { volumeM3: 0.33 }),
  item("dishwasher", "Dishwasher", "kitchen", 60, 60, 85, 48, "bulky", { volumeM3: 0.31 }),
  item("kitchen-table", "Kitchen Table", "kitchen", 115, 75, 75, 28, "bulky", { volumeM3: 0.65 }),
  item("kitchen-chair", "Dining Chair", "kitchen", 48, 48, 90, 7, "small-item", { volumeM3: 0.21 }),
  item("bin", "Bin", "kitchen", 40, 35, 70, 5, "small-item", { volumeM3: 0.1 }),
  item("ironing-board", "Ironing Board", "kitchen", 135, 38, 10, 6, "small-item", { volumeM3: 0.05 }),
  item("tumble-dryer", "Tumble Dryer", "kitchen", 60, 60, 85, 44, "bulky", { volumeM3: 0.31 }),

  // Bathroom (5)
  item("large-mirror", "Large Mirror", "bathroom", 120, 8, 90, 14, "small-item", { volumeM3: 0.09 }),
  item("small-mirror", "Small Mirror", "bathroom", 65, 6, 55, 6, "small-item", { volumeM3: 0.02 }),
  item("bathroom-rug", "Rug", "bathroom", 90, 15, 15, 3, "small-item", { volumeM3: 0.02 }),
  item("bathroom-cabinet", "Bathroom Cabinet", "bathroom", 55, 30, 85, 18, "small-item", { volumeM3: 0.14 }),
  item("bath-tub", "Bath Tub", "bathroom", 170, 72, 58, 48, "bulky", { volumeM3: 0.71 }),

  // Garden (7)
  item("garden-table", "Garden Table", "garden", 150, 90, 74, 28, "bulky", { volumeM3: 1.0 }),
  item("garden-chair", "Garden Chair", "garden", 60, 60, 85, 7, "small-item", { volumeM3: 0.31 }),
  item("lawn-mower", "Lawn Mower", "garden", 95, 48, 48, 22, "small-item", { volumeM3: 0.22 }),
  item("tool-box", "Tool Box", "garden", 55, 28, 30, 16, "small-item", { volumeM3: 0.05 }),
  item("garden-bench", "Bench", "garden", 135, 60, 85, 26, "bulky", { volumeM3: 0.69 }),
  item("parasol", "Parasol", "garden", 220, 18, 18, 10, "small-item", { volumeM3: 0.07 }),
  item("bicycle", "Bicycle", "garden", 175, 45, 105, 15, "bulky", { volumeM3: 0.83 }),

  // Boxes & Bags (6)
  item("large-box", "Large Box", "boxes", 50, 50, 50, 18, "large-box", {
    subtitle: "Approx. 50 x 50 x 50 cm",
    volumeM3: 0.13,
    isBox: true,
  }),
  item("medium-box", "Medium Box", "boxes", 45, 45, 35, 14, "medium-box", {
    subtitle: "Approx. 45 x 45 x 35 cm",
    volumeM3: 0.07,
    isBox: true,
  }),
  item("small-box", "Small Box", "boxes", 40, 30, 30, 10, "small-item", {
    subtitle: "Approx. 40 x 30 x 30 cm",
    volumeM3: 0.04,
    isBox: true,
  }),
  item("wardrobe-box", "Wardrobe Box", "boxes", 51, 51, 122, 20, "large-box", {
    subtitle: "Approx. 51 x 51 x 122 cm",
    volumeM3: 0.32,
    isBox: true,
  }),
  item("suitcase", "Suitcase", "boxes", 75, 48, 30, 22, "large-box", {
    subtitle: "Large hold suitcase",
    volumeM3: 0.11,
    isBox: false,
  }),
  item("bag", "Bag", "boxes", 55, 35, 30, 10, "small-item", {
    subtitle: "Holdall / packed bag",
    volumeM3: 0.06,
    isBox: false,
  }),

  // Extra searchable items (including specialty/heavy items)
  item("upright-piano", "Upright Piano", "living", 150, 62, 120, 220, "bulky", {
    subtitle: "Specialist heavy item (>100kg)",
    volumeM3: 1.12,
    isSpecialtyHeavy: true,
    searchOnly: true,
  }),
  item("heavy-safe", "Safe (Heavy / >100kg)", "bedrooms", 60, 55, 75, 140, "bulky", {
    subtitle: "Specialist heavy item (>100kg)",
    volumeM3: 0.25,
    isSpecialtyHeavy: true,
    searchOnly: true,
  }),
  item("corner-sofa", "Corner Sofa", "living", 260, 165, 85, 95, "bulky", {
    volumeM3: 2.4,
    searchOnly: true,
  }),
  item("treadmill", "Treadmill", "garden", 180, 82, 135, 85, "bulky", {
    volumeM3: 1.2,
    searchOnly: true,
  }),
  item("chest-freezer", "Chest Freezer", "kitchen", 110, 65, 85, 52, "bulky", {
    volumeM3: 0.61,
    searchOnly: true,
  }),
  item("cot-crib", "Cot / Baby Crib", "bedrooms", 140, 75, 90, 26, "bulky", {
    volumeM3: 0.55,
    searchOnly: true,
  }),
  item("filing-cabinet", "Filing Cabinet", "living", 48, 62, 132, 42, "bulky", {
    volumeM3: 0.39,
    searchOnly: true,
  }),
  item("bbq-grill", "BBQ Grill", "garden", 130, 58, 112, 36, "bulky", {
    volumeM3: 0.65,
    searchOnly: true,
  }),
];

export const INVENTORY_CATALOG_BY_ID: Record<string, InventoryCatalogItem> =
  Object.fromEntries(INVENTORY_CATALOG_ITEMS.map((entry) => [entry.id, entry]));

export const PROPERTY_INVENTORY_PRESETS: Record<
  PropertySizeId,
  Array<{ itemId: string; qty: number }>
> = {
  "studio-1bed": [
    { itemId: "double-bed-mattress", qty: 1 },
    { itemId: "chest-of-drawers", qty: 1 },
    { itemId: "bedside-table", qty: 1 },
    { itemId: "two-seater-sofa", qty: 1 },
    { itemId: "small-tv", qty: 1 },
    { itemId: "coffee-table", qty: 1 },
    { itemId: "fridge-freezer", qty: 1 },
    { itemId: "microwave-oven", qty: 1 },
    { itemId: "large-box", qty: 5 },
    { itemId: "medium-box", qty: 4 },
    { itemId: "suitcase", qty: 1 },
  ],
  "2bed": [
    { itemId: "double-bed-mattress", qty: 2 },
    { itemId: "double-wardrobe", qty: 2 },
    { itemId: "chest-of-drawers", qty: 2 },
    { itemId: "bedside-table", qty: 2 },
    { itemId: "two-seater-sofa", qty: 1 },
    { itemId: "armchair", qty: 1 },
    { itemId: "coffee-table", qty: 1 },
    { itemId: "large-tv", qty: 1 },
    { itemId: "tv-stand", qty: 1 },
    { itemId: "dining-table-4", qty: 1 },
    { itemId: "fridge-freezer", qty: 1 },
    { itemId: "washing-machine", qty: 1 },
    { itemId: "microwave-oven", qty: 1 },
    { itemId: "bin", qty: 1 },
    { itemId: "ironing-board", qty: 1 },
    { itemId: "large-box", qty: 15 },
    { itemId: "medium-box", qty: 10 },
    { itemId: "suitcase", qty: 2 },
  ],
  "3bed": [
    { itemId: "kingsize-bed-mattress", qty: 1 },
    { itemId: "double-bed-mattress", qty: 1 },
    { itemId: "single-bed-mattress", qty: 1 },
    { itemId: "double-wardrobe", qty: 2 },
    { itemId: "single-wardrobe", qty: 1 },
    { itemId: "chest-of-drawers", qty: 3 },
    { itemId: "bedside-table", qty: 4 },
    { itemId: "three-seater-sofa", qty: 1 },
    { itemId: "armchair", qty: 2 },
    { itemId: "coffee-table", qty: 1 },
    { itemId: "large-tv", qty: 1 },
    { itemId: "tv-stand", qty: 1 },
    { itemId: "bookcase", qty: 2 },
    { itemId: "desk", qty: 1 },
    { itemId: "office-chair", qty: 1 },
    { itemId: "dining-table-6", qty: 1 },
    { itemId: "dining-chair", qty: 6 },
    { itemId: "sideboard", qty: 1 },
    { itemId: "fridge-freezer", qty: 1 },
    { itemId: "washing-machine", qty: 1 },
    { itemId: "tumble-dryer", qty: 1 },
    { itemId: "microwave-oven", qty: 1 },
    { itemId: "bin", qty: 1 },
    { itemId: "ironing-board", qty: 1 },
    { itemId: "large-box", qty: 20 },
    { itemId: "medium-box", qty: 12 },
    { itemId: "wardrobe-box", qty: 2 },
    { itemId: "suitcase", qty: 2 },
  ],
  "4bed-plus": [
    { itemId: "kingsize-bed-mattress", qty: 2 },
    { itemId: "double-bed-mattress", qty: 2 },
    { itemId: "double-wardrobe", qty: 3 },
    { itemId: "chest-of-drawers", qty: 4 },
    { itemId: "bedside-table", qty: 6 },
    { itemId: "three-seater-sofa", qty: 1 },
    { itemId: "two-seater-sofa", qty: 1 },
    { itemId: "armchair", qty: 2 },
    { itemId: "coffee-table", qty: 1 },
    { itemId: "large-tv", qty: 2 },
    { itemId: "tv-stand", qty: 1 },
    { itemId: "bookcase", qty: 3 },
    { itemId: "desk", qty: 2 },
    { itemId: "office-chair", qty: 2 },
    { itemId: "dining-table-6", qty: 1 },
    { itemId: "dining-chair", qty: 6 },
    { itemId: "sideboard", qty: 1 },
    { itemId: "fridge-freezer", qty: 1 },
    { itemId: "washing-machine", qty: 1 },
    { itemId: "tumble-dryer", qty: 1 },
    { itemId: "dishwasher", qty: 1 },
    { itemId: "garden-table", qty: 1 },
    { itemId: "garden-chair", qty: 4 },
    { itemId: "bicycle", qty: 2 },
    { itemId: "large-box", qty: 28 },
    { itemId: "medium-box", qty: 15 },
    { itemId: "wardrobe-box", qty: 3 },
    { itemId: "suitcase", qty: 3 },
  ],
  commercial: [
    { itemId: "desk", qty: 6 },
    { itemId: "office-chair", qty: 6 },
    { itemId: "filing-cabinet", qty: 4 },
    { itemId: "bookcase", qty: 4 },
    { itemId: "large-tv", qty: 1 },
    { itemId: "large-box", qty: 15 },
  ],
};

export interface InventoryRoomGroup {
  roomId: RoomId | "custom";
  label: string;
  totalItems: number;
  items: Array<{
    key: string;
    name: string;
    qty: number;
    volumeM3: number;
    isCustom: boolean;
    isSpecialtyHeavy: boolean;
  }>;
}

export interface InventorySummaryMetrics {
  totalItems: number;
  totalVolumeM3: number;
  hasSpecialtyHeavyItem: boolean;
  roomGroups: InventoryRoomGroup[];
}

export function buildPresetInventoryMap(
  propertySizeId: PropertySizeId
): Record<string, InventoryEntry> {
  const preset = PROPERTY_INVENTORY_PRESETS[propertySizeId] || PROPERTY_INVENTORY_PRESETS["2bed"];
  const map: Record<string, InventoryEntry> = {};
  for (const row of preset) {
    if (INVENTORY_CATALOG_BY_ID[row.itemId]) {
      map[row.itemId] = { itemId: row.itemId, qty: row.qty };
    }
  }
  return map;
}

export function calculateEntryUnitVolumeM3(
  baseItem: Pick<InventoryCatalogItem, "lengthCm" | "widthCm" | "heightCm" | "volumeM3">,
  entry?: Partial<Pick<InventoryEntry, "lengthCm" | "widthCm" | "heightCm">>
): number {
  if (
    entry?.lengthCm &&
    entry?.widthCm &&
    entry?.heightCm &&
    entry.lengthCm > 0 &&
    entry.widthCm > 0 &&
    entry.heightCm > 0
  ) {
    return (entry.lengthCm * entry.widthCm * entry.heightCm) / 1_000_000;
  }
  return baseItem.volumeM3;
}

export function calculateInventoryMetrics(
  inventory: Record<string, InventoryEntry>,
  customItems: CustomInventoryEntry[]
): InventorySummaryMetrics {
  const byRoom = new Map<RoomId | "custom", InventoryRoomGroup>();

  for (const room of ROOM_CATEGORIES) {
    byRoom.set(room.id, {
      roomId: room.id,
      label: room.label,
      totalItems: 0,
      items: [],
    });
  }
  byRoom.set("custom", {
    roomId: "custom",
    label: "Custom Items",
    totalItems: 0,
    items: [],
  });

  let totalItems = 0;
  let totalVolumeM3 = 0;
  let hasSpecialtyHeavyItem = false;

  for (const entry of Object.values(inventory)) {
    if (!entry || entry.qty <= 0) continue;
    const cat = INVENTORY_CATALOG_BY_ID[entry.itemId];
    if (!cat) continue;

    const unitVol = calculateEntryUnitVolumeM3(cat, entry);
    const weightKg = entry.weightKg ?? cat.weightKg;
    const isHeavy = Boolean(cat.isSpecialtyHeavy) || weightKg > 100;
    if (isHeavy) hasSpecialtyHeavyItem = true;

    totalItems += entry.qty;
    totalVolumeM3 += unitVol * entry.qty;

    const group = byRoom.get(cat.roomId);
    if (group) {
      group.totalItems += entry.qty;
      group.items.push({
        key: cat.id,
        name: cat.name,
        qty: entry.qty,
        volumeM3: Math.round(unitVol * entry.qty * 100) / 100,
        isCustom: false,
        isSpecialtyHeavy: isHeavy,
      });
    }
  }

  for (const custom of customItems) {
    if (!custom || custom.qty <= 0) continue;
    const unitVol = Math.max(
      0.01,
      (custom.lengthCm * custom.widthCm * custom.heightCm) / 1_000_000
    );
    const isHeavy = Boolean(custom.isSpecialtyHeavy) || custom.weightKg > 100;
    if (isHeavy) hasSpecialtyHeavyItem = true;

    totalItems += custom.qty;
    totalVolumeM3 += unitVol * custom.qty;

    const group = byRoom.get("custom");
    if (group) {
      group.totalItems += custom.qty;
      group.items.push({
        key: custom.id,
        name: custom.name,
        qty: custom.qty,
        volumeM3: Math.round(unitVol * custom.qty * 100) / 100,
        isCustom: true,
        isSpecialtyHeavy: isHeavy,
      });
    }
  }

  const roomGroups = Array.from(byRoom.values()).filter((g) => g.totalItems > 0);

  return {
    totalItems,
    totalVolumeM3: Math.round(totalVolumeM3 * 10) / 10,
    hasSpecialtyHeavyItem,
    roomGroups,
  };
}

export function formatInventoryTextSummary(metrics: InventorySummaryMetrics): string {
  if (metrics.totalItems === 0) return "No inventory items selected";
  const parts = metrics.roomGroups.map((group) => {
    const itemsText = group.items.map((it) => `${it.qty}x ${it.name}`).join(", ");
    return `${group.label} (${group.totalItems}): ${itemsText}`;
  });
  return `Total: ${metrics.totalItems} items (~${metrics.totalVolumeM3} m³) — ${parts.join(" | ")}`;
}

export interface InventoryPricingCounts {
  bulkyItemCount: number;
  largeBoxCount: number;
  mediumBoxCount: number;
  smallBoxOrItemCount: number;
  totalBoxCount: number;
  activeRoomCount: number;
}

export function classifyCustomItemPricing(
  custom: Pick<CustomInventoryEntry, "lengthCm" | "widthCm" | "heightCm" | "weightKg">
): InventoryPricingClass {
  const unitVol =
    (Math.max(0, custom.lengthCm) *
      Math.max(0, custom.widthCm) *
      Math.max(0, custom.heightCm)) /
    1_000_000;
  const maxSide = Math.max(custom.lengthCm, custom.widthCm, custom.heightCm);
  if (unitVol >= 0.3 || maxSide >= 90 || custom.weightKg >= 25) {
    return "bulky";
  }
  if (unitVol >= 0.1) return "large-box";
  if (unitVol >= 0.05) return "medium-box";
  return "small-item";
}

export function summarizeInventoryForPricing(
  inventory: Record<string, InventoryEntry>,
  customItems: CustomInventoryEntry[]
): InventoryPricingCounts {
  let bulkyItemCount = 0;
  let largeBoxCount = 0;
  let mediumBoxCount = 0;
  let smallBoxOrItemCount = 0;
  let totalBoxCount = 0;
  const activeRooms = new Set<RoomId>();

  for (const entry of Object.values(inventory)) {
    if (!entry || entry.qty <= 0) continue;
    const cat = INVENTORY_CATALOG_BY_ID[entry.itemId];
    if (!cat) continue;

    if (cat.roomId !== "boxes") {
      activeRooms.add(cat.roomId);
    }

    if (cat.pricingClass === "bulky") bulkyItemCount += entry.qty;
    else if (cat.pricingClass === "large-box") largeBoxCount += entry.qty;
    else if (cat.pricingClass === "medium-box") mediumBoxCount += entry.qty;
    else smallBoxOrItemCount += entry.qty;

    if (cat.isBox) totalBoxCount += entry.qty;
  }

  for (const custom of customItems) {
    if (!custom || custom.qty <= 0) continue;
    const cls = classifyCustomItemPricing(custom);
    if (cls === "bulky") bulkyItemCount += custom.qty;
    else if (cls === "large-box") largeBoxCount += custom.qty;
    else if (cls === "medium-box") mediumBoxCount += custom.qty;
    else smallBoxOrItemCount += custom.qty;
  }

  return {
    bulkyItemCount,
    largeBoxCount,
    mediumBoxCount,
    smallBoxOrItemCount,
    totalBoxCount,
    activeRoomCount: activeRooms.size,
  };
}

export function summarizeInventoryJsonForPricing(
  inventoryJson: string | null | undefined
): InventoryPricingCounts | null {
  if (!inventoryJson) return null;
  try {
    const parsed = JSON.parse(inventoryJson) as InventoryRoomGroup[];
    if (!Array.isArray(parsed)) return null;

    let bulkyItemCount = 0;
    let largeBoxCount = 0;
    let mediumBoxCount = 0;
    let smallBoxOrItemCount = 0;
    let totalBoxCount = 0;
    const activeRooms = new Set<string>();

    for (const group of parsed) {
      if (!group || !Array.isArray(group.items)) continue;
      if (
        group.roomId &&
        group.roomId !== "boxes" &&
        group.roomId !== "custom" &&
        group.items.some((i) => i && i.qty > 0)
      ) {
        activeRooms.add(group.roomId);
      }

      for (const it of group.items) {
        if (!it || it.qty <= 0) continue;
        const cat = INVENTORY_CATALOG_BY_ID[it.key];
        if (!it.isCustom && cat) {
          if (cat.pricingClass === "bulky") bulkyItemCount += it.qty;
          else if (cat.pricingClass === "large-box") largeBoxCount += it.qty;
          else if (cat.pricingClass === "medium-box") mediumBoxCount += it.qty;
          else smallBoxOrItemCount += it.qty;
          if (cat.isBox) totalBoxCount += it.qty;
        } else {
          const unitVol = (Number(it.volumeM3) || 0) / Math.max(1, it.qty);
          if (it.isSpecialtyHeavy || unitVol >= 0.3) bulkyItemCount += it.qty;
          else if (unitVol >= 0.1) largeBoxCount += it.qty;
          else if (unitVol >= 0.05) mediumBoxCount += it.qty;
          else smallBoxOrItemCount += it.qty;
        }
      }
    }

    return {
      bulkyItemCount,
      largeBoxCount,
      mediumBoxCount,
      smallBoxOrItemCount,
      totalBoxCount,
      activeRoomCount: activeRooms.size,
    };
  } catch {
    return null;
  }
}
