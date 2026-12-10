export interface MoveTypeOption {
  id: "studio-1bed" | "2bed" | "3bed" | "commercial";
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
  id: "luton-15" | "maxi-18" | "lorry-30" | "bespoke-4bed";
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
    id: "studio-1bed",
    title: "Studio & 1-Bed Moves",
    subtitle: "Studios, flat shares & 1-bed homes",
    description:
      "Fixed-price moves with 2 trained movers and a 3.5t Luton van (15 m³ usable loading space), including 5 large furniture items and boxes.",
    priceFrom: "From £275",
    bullets: [
      "2 uniformed movers + 1 Luton Van (3.5t)",
      "15 m³ usable space • 5 large items included",
      "First 15 miles free • 20% refundable deposit",
    ],
  },
  {
    id: "2bed",
    title: "2-Bed Home Removal",
    subtitle: "2-bedroom flats, terraces & houses",
    description:
      "Dedicated door-to-door removals with 2–3 crew, 18 m³ usable Luton / Maxi capacity, 7 large items included, and one-click +£200 extra van option.",
    priceFrom: "From £375",
    popular: true,
    bullets: [
      "2–3 crew + Luton / Maxi Van (18 m³ usable)",
      "7 large furniture items included (+£35 extra)",
      "Add +1 Van & Mover for +£200 if needed",
    ],
  },
  {
    id: "3bed",
    title: "3-Bed House Removal",
    subtitle: "Full 3-bedroom family homes",
    description:
      "High-capacity moves with a 3-person crew, 2 Luton vans or a 7.5t lorry (30 m³ usable space), 9 large items included, and optional full packing.",
    priceFrom: "From £500",
    bullets: [
      "3 crew + 2 Lutons or 7.5t lorry (30 m³ usable)",
      "9 large furniture items included (+£35 extra)",
      "15% refundable deposit • Optional Full Pack (+£450)",
    ],
  },
  {
    id: "commercial",
    title: "4+ Bed & Office / UK",
    subtitle: "Large homes, offices & Nationwide UK",
    description:
      "Tailored fixed-price video or site surveys for 4+ bedroom homes, business relocations, pianos or safes (>100kg), and UK-wide partner routes.",
    priceFrom: "Bespoke Fixed Quote",
    bullets: [
      "Fast WhatsApp video or coordinator survey",
      "Heavy piano, safe & marble item handling",
      "Dedicated vehicle — never mixed part-loads",
    ],
  },
];

