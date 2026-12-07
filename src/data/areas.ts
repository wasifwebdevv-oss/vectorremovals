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
    slug: "edinburgh",
    name: "Edinburgh & Lothians",
    region: "Central Belt Scotland • Instant Online Quotes",
    headline: "Fixed-Price House & Flat Removals in Edinburgh",
    intro:
      "From tight Georgian staircases in the New Town and tenement flats in Leith or Marchmont to detached family homes across Morningside, Cramond, and Musselburgh, Vectoremovals gives you instant fixed online quotes backed by our in-house Luton 3.5t fleet.",
    postcodes: "All EH postcodes (EH1–EH55)",
    highlights: [
      "Instant online fixed-price inventory quotes for all EH postcodes",
      "Experienced with top-floor tenement access & narrow stone stairs",
      "Luton 3.5t box vans (18 m³) up to 7.5t lorry capacities",
      "Refundable 15%–20% card hold & £50,000 Goods in Transit cover",
    ],
    popularRoutes: [
      "Edinburgh to Glasgow & West of Scotland",
      "Edinburgh to Fife, Falkirk & Stirling",
      "Edinburgh to London & Southern England",
    ],
  },
  {
    slug: "glasgow",
    name: "Glasgow & West",
    region: "Central Belt Scotland • Instant Online Quotes",
    headline: "Trusted Home & Flat Removals Across Glasgow",
    intro:
      "Covering West End sandstone tenements, Finnieston apartments, Southside terraces, Bearsden, and East Kilbride. Build your room-by-room item list online in two minutes for an accurate crew and van allocation.",
    postcodes: "All G postcodes (G1–G84)",
    highlights: [
      "Instant fixed quotes across Greater Glasgow with our own crews",
      "Optional Full Packing & Materials (+£250–£450) & dismantling (£35/item)",
      "Stair-carry access priced transparently from floor level upfront",
      "Fast M8 direct trunk runs between Glasgow and Edinburgh",
    ],
    popularRoutes: [
      "Glasgow to Edinburgh & Lothians",
      "Glasgow to Ayrshire, Stirling & Aberdeen",
      "Glasgow to Manchester, Leeds & London",
    ],
  },
  {
    slug: "falkirk-fife",
    name: "Falkirk, Stirling & Fife",
    region: "Central Belt Scotland • Instant Online Quotes",
    headline: "Fixed-Quote Removals Across Falkirk, FK & KY Postcodes",
    intro:
      "Direct instant-quote removal coverage linking Stirling, Falkirk, Larbert, Dunfermline, Kirkcaldy, and St Andrews with the rest of Scotland and the UK — no hidden depot mileage or waiting surprises.",
    postcodes: "FK & KY postcodes",
    highlights: [
      "Full instant online pricing on all FK and KY postcodes",
      "Direct 2–3 mover crews with Luton 3.5t tail-lift vans",
      "Ideal for family home moves, upsizing & office relocations",
      "7-day dispatch including Friday & Saturday peak slots",
    ],
    popularRoutes: [
      "Falkirk & Stirling to Edinburgh & Glasgow",
      "Dunfermline & Kirkcaldy to Edinburgh",
      "Fife to London & South East England",
    ],
  },
  {
    slug: "london",
    name: "London",
    region: "Greater London • Instant Online Quotes",
    headline: "Instant Fixed-Price House & Flat Removals Across London",
    intro:
      "From Victorian terraces in Walthamstow, Hackney, and Islington to high-rise lift apartments in Canary Wharf and Wandsworth, Vectoremovals delivers ULEZ-compliant fixed quotes online across all inner London postcodes.",
    postcodes: "All E, EC, WC, N, NW, SE, SW & W postcodes",
    highlights: [
      "Instant online booking across E, EC, WC, N, NW, SE, SW & W",
      "Experienced with apartment loading bays & strict concierge lift slots",
      "Luton 3.5t (18 m³), Maxi Luton (25 m³) & multi-van allocations",
      "15%–20% refundable card hold — remaining balance paid on move day",
    ],
    popularRoutes: [
      "East & North London to Essex & Kent",
      "London to Surrey, Berkshire & Hertfordshire",
      "London to Edinburgh, Glasgow & Manchester",
    ],
  },
  {
    slug: "essex",
    name: "East London & Essex",
    region: "Outer East & Essex • Instant Online Quotes",
    headline: "Reliable Home Removals Across Romford, Ilford & East Essex",
    intro:
      "Immediate instant online fixed quotes for IG and RM postcodes including Ilford, Woodford, Chigwell, Romford, and Upminster — plus Nationwide Partner Dispatch further into Chelmsford, Brentwood, Colchester, and Southend.",
    postcodes: "IG, RM (Instant Quotes) • CM, SS, CO (Partner Network)",
    highlights: [
      "Instant online quotes across all IG and RM postcodes",
      "Same-day Luton & Maxi Luton availability from our East hub",
      "Optional Pre-Move Furniture Clearance before key handover",
      "Full packing, mattress bags & wardrobe dismantling on request",
    ],
    popularRoutes: [
      "Ilford & Romford to Central London",
      "Woodford & Chigwell to Chelmsford & Brentwood",
      "Essex to Kent, Midlands & Scotland",
    ],
  },
  {
    slug: "kent",
    name: "South East London & Kent",
    region: "Outer SE & Kent • Instant Online Quotes",
    headline: "Smooth House & Flat Moves in Bromley, Dartford & Kent",
    intro:
      "Instant online pricing for BR and DA postcodes across Bromley, Beckenham, Orpington, Bexley, and Dartford, backed by dedicated long-distance partner teams across Maidstone, Sevenoaks, Canterbury, and Ashford.",
    postcodes: "BR, DA (Instant Quotes) • ME, CT, TN (Partner Network)",
    highlights: [
      "Instant fixed quotes for Bromley (BR) & Dartford (DA) postcodes",
      "Two-Luton and 7.5t lorry capacities for 3+ bedroom family moves",
      "Heavy piano, safe & marble handling escalated via video survey",
      "Protected up to £50,000 Goods in Transit as standard",
    ],
    popularRoutes: [
      "Bromley & Dartford into Central London",
      "SE London to Sevenoaks & Maidstone",
      "Kent to Surrey, Sussex & Nationwide UK",
    ],
  },
  {
    slug: "surrey",
    name: "South & West Outer London",
    region: "CR, EN, HA, KT, SM, TW, UB, WD • Instant Online Quotes",
    headline: "Fixed-Quote Removals Across Kingston, Croydon, Twickenham & Watford",
    intro:
      "Our M25 outer-ring instant quote zone covers Croydon, Kingston upon Thames, Sutton, Harrow, Enfield, Twickenham, Uxbridge, and Watford — with exact volume pricing, crew count, and upfront card hold.",
    postcodes: "CR, EN, HA, KT, SM, TW, UB, WD postcodes",
    highlights: [
      "Full instant online pricing across all 8 outer M25 postcode districts",
      "Honest fixed pricing based on cubic volume — zero hourly drag",
      "Bed & wardrobe dismantling + reassembly at £35 per item",
      "Seamless weekend and end-of-month peak slot availability",
    ],
    popularRoutes: [
      "Kingston & Twickenham to Central & SW London",
      "Croydon & Sutton to Guildford & Surrey Hills",
      "Harrow & Watford to Hertfordshire & Midlands",
    ],
  },
  {
    slug: "nationwide",
    name: "Nationwide UK Moves",
    region: "England, Scotland & Wales • Partner Dispatch",
    headline: "Dedicated Long-Distance UK Removals (UK-Wide Partner Dispatch)",
    intro:
      "Moving across the UK or starting outside Central Scotland and Greater London? Enter your route and inventory once in our quote builder — moves from Scotland or London calculate straight online at any distance, and other UK postcodes dispatch via our Nationwide Partner Network.",
    postcodes: "Manchester, Birmingham, Leeds, Bristol, Cardiff, Newcastle & all UK",
    highlights: [
      "Direct dedicated trucks — never mixed part-load delays",
      "Scotland ↔ London long-haul corridor expertise",
      "£50,000 Goods in Transit insurance on every long-distance load",
      "Specialist heavy item & 4+ bed video survey coordination",
    ],
    popularRoutes: [
      "London ↔ Edinburgh & Glasgow Trunk Route",
      "London to Manchester, Birmingham & Bristol",
      "Scotland to Leeds, York & South Coast",
    ],
  },
];

export function getAreaBySlug(slug: string): AreaPageData | undefined {
  return UK_AREAS.find((area) => area.slug === slug);
}
