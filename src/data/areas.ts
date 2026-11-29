export interface AreaPageData {
  slug: string;
  name: string;
  region: string;
  headline: string;
  intro: string;
  postcodes: string;
  highlights: string[];
  popularRoutes: string[];
}

export const UK_AREAS: AreaPageData[] = [
  {
    slug: "london",
    name: "London",
    region: "Greater London & M25",
    headline: "Trusted House Removals & Man and Van Across London",
    intro:
      "From tight Victorian terraces in North and East London to high-rise apartments in Canary Wharf and Wandsworth, Vectoremovals handles ULEZ-compliant London moves and containerised storage 7 days a week.",
    postcodes: "All E, N, NW, SE, SW, W, EC, WC & outer London postcodes",
    highlights: [
      "ULEZ & Congestion Zone compliant fleet",
      "Experienced with lift bookings & red-route loading bays",
      "Same-day man & van plus full Luton house moves",
      "Local London storage collection & redelivery",
    ],
    popularRoutes: [
      "London to Essex & Hertfordshire",
      "London to Surrey & Kent",
      "London to Manchester & Birmingham",
    ],
  },
  {
    slug: "essex",
    name: "Essex",
    region: "East of England",
    headline: "Reliable Removals & Storage Across Essex",
    intro:
      "Covering Woodford, Ilford, Romford, Chelmsford, Brentwood, Colchester, and Southend-on-Sea with punctual uniformed crews and flexible storage.",
    postcodes: "IG, RM, CM, SS, CO postcodes",
    highlights: [
      "Fast local dispatch across West & Mid Essex",
      "Chain-break storage for Essex house buyers",
      "Full packing & furniture dismantling available",
      "Fixed quotes with zero weekend surcharges",
    ],
    popularRoutes: [
      "Essex to Central London",
      "Chelmsford to Kent & Suffolk",
      "Romford to Nationwide UK",
    ],
  },
  {
    slug: "kent",
    name: "Kent",
    region: "South East England",
    headline: "Professional Removals & Storage in Kent",
    intro:
      "Moving in Dartford, Bromley, Maidstone, Tunbridge Wells, Canterbury, or Sevenoaks? Our Kent crews provide stress-free house moves and long-distance relocations.",
    postcodes: "DA, BR, ME, TN, CT postcodes",
    highlights: [
      "Dedicated Luton vans for family home moves",
      "Rural driveway & narrow lane route planning",
      "Short-term and long-term storage options",
      "Fully insured Goods in Transit cover",
    ],
    popularRoutes: [
      "Kent to London",
      "Maidstone to Surrey & Sussex",
      "Canterbury to Midlands & North",
    ],
  },
  {
    slug: "surrey",
    name: "Surrey",
    region: "South East England",
    headline: "Stress-Free Home Removals & Storage in Surrey",
    intro:
      "Serving Kingston, Croydon, Guildford, Woking, Epsom, and Reigate with careful furniture handling, full packing teams, and reliable Luton fleets.",
    postcodes: "KT, CR, GU, SM, RH postcodes",
    highlights: [
      "Careful protection for oak floors & period homes",
      "Multi-van teams for 4+ bedroom properties",
      "Containerised storage for renovation projects",
      "7-day availability including bank holidays",
    ],
    popularRoutes: [
      "Surrey to South West London",
      "Guildford to Hampshire & Berkshire",
      "Croydon to Nationwide UK",
    ],
  },
  {
    slug: "hertfordshire",
    name: "Hertfordshire",
    region: "East of England",
    headline: "Hertfordshire House Removals, Man & Van and Storage",
    intro:
      "Helping homeowners, families, and businesses move smoothly across Watford, St Albans, Barnet, Enfield, Stevenage, and Bishop's Stortford.",
    postcodes: "WD, AL, EN, SG, HP postcodes",
    highlights: [
      "Quick M25 & A1(M) access for rapid relocations",
      "Complete packing & unpacking service",
      "Dedicated office & commercial relocation teams",
      "Transparent fixed quotes within 2 hours",
    ],
    popularRoutes: [
      "St Albans to London",
      "Watford to Buckinghamshire",
      "Hertfordshire to Cambridge & Midlands",
    ],
  },
  {
    slug: "manchester",
    name: "Manchester",
    region: "North West England",
    headline: "Direct UK Removals To & From Greater Manchester",
    intro:
      "Whether you are relocating to Manchester from the South or moving locally across Salford, Didsbury, Trafford, and Stockport, we provide direct dedicated vehicles.",
    postcodes: "M, SK, OL, BL, WA postcodes",
    highlights: [
      "Dedicated London ↔ Manchester express routes",
      "Apartment & student move specialists",
      "No shared part-load delays",
      "Tracked vans with confirmed arrival slots",
    ],
    popularRoutes: [
      "Manchester to London",
      "Manchester to Leeds & Liverpool",
      "Manchester to Birmingham",
    ],
  },
  {
    slug: "birmingham",
    name: "Birmingham",
    region: "West Midlands",
    headline: "Removals & Long-Distance Relocations in Birmingham",
    intro:
      "Serving Birmingham, Solihull, Sutton Coldfield, and the wider West Midlands for home moves, office relocations, and nationwide UK transfers.",
    postcodes: "B, WS, WV, CV, DY postcodes",
    highlights: [
      "Ideal central hub for cross-UK moves",
      "Tail-lift Luton vans & 2–3 person crews",
      "Office & commercial move support",
      "Upfront fixed pricing",
    ],
    popularRoutes: [
      "Birmingham to London",
      "Birmingham to Manchester",
      "Midlands to South West & Scotland",
    ],
  },
  {
    slug: "nationwide",
    name: "Nationwide UK",
    region: "England, Scotland & Wales",
    headline: "Long-Distance UK Removals & Storage Solutions",
    intro:
      "Moving across the country? Vectoremovals connects London, the South East, Midlands, North, Wales, and Scotland with dedicated single-customer vans and integrated storage.",
    postcodes: "All mainland UK postcodes",
    highlights: [
      "100% dedicated vehicle — your goods never mix",
      "Flexible pickup today, deliver tomorrow options",
      "Storage bridging if move-in dates don't align",
      "Clear communication from pickup to final room",
    ],
    popularRoutes: [
      "London to Edinburgh & Glasgow",
      "South East to Bristol & Cardiff",
      "Nationwide door-to-storage-to-door",
    ],
  },
];

export function getAreaBySlug(slug: string): AreaPageData | undefined {
  return UK_AREAS.find((a) => a.slug === slug);
}
