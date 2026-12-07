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
  id: "luton-18" | "maxi-25" | "lorry-35" | "bespoke-4bed";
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
      "Fast fixed-price moves with 2 trained movers and a 3.5t Luton box van (up to 18 m³) including up to 5 bulky items.",
    priceFrom: "From £275",
    bullets: [
      "2 uniformed movers + 1 Luton 3.5t",
      "Includes 5 bulky items (+£35 extra)",
      "20% refundable hold • £0/room fee",
    ],
  },
  {
    id: "2bed",
    title: "2-Bed Home Removal",
    subtitle: "2-bedroom flats, terraces & houses",
    description:
      "Complete door-to-door removals up to 25 m³ with Luton / Maxi capacity, 7 bulky items included, and optional packing.",
    priceFrom: "From £375",
    popular: true,
    bullets: [
      "2–3 crew + Luton / Maxi up to 25 m³",
      "Includes 7 bulky items (+£35 extra)",
      "£50,000 Goods in Transit cover",
    ],
  },
  {
    id: "3bed",
    title: "3-Bed House Removal",
    subtitle: "Full 3-bedroom family homes",
    description:
      "Multi-room capacity up to 35 m³ with a 3-person crew, 2 Luton vans or 7.5t lorry, and up to 9 bulky items included.",
    priceFrom: "From £500",
    bullets: [
      "3 crew + 2 Lutons or 7.5t lorry (35 m³)",
      "Includes 9 bulky items (+£35 extra)",
      "15% booking hold • Optional Full Pack",
    ],
  },
  {
    id: "commercial",
    title: "4+ Bed & Office / UK",
    subtitle: "Large homes, offices & Nationwide UK",
    description:
      "Bespoke fixed survey quotes for 4+ bed properties, commercial offices, heavy pianos/safes, and partner pickups outside Scotland & London.",
    priceFrom: "Bespoke Fixed Quote",
    bullets: [
      "Fast video or business move survey",
      "Heavy piano, safe & marble handling",
      "Dedicated Nationwide Partner Dispatch",
    ],
  },
];

export const CORE_SERVICES: ServiceItem[] = [
  {
    slug: "house-removals",
    title: "House Removals (2–4+ Bed)",
    shortDesc:
      "Fixed inventory-based home moves with Luton 3.5t & 7.5t fleets, £50,000 transit cover, and transparent floor pricing.",
    fullDesc:
      "Whether moving a 2-bed terrace or a large family home, our room-by-room quote engine calculates exact cubic volume upfront and assigns 2 to 3 uniformed movers with quilted wraps, mattress covers, and ratchet straps.",
    image: "/images/service-home.jpg",
    quoteType: "2bed",
    bullets: [
      "From £375 (2-Bed, 7 bulky included) & £500 (3-Bed, 9 bulky included)",
      "4+ bed homes handled via fast video survey",
      "Fixed Stair Fee — No Hourly Stair Meter",
      "Protected by £50,000 Goods in Transit cover",
    ],
  },
  {
    slug: "flat-removals",
    title: "Studio & 1-Bed Flat Moves",
    shortDesc:
      "Purpose-built 18 m³ Luton tail-lift moves from £275 with 2 experienced movers who handle stairs and lift bookings smoothly.",
    fullDesc:
      "Instead of squeezing your flat into an undersized short-wheelbase van, every Studio & 1-Bed booking starts with a square-bodied Luton 3.5t van and 2 trained movers (from £275 Fixed Tier or £100 callout + £35/bulky in Manual Builder) so everything loads in one smooth trip.",
    image: "/images/hero-movers.jpg",
    quoteType: "studio-1bed",
    bullets: [
      "Fixed baseline from £275 including 5 bulky items (£250 manual floor)",
      "20% Vecto booking hold — remaining 80% paid to crew on move day",
      "Built for tenements, city blocks & narrow staircases",
      "Instant online Stripe booking across Central Belt Scotland & Greater London",
    ],
  },
  {
    slug: "packing-materials",
    title: "Full Packing & Materials",
    shortDesc:
      "Optional complete packing upgrade (+£250 to +£450) including heavy-duty boxes, bubble wrap, tape, and fragile care.",
    fullDesc:
      "Save days of preparation by upgrading from Essential Self-Pack to our Full Packing & Materials tier inside Step 3 of the quote builder. Our crew brings double-walled cartons, kraft paper, and protective wrapping for every room.",
    image: "/images/service-packing.jpg",
    quoteType: "packing",
    bullets: [
      "Transparent tier pricing: +£250 (1-Bed), +£350 (2-Bed), +£450 (3-Bed)",
      "All cartons, wrapping paper & packing tape included",
      "Dedicated care for glassware, mirrors & electronics",
      "Room-by-room box labelling for easy unpacking",
    ],
  },
  {
    slug: "furniture-assembly",
    title: "Furniture Dismantling & Assembly",
    shortDesc:
      "Clean £35-per-item dismantling and reassembly for ottoman beds, wardrobes, dining tables, and modular sofas.",
    fullDesc:
      "Select exact dismantling quantities (up to 15 items at £35 each) during Step 3 of your quote. Our movers bring full toolkits, bag every bolt by item, protect panels in transit blankets, and reassemble everything in your chosen room.",
    image: "/images/service-home.jpg",
    quoteType: "2bed",
    bullets: [
      "Flat £35 per dismantled & reassembled item",
      "Beds, sliding wardrobes & dining tables covered",
      "Screws & fittings bagged and labelled individually",
      "Panels blanket-wrapped before leaving the property",
    ],
  },
  {
    slug: "long-distance-specialist",
    title: "Long Distance & Specialist Items",
    shortDesc:
      "Dedicated long-distance UK moves across England, Scotland & Wales plus bespoke video surveys for pianos, safes & marble.",
    fullDesc:
      "Moving between Edinburgh, Glasgow, London, Manchester, or anywhere across Great Britain? Or transporting uprights, grand pianos, safes, or marble tables over 100kg? Routes from Scotland or London price instantly at any mileage, and bespoke loads go straight to senior coordinators.",
    image: "/images/hero-movers.jpg",
    quoteType: "3bed",
    bullets: [
      "Direct dedicated vehicles across England, Scotland & Wales",
      "Scotland ↔ London long-haul corridor expertise",
      "Specialist heavy item (>100kg) survey & handling gear",
      "No mixed part-load depot handoffs",
    ],
  },
  {
    slug: "commercial-and-clearance",
    title: "Office Moves & Pre-Move Clearance",
    shortDesc:
      "Dedicated commercial office relocations plus optional Pre-Move Furniture Clearance for unwanted sofas, beds & appliances.",
    fullDesc:
      "Keep your business relocation moving on time with bespoke commercial move surveys, or tick Pre-Move Furniture Clearance in Step 3 of any home quote so our sister clearance team removes old furniture before moving day.",
    image: "/images/hero-movers.jpg",
    quoteType: "commercial",
    bullets: [
      "Bespoke commercial & office relocation quotes",
      "IT desk, filing & boardroom furniture protection",
      "Optional Pre-Move Furniture Clearance cross-sell in quote builder",
      "Licensed responsible disposal & reuse sorting",
    ],
  },
];

