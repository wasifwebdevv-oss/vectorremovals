export interface MoveTypeOption {
  id: "small" | "home" | "long-distance" | "storage";
  title: string;
  subtitle: string;
  description: string;
  priceFrom: string;
  popular?: boolean;
  bullets: string[];
}

export interface ServiceItem {
  slug: string;
  title: string;
  shortDesc: string;
  fullDesc: string;
  image: string;
  quoteType: string;
  bullets: string[];
}

export interface VanGuideItem {
  id: "medium-van" | "lwb-van" | "luton-van" | "multi-van";
  name: string;
  idealFor: string;
  capacity: string;
  dimensions: string;
  rateFrom: string;
  highlights: string[];
  popular?: boolean;
}

export const MOVE_TYPE_CARDS: MoveTypeOption[] = [
  {
    id: "small",
    title: "Small Move & Man and Van",
    subtitle: "Studios, 1-bed flats & single items",
    description:
      "Fast, flexible van and driver (or 1–2 helpers) for student moves, flat shares, and furniture collections.",
    priceFrom: "From £95",
    bullets: [
      "1–2 uniformed movers",
      "Same-day & weekend slots",
      "Protective blankets & straps",
    ],
  },
  {
    id: "home",
    title: "Full Home Removal",
    subtitle: "2 to 5+ bedroom houses & flats",
    description:
      "Complete door-to-door home removals with Luton vans, tail lifts, optional packing, and furniture assembly.",
    priceFrom: "From £240",
    popular: true,
    bullets: [
      "Full crew + Luton tail-lift van",
      "Dismantling & reassembly",
      "Goods in Transit insured",
    ],
  },
  {
    id: "long-distance",
    title: "Long Distance UK Move",
    subtitle: "Nationwide city-to-city relocations",
    description:
      "Dedicated direct-load vans moving you safely between London, Manchester, Birmingham, Edinburgh, and beyond.",
    priceFrom: "Fixed Route Quote",
    bullets: [
      "Dedicated vehicle (no part-load delays)",
      "GPS-tracked direct delivery",
      "Guaranteed arrival window",
    ],
  },
  {
    id: "storage",
    title: "Storage Solutions",
    subtitle: "Short-term & long-term containerised storage",
    description:
      "We collect from your door, store cleanly in our 24/7 CCTV-monitored UK facility, and redeliver when ready.",
    priceFrom: "From £65/mo",
    bullets: [
      "Zero double-handling pickup",
      "Clean, dry, CCTV-secured vaults",
      "Flexible weekly or monthly terms",
    ],
  },
];