export const CORE_SERVICES: ServiceItem[] = [
  {
    slug: "house-removals",
    title: "House Removals (2–4+ Bed)",
    shortDesc:
      "Fixed inventory-based home moves sized to honest usable Luton & 7.5t space (18–30+ m³), with £50,000 transit cover and clear stair rates.",
    fullDesc:
      "Moving a 2-bed terrace or a busy family house works best when van capacity is calculated honestly before moving day. Tick off your furniture in our room-by-room list to track live van fill in cubic metres, with a dedicated 2–3 mover crew equipped with quilted blankets, mattress covers, and ratchet straps.",
    image: "/images/service-home.jpg",
    quoteType: "2bed",
    bullets: [
      "From £375 (2-Bed, 7 large items included) & £500 (3-Bed, 9 included)",
      "Add an extra Luton van & mover for +£200 (+15 m³) if your load grows",
      "Fixed stair fees locked upfront — no hourly stair meter",
      "Protected up to £50,000 Goods in Transit as standard",
    ],
  },
  {
    slug: "flat-removals",
    title: "Studio & 1-Bed Flat Moves",
    shortDesc:
      "Tail-lift Luton 3.5t moves (15 m³ usable space) from £275 with 2 experienced movers who handle staircases, lift slots, and city streets.",
    fullDesc:
      "Instead of cramming a flat into a cramped short-wheelbase van and making two trips, every Studio & 1-Bed booking includes a square-bodied 3.5t Luton van with tail lift (15 m³ usable loading space), 2 uniformed movers, and 5 large furniture items included from £275.",
    image: "/images/hero-movers.jpg",
    quoteType: "studio-1bed",
    bullets: [
      "Fixed tier from £275 with 5 large items & first 15 miles included",
      "20% refundable deposit — remaining 80% paid on move day",
      "Built for top-floor tenements, city flats & concierge lift windows",
      "Dedicated local crew — never shared with another customer's load",
    ],
  },
  {
    slug: "packing-materials",
    title: "Full Packing & Materials",
    shortDesc:
      "Upgrade to Full Pack & Move (+£250 to +£450) in the Packages step — including double-walled boxes, bubble wrap, tape, and fragile wrapping.",
    fullDesc:
      "Skip weeks of sourcing cartons and wrapping glassware yourself. Compare Standard Removal side-by-side with Full Pack & Move after entering your inventory: our crew supplies double-walled boxes, kraft paper, and protective wrap and packs your home room by room.",
    image: "/images/service-packing.jpg",
    quoteType: "packing",
    bullets: [
      "Clear flat upgrades: +£250 (1-Bed), +£350 (2-Bed), +£450 (3-Bed)",
      "Double-walled boxes, bubble wrap, kraft paper & tape included",
      "Careful protection for kitchenware, mirrors, frames & electronics",
      "Room-by-room box labelling for straightforward unpacking",
    ],
  },
  {
    slug: "furniture-assembly",
    title: "Furniture Dismantling & Assembly",
    shortDesc:
      "Straightforward £35-per-item dismantling and reassembly for ottoman beds, large wardrobes, dining tables, and modular sofas.",
    fullDesc:
      "Choose exactly how many bulky items need dismantling (up to 15 items at £35 each) in the Optional Extras panel on our Packages step. Our crew brings full toolkits, bags and labels every screw by item, wraps panels in padded blankets, and rebuilds everything in your new room.",
    image: "/images/service-home.jpg",
    quoteType: "2bed",
    bullets: [
      "Flat £35 per dismantled & reassembled furniture item",
      "Ottoman beds, sliding wardrobes & dining tables covered",
      "Bolts, brackets & fittings bagged and labelled individually",
      "Every panel blanket-wrapped before leaving the property",
    ],
  },
  {
    slug: "long-distance-specialist",
    title: "Long Distance & Specialist Items",
    shortDesc:
      "Direct UK moves across Scotland, England & Wales (first 15 miles free) plus senior coordinator surveys for pianos, safes & marble >100kg.",
    fullDesc:
      "Relocating between Edinburgh, Glasgow, London, Manchester, or further afield? Routes starting in Central Belt Scotland or Greater London calculate online at any UK mileage with the first 15 miles free, while pianos, safes, and 4+ bed properties route to a senior coordinator for an accurate bespoke fixed quote.",
    image: "/images/hero-movers.jpg",
    quoteType: "3bed",
    bullets: [
      "Dedicated vehicles straight from A to B — zero depot handoffs",
      "First 15 miles included free; clear per-mile pricing beyond",
      "Specialist handling & video surveys for pianos, safes & >100kg items",
      "Scotland ↔ London long-haul corridor specialists",
    ],
  },
  {
    slug: "commercial-and-clearance",
    title: "Office Moves & Pre-Move Clearance",
    shortDesc:
      "Planned office & commercial relocations plus optional Pre-Move Furniture Clearance so old sofas, beds & appliances are cleared before move day.",
    fullDesc:
      "Keep downtime low on commercial relocations with a tailored move plan, or tick our Pre-Move Clearance option (£0 added today) in the Packages step so unwanted sofas, mattresses, and white goods are cleared separately before your moving crew arrives.",
    image: "/images/hero-movers.jpg",
    quoteType: "commercial",
    bullets: [
      "Tailored out-of-hours & weekend office move scheduling",
      "Desks, IT screens, boardroom tables & archives protected",
      "Optional Pre-Move Clearance check in the quote builder (£0 upfront)",
      "Clean VAT invoices & responsible UK disposal sorting",
    ],
  },
];

export const VAN_SIZE_GUIDE: VanGuideItem[] = [
  {
    id: "luton-15",
    name: "Luton Box Van (3.5t)",
    idealFor: "Studio & 1-bedroom flats",
    capacity: "15 m³ Usable Space • 2 Uniformed Crew",
    dimensions: "Tail-lift Luton van • Includes 5 large furniture items",
    rateFrom: "From £275",
    highlights: [
      "First 15 driving miles included (£1.80/mi after)",
      "Add Full Packing & Materials for +£250",
      "20% refundable deposit • £50,000 transit cover",
    ],
  },
  {
    id: "maxi-18",
    name: "Luton / Maxi Van Setup",
    idealFor: "2-bedroom flats & terraced houses",
    capacity: "18 m³ Usable Space • 2–3 Crew • 7 Large Items",
    dimensions: "Extended high-volume Luton fit • Smooth single trip",
    rateFrom: "From £375",
    popular: true,
    highlights: [
      "Need extra room? Add +1 Luton Van & Mover (+15 m³) for +£200",
      "Fixed Stair Fee — No Hourly Stair Meter",
      "Add Full Packing & Materials for +£350",
    ],
  },
  {
    id: "lorry-30",
    name: "2× Lutons or 7.5t Lorry",
    idealFor: "3-bedroom family homes",
    capacity: "30 m³ Usable Space • 3 Crew • 9 Large Items",
    dimensions: "Dual Luton team or single 7.5t tail-lift truck",
    rateFrom: "From £500",
    highlights: [
      "First 15 driving miles included (£2.40/mi after)",
      "15% refundable deposit — balance on move day",
      "Add Full Packing (+£450) & £35/item dismantling",
    ],
  },
  {
    id: "bespoke-4bed",
    name: "Multi-Van & 7.5t Bespoke",
    idealFor: "4+ bedroom homes, full lofts & offices",
    capacity: "30+ m³ Usable • Dedicated Coordinator",
    dimensions: "Fleet sized via quick video or site survey",
    rateFrom: "Bespoke Quote",
    highlights: [
      "Fast 2-minute WhatsApp video walkthrough available",
      "Pianos, safes & heavy items over 100kg covered",
      "Direct UK-wide dedicated transport — never shared",
    ],
  },
];