export const VAN_SIZE_GUIDE: VanGuideItem[] = [
  {
    id: "luton-18",
    name: "Luton Box Van (3.5t)",
    idealFor: "Studio & 1-bedroom flats",
    capacity: "Up to 18 m³ • 2 Uniformed Crew",
    dimensions: "Tail-lift box body • Single-trip 1-bed capacity",
    rateFrom: "From £275",
    highlights: [
      "Or Manual Builder: £100 callout + £35/bulky (£250 floor)",
      "Boxes: £4 Large • £3 Medium • £2 Small",
      "Quilted blankets, straps & £50k cover",
    ],
  },
  {
    id: "maxi-25",
    name: "Luton / Maxi Allocation",
    idealFor: "2-bedroom flats & terraced houses",
    capacity: "Up to 25 m³ • Includes 7 Bulky Items",
    dimensions: "Extended high-volume Luton / multi-van fit",
    rateFrom: "From £375",
    popular: true,
    highlights: [
      "Or Manual Builder: £130 callout + £35/bulky",
      "Fixed Stair Fee — No Hourly Stair Meter",
      "Optional Full Packing upgrade (+£350)",
    ],
  },
  {
    id: "lorry-35",
    name: "2× Luton or 7.5t Lorry",
    idealFor: "3-bedroom family homes",
    capacity: "Up to 35 m³ • Includes 9 Bulky Items",
    dimensions: "Dual Luton fleet or single 7.5t tail-lift truck",
    rateFrom: "From £500",
    highlights: [
      "Or Manual Builder: £185 callout + £35/bulky",
      "15% refundable Stripe hold in Scotland",
      "Optional Full Packing (+£450) & dismantling",
    ],
  },
  {
    id: "bespoke-4bed",
    name: "7.5t Lorry / Multi-Vehicle",
    idealFor: "4+ bedroom houses, lofts & offices",
    capacity: "35+ m³ • Dedicated Coordinator",
    dimensions: "Custom fleet tailored via video or site survey",
    rateFrom: "Bespoke Quote",
    highlights: [
      "Dedicated senior move coordinator",
      "Pianos, safes & >100kg items supported",
      "Nationwide UK Partner Dispatch available",
    ],
  },
];