export const CORE_SERVICES: ServiceItem[] = [
  {
    slug: "house-removals",
    title: "House Removals",
    shortDesc:
      "Stress-free full-property moves with trained crews, protective wraps, and fixed-price quotes.",
    fullDesc:
      "Whether you are moving out of a two-bed terrace or a five-bedroom family home, our uniformed crew handles everything from careful loading and wardrobe cartons to room-by-room placement at your new address.",
    image: "/images/service-home.jpg",
    quoteType: "home",
    bullets: [
      "Floor, banister, and mattress protection included",
      "Goods in Transit & Public Liability insurance",
      "Flexible key-wait coverage if completion runs late",
      "Fixed transparent quote with no hidden stair fees",
    ],
  },
  {
    slug: "flat-removals",
    title: "Flat & Apartment Moves",
    shortDesc:
      "Experienced with tight stairwells, lift bookings, loading bays, and urban parking permits.",
    fullDesc:
      "Moving out of a city flat requires timing and care. We coordinate around lift restrictions, manage tight hallways without scuffing walls, and choose the right van wheelbase for urban access.",
    image: "/images/hero-movers.jpg",
    quoteType: "small",
    bullets: [
      "Ground to top-floor stair carry specialists",
      "Clear guidance on council parking suspensions",
      "Short-notice & weekend bookings available",
      "Ideal for 1-bed, 2-bed, and studio flats",
    ],
  },
  {
    slug: "storage-solutions",
    title: "Storage Solutions",
    shortDesc:
      "Door-to-vault collection, 24/7 CCTV-monitored indoor storage, and on-demand redelivery.",
    fullDesc:
      "Between house chains, renovating, or decluttering before a sale? Vectoremovals collects straight from your property, blankets and seals your items into clean wooden containers, and delivers them back whenever you need them.",
    image: "/images/service-storage.jpg",
    quoteType: "storage",
    bullets: [
      "Clean, climate-stable indoor storage vaults",
      "24/7 CCTV, intruder alarms & controlled access",
      "No van rental or self-loading required",
      "Short-term chain-break or long-term storage",
    ],
  },
  {
    slug: "office-relocations",
    title: "Office & Commercial Moves",
    shortDesc:
      "Out-of-hours and weekend commercial relocations to keep your business running smoothly.",
    fullDesc:
      "Minimise downtime with planned office moves. We safely transport IT workstations, monitors, filing cabinets, boardroom tables, and stock crates across the UK.",
    image: "/images/hero-movers.jpg",
    quoteType: "office",
    bullets: [
      "Evening & weekend moves to avoid downtime",
      "Anti-static wrapping for screens & IT gear",
      "Crate hire and sequential desk labelling",
      "Full VAT invoices provided for businesses",
    ],
  },
  {
    slug: "packing-unpacking",
    title: "Packing & Unpacking",
    shortDesc:
      "Full or fragile-only packing using double-walled boxes, kraft paper, and bubble wrap.",
    fullDesc:
      "Save days of preparation. Our trained packers arrive with heavy-duty cartons, wardrobe boxes, and acid-free wrapping to safeguard glassware, artwork, mirrors, and kitchenware.",
    image: "/images/service-packing.jpg",
    quoteType: "packing",
    bullets: [
      "Full-home or fragile-items-only options",
      "Double-walled cartons & wardrobe boxes supplied",
      "Room-by-room inventory labelling",
      "Optional unpacking & carton removal",
    ],
  },
  {
    slug: "furniture-assembly",
    title: "Furniture Assembly",
    shortDesc:
      "Careful dismantling and reassembly of beds, wardrobes, dining tables, and modular sofas.",
    fullDesc:
      "Large wardrobes and bed frames rarely clear narrow UK staircases in one piece. Our crew brings the right tools to dismantle items cleanly, bag every bolt, and reassemble them in your new room.",
    image: "/images/service-home.jpg",
    quoteType: "home",
    bullets: [
      "Ottoman beds, bunk beds & sliding wardrobes",
      "Hardware bagged & labelled per item",
      "Protective transit blankets for all panels",
      "Levelled placement in your chosen room",
    ],
  },
  {
    slug: "long-distance",
    title: "Long Distance UK Moves",
    shortDesc:
      "Dedicated direct vans connecting every major UK city with guaranteed delivery dates.",
    fullDesc:
      "Unlike shared-load couriers where your belongings wait in depots, Vectoremovals assigns a dedicated vehicle and crew directly to your move from collection to UK-wide delivery.",
    image: "/images/hero-movers.jpg",
    quoteType: "long-distance",
    bullets: [
      "Direct point-to-point transport across Great Britain",
      "Live driver ETA updates on moving day",
      "Overnight secure parking for multi-day routes",
      "Fixed mileage & fuel included upfront",
    ],
  },
  {
    slug: "waste-clearance",
    title: "House & Clearance Support",
    shortDesc:
      "Licensed clearance of unwanted furniture, garage clutter, and post-move packaging.",
    fullDesc:
      "Need old sofas, appliances, or leftover moving clutter cleared responsibly before handover? We sort for reuse and licensed UK recycling centres so your property is spotless.",
    image: "/images/service-storage.jpg",
    quoteType: "waste",
    bullets: [
      "Single bulky items or full garage/loft clear-outs",
      "Responsible recycling & charity reuse priority",
      "Ideal for end-of-tenancy handovers",
      "Same-day add-on to any removal booking",
    ],
  },
];

export const VAN_SIZE_GUIDE: VanGuideItem[] = [
  {
    id: "medium-van",
    name: "Medium Van (SWB)",
    idealFor: "Student moves, 5–15 boxes & single furniture pieces",
    capacity: "Up to ~6.5 m³ • ~15–20 medium boxes",
    dimensions: "Load length ~2.8m × Height ~1.6m",
    rateFrom: "From £95",
    highlights: [
      "Easy urban street parking",
      "Fits a single mattress, desk & boxes",
      "Driver or Driver + 1 Helper",
    ],
  },
  {
    id: "lwb-van",
    name: "Large Van (LWB)",
    idealFor: "Studio flats & 1-bedroom apartments",
    capacity: "Up to ~13 m³ • ~30–40 boxes + appliances",
    dimensions: "Load length ~4.0m × Height ~1.9m",
    rateFrom: "From £135",
    highlights: [
      "Fits sofa, double bed, wardrobe & white goods",
      "Fast loading for flat moves",
      "1 or 2 experienced helpers",
    ],
  },
  {
    id: "luton-van",
    name: "Luton Box Van (Tail Lift)",
    idealFor: "2 to 3-bedroom homes & full office moves",
    capacity: "Up to ~20 m³ • ~60–80 boxes + furniture",
    dimensions: "Box body ~4.1m × Width 2.0m × Height 2.1m",
    rateFrom: "From £220",
    popular: true,
    highlights: [
      "Hydraulic tail lift for heavy appliances",
      "Square box shape stacks safely to ceiling",
      "2–3 uniformed crew + full blankets",
    ],
  },
  {
    id: "multi-van",
    name: "Multi-Van / Full Fleet",
    idealFor: "4 to 5+ bedroom houses & large offices",
    capacity: "40+ m³ • Dedicated multi-crew team",
    dimensions: "2+ Luton vans tailored to your inventory",
    rateFrom: "Custom Fixed Quote",
    highlights: [
      "Dedicated move coordinator",
      "Optional day-before full packing",
      "Storage vault backup if keys delay",
    ],
  },
];
