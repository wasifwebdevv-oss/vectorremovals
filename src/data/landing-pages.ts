export interface LandingPageConfig {
  slug: string;
  badge: string;
  headline: string;
  subheadline: string;
  defaultMoveType: "small" | "home" | "long-distance" | "storage";
  defaultVanSize: "medium-van" | "lwb-van" | "luton-van";
  highlights: string[];
  trustPoints: { title: string; desc: string }[];
}

export const LANDING_PAGES: LandingPageConfig[] = [
  {
    slug: "house-removals",
    badge: "UK House Removals Specialists",
    headline: "Stress-Free UK House Removals — Fixed Quotes in 2 Hours",
    subheadline:
      "Fully insured Luton vans, uniformed crews, furniture dismantling & optional packing across London and the UK. Zero hidden fees.",
    defaultMoveType: "home",
    defaultVanSize: "luton-van",
    highlights: [
      "Goods in Transit & Public Liability Insured",
      "Fixed Transparent Price — No Stair Surprises",
      "Dismantling, Reassembly & Packing Available",
      "Available 7 Days a Week Including Weekends",
    ],
    trustPoints: [
      {
        title: "Dedicated Luton Tail-Lift Fleet",
        desc: "Clean, padded vans stocked with transit blankets, ratchet straps, and trolleys.",
      },
      {
        title: "Careful Uniformed Crew",
        desc: "Trained full-time movers who protect floors, banisters, and doorways.",
      },
      {
        title: "Flexible Key-Wait & Storage",
        desc: "If completion keys are delayed, our storage vaults keep everything safe.",
      },
    ],
  },
  {
    slug: "man-and-van",
    badge: "Fast UK Man & Van Service",
    headline: "Reliable Man & Van From £95 — Same-Day & Weekend Slots",
    subheadline:
      "Ideal for flat moves, studio apartments, student relocations, and furniture collections. Book Driver Only or Driver + 1–2 Helpers.",
    defaultMoveType: "small",
    defaultVanSize: "lwb-van",
    highlights: [
      "Transparent Hourly or Fixed Pricing",
      "Small, LWB & Luton Vans Available",
      "1–3 Movers to Match Your Floor & Stairs",
      "Instant WhatsApp Photo Quotes",
    ],
    trustPoints: [
      {
        title: "Right Van for Urban Streets",
        desc: "ULEZ-compliant vans tailored for London flats and tight UK residential roads.",
      },
      {
        title: "Real-Time Ballpark Estimator",
        desc: "See your guide range immediately below before requesting your exact fixed quote.",
      },
      {
        title: "7 Days a Week Dispatch",
        desc: "Morning, afternoon, and evening slots to suit building lift bookings.",
      },
    ],
  },
  {
    slug: "storage",
    badge: "Door-to-Vault UK Storage",
    headline: "Clean, Secure UK Storage Solutions — Collected From Your Door",
    subheadline:
      "No van hire or heavy lifting. Vectoremovals packs, collects, stores in 24/7 CCTV-monitored indoor vaults, and redelivers when you are ready.",
    defaultMoveType: "storage",
    defaultVanSize: "luton-van",
    highlights: [
      "Collection Straight From Your Home or Office",
      "24/7 CCTV, Alarmed & Climate-Stable Vaults",
      "Flexible Weekly & Monthly Terms",
      "Single-Click Redelivery Across the UK",
    ],
    trustPoints: [
      {
        title: "Zero Double-Handling",
        desc: "Your belongings are wrapped once at your door and stay sealed until redelivery.",
      },
      {
        title: "Perfect for Chain Breaks",
        desc: "Bridge gaps between moving-out and completion dates without stress.",
      },
      {
        title: "Itemised Inventory Protection",
        desc: "Every box and furniture piece is logged and protected under transit & storage cover.",
      },
    ],
  },
];

export function getLandingPageBySlug(
  slug: string
): LandingPageConfig | undefined {
  return LANDING_PAGES.find((lp) => lp.slug === slug);
}
