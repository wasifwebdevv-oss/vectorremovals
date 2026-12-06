export interface LandingPageConfig {
  slug: string;
  badge: string;
  headline: string;
  subheadline: string;
  defaultMoveType: "studio-1bed" | "2bed" | "3bed" | "packing" | "commercial";
  defaultVanSize: "luton-18" | "maxi-25" | "lorry-35";
  highlights: string[];
  trustPoints: { title: string; desc: string }[];
}

export const LANDING_PAGES: LandingPageConfig[] = [
  {
    slug: "house-removals",
    badge: "UK House Removals Specialists",
    headline: "Fixed-Price UK House Removals — Instant Online Quotes",
    subheadline:
      "Luton 3.5t & 7.5t fleets, 2–3 uniformed movers, dismantling & full packing across Central Belt Scotland, Greater London, and Nationwide UK. £50,000 Goods in Transit cover.",
    defaultMoveType: "2bed",
    defaultVanSize: "maxi-25",
    highlights: [
      "£50,000 Goods in Transit & Public Liability Insured",
      "Instant Inventory Pricing — Floor & Stair Access Included",
      "Optional Full Packing (+£250–£450) & Dismantling (£35/item)",
      "15%–20% Refundable Card Hold — Balance Paid on Move Day",
    ],
    trustPoints: [
      {
        title: "Dedicated Luton & 7.5t Fleet",
        desc: "Up to 18 m³, 25 m³, and 35 m³ square-bodied tail-lift capacities with quilted blankets & straps.",
      },
      {
        title: "Instant Scotland & London Dispatch",
        desc: "Real-time fixed booking across EH, G, FK, KY and Greater London postcodes — plus Nationwide Partner Dispatch.",
      },
      {
        title: "Zero Double-Penalty Surcharges",
        desc: "Clear 1.15x peak and 1.20x short-notice rates that never stack together, locked transparently upfront.",
      },
    ],
  },
  {
    slug: "man-and-van",
    badge: "Studio & 1-Bed Luton Removals",
    headline: "Studio & 1-Bed Removals From £465 — 2 Movers & Luton 3.5t Van",
    subheadline:
      "Everything you need for a smooth flat move: two trained movers, an 18 m³ Luton tail-lift van, blanket protection, and instant fixed online pricing.",
    defaultMoveType: "studio-1bed",
    defaultVanSize: "luton-18",
    highlights: [
      "From £465 With 2 Uniformed Crew + Luton 3.5t Van",
      "Up to 18 m³ Cubic Capacity — Single-Trip Efficiency",
      "20% Refundable Stripe Card Hold on Studio & 1-Bed Moves",
      "Optional Dismantling (£35/item) & Full Packing (+£250)",
    ],
    trustPoints: [
      {
        title: "Full Luton Capacity (Never Cramped)",
        desc: "No risking two trips in small vans — clean 18 m³ box bodies handle studio & 1-bed flats smoothly.",
      },
      {
        title: "Instant Fixed Inventory Total",
        desc: "Pick your room items online in 2 minutes and lock a guaranteed price before move day.",
      },
      {
        title: "7 Days a Week Availability",
        desc: "Morning and afternoon slots across Central Belt Scotland, London, and UK-wide partner routes.",
      },
    ],
  },
  {
    slug: "packing-and-moves",
    badge: "Full Packing, Dismantling & Removals",
    headline: "Complete Pack & Move Service — From Cartons to Bed Reassembly",
    subheadline:
      "Leave the boxes, bubble wrap, and Allen keys to us. Add Full Packing & Materials (+£250–£450) and £35/item furniture dismantling straight inside our quote builder.",
    defaultMoveType: "packing",
    defaultVanSize: "maxi-25",
    highlights: [
      "Double-Walled Cartons, Tape & Fragile Wrapping Included",
      "Bed & Wardrobe Dismantling / Reassembly (£35/item)",
      "Pre-Move Furniture Clearance Add-On Available",
      "Backed by £50,000 Goods in Transit Insurance",
    ],
    trustPoints: [
      {
        title: "Flat Tiered Packing Pricing",
        desc: "+£250 (Studio/1-Bed), +£350 (2-Bed), or +£450 (3-Bed) including heavy-duty boxes & materials.",
      },
      {
        title: "Safe Kitchen & Glassware Care",
        desc: "Packed upright using multi-layer cushioning to keep glassware, mirrors, and electronics safe.",
      },
      {
        title: "Hardware Bagged & Labelled",
        desc: "Every bed bolt, bracket, and shelf pin is bagged by room so reassembly is spotless.",
      },
    ],
  },
];

export function getLandingPageBySlug(
  slug: string
): LandingPageConfig | undefined {
  return LANDING_PAGES.find((lp) => lp.slug === slug);
}
