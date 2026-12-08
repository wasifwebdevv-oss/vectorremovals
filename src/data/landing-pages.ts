export interface LandingPageConfig {
  slug: string;
  badge: string;
  headline: string;
  subheadline: string;
  defaultMoveType: "studio-1bed" | "2bed" | "3bed" | "packing" | "commercial";
  defaultVanSize: "luton-15" | "maxi-18" | "lorry-30";
  highlights: string[];
  trustPoints: { title: string; desc: string }[];
}

export const LANDING_PAGES: LandingPageConfig[] = [
  {
    slug: "house-removals",
    badge: "UK House Removals Specialists",
    headline: "Fixed-Price UK House Removals — Instant Online Quotes",
    subheadline:
      "Luton 3.5t & 7.5t fleets (15–30 m³ usable space), 2–3 uniformed movers, dismantling & full packing across Central Belt Scotland, Greater London, and Nationwide UK. £50,000 Goods in Transit cover.",
    defaultMoveType: "2bed",
    defaultVanSize: "maxi-18",
    highlights: [
      "£50,000 Goods in Transit & Public Liability Insured",
      "First 15 Driving Miles Free • Auto UK Postcode Mileage",
      "Optional Full Packing (+£250–£450) & Dismantling (£35/item)",
      "15%–20% Refundable Card Hold — Balance Paid on Move Day",
    ],
    trustPoints: [
      {
        title: "Honest Usable Van Capacity",
        desc: "Sized to 15 m³, 18 m³, and 30 m³ real usable space — with +£200 one-click extra Luton van expansion if needed.",
      },
      {
        title: "Instant Scotland & London Dispatch",
        desc: "Fixed online quotes across EH, G, FK, KY and Greater London postcodes — plus dedicated Nationwide UK transport.",
      },
      {
        title: "Single-Rate Honest Scheduling",
        desc: "Midweek base rates Mon–Thu; transparent weekend or short-notice rates that never stack on top of each other.",
      },
    ],
  },
  {
    slug: "man-and-van",
    badge: "Studio & 1-Bed Luton Removals",
    headline: "Studio & 1-Bed Removals From £275 — 2 Movers & Luton 3.5t Van",
    subheadline:
      "Two uniformed movers, a 15 m³ usable tail-lift Luton van, 5 large furniture items included, and your first 15 driving miles free — at one fixed price.",
    defaultMoveType: "studio-1bed",
    defaultVanSize: "luton-15",
    highlights: [
      "From £275 Fixed Tier (5 large furniture items included)",
      "Fixed Stair Fee — No Hourly Stair Meter",
      "Dedicated Local Crew — No Multi-Drop Part-Load Sharing",
      "Optional Dismantling (£35/item) & Full Packing (+£250)",
    ],
    trustPoints: [
      {
        title: "Proper Luton Capacity (No Double Trips)",
        desc: "15 m³ usable square-bodied tail-lift space keeps your studio or 1-bed move to one smooth loading run.",
      },
      {
        title: "Live Van Fill Tracker",
        desc: "Adjust your pre-filled flat inventory online and see exact van capacity before saving your fixed quote.",
      },
      {
        title: "7 Days a Week Availability",
        desc: "Morning and afternoon arrival windows across Central Belt Scotland, Greater London, and UK-wide routes.",
      },
    ],
  },
  {
    slug: "packing-and-moves",
    badge: "Full Packing, Dismantling & Removals",
    headline: "Complete Pack & Move Service — From Cartons to Bed Reassembly",
    subheadline:
      "Leave the boxes, bubble wrap, and Allen keys to us. Compare Standard Removal side-by-side with Full Pack & Move (+£250–£450) and £35/item furniture dismantling inside our quote builder.",
    defaultMoveType: "packing",
    defaultVanSize: "maxi-18",
    highlights: [
      "Double-Walled Cartons, Tape & Fragile Wrapping Included",
      "Bed & Wardrobe Dismantling / Reassembly (£35/item)",
      "Pre-Move Furniture Clearance Request Available (£0 Today)",
      "Backed by £50,000 Goods in Transit Insurance",
    ],
    trustPoints: [
      {
        title: "Clear Tiered Packing Pricing",
        desc: "+£250 (Studio/1-Bed), +£350 (2-Bed), or +£450 (3-Bed) including heavy-duty boxes, kraft paper & tape.",
      },
      {
        title: "Safe Kitchen & Glassware Care",
        desc: "Packed upright using multi-layer cushioning to keep glassware, mirrors, and electronics protected.",
      },
      {
        title: "Hardware Bagged & Labelled",
        desc: "Every bed bolt, bracket, and shelf pin is bagged by room so reassembly at your new home is spotless.",
      },
    ],
  },
];

export function getLandingPageBySlug(
  slug: string
): LandingPageConfig | undefined {
  return LANDING_PAGES.find((lp) => lp.slug === slug);
}
