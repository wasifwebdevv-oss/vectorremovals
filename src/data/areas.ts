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
      "From tight Georgian staircases in the New Town and tenement flats in Leith or Marchmont to family homes across Morningside, Cramond, and Musselburgh, Vectoremovals delivers instant fixed quotes backed by our local Luton 3.5t & 7.5t fleet.",
    postcodes: "All EH postcodes (EH1–EH55)",
    highlights: [
      "Instant fixed inventory quotes for all EH postcodes (from £275)",
      "Fixed stair fees for top-floor tenements — no hourly stair meter",
      "15 m³, 18 m³ & 30 m³ usable Luton capacities (+£200 extra van option)",
      "First 15 miles free, 15%–20% refundable deposit & £50,000 transit cover",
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
      "Covering West End sandstone tenements, Finnieston apartments, Southside terraces, Bearsden, and East Kilbride. Adjust your pre-filled room inventory online in two minutes for honest van sizing and upfront fixed pricing.",
    postcodes: "All G postcodes (G1–G84)",
    highlights: [
      "Instant fixed quotes across Greater Glasgow with dedicated crews",
      "Optional Full Pack & Move (+£250–£450) & dismantling (£35/item)",
      "Stair-carry access priced upfront at a fixed flat rate",
      "Direct M8 trunk runs between Glasgow and Edinburgh — no part-load sharing",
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
      "Direct instant-quote removal coverage linking Stirling, Falkirk, Larbert, Dunfermline, Kirkcaldy, and St Andrews with the rest of Scotland and the UK — with your first 15 driving miles included free.",
    postcodes: "FK & KY postcodes",
    highlights: [
      "Full instant online pricing on all FK and KY postcodes",
      "Uniformed 2–3 mover crews with Luton 3.5t tail-lift vans",
      "Live van space bar so you never get stranded with an undersized van",
      "7-day dispatch across midweek & peak weekend slots",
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
      "Instant online quotes across E, EC, WC, N, NW, SE, SW & W",
      "Experienced with apartment loading bays & strict concierge lift slots",
      "Usable 15 m³ Luton, 18 m³ Maxi & 30 m³ dual-van setups (+£200 extra van)",
      "15%–20% refundable deposit — remaining balance paid on move day",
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
      "Luton & Maxi capacity from our East London hub (first 15 miles free)",
      "Optional Pre-Move Furniture Clearance request before key handover",
      "Full packing, mattress bags & wardrobe dismantling available",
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
      "Dual-Luton and 7.5t lorry capacities (30 m³ usable) for 3-bed moves",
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
      "Our M25 outer-ring instant quote zone covers Croydon, Kingston upon Thames, Sutton, Harrow, Enfield, Twickenham, Uxbridge, and Watford — with honest cubic capacity checking, auto mileage, and an upfront refundable deposit.",
    postcodes: "CR, EN, HA, KT, SM, TW, UB, WD postcodes",
    highlights: [
      "Full instant online pricing across all 8 outer M25 postcode districts",
      "Honest fixed pricing calculated upfront — zero hourly traffic drag",
      "Bed & wardrobe dismantling + reassembly at £35 per item",
      "7-day dispatch across midweek & weekend moving slots",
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
    region: "England, Scotland & Wales • Dedicated Transport",
    headline: "Dedicated Long-Distance UK Removals (Direct A-to-B)",
    intro:
      "Moving across Great Britain? Routes starting in Central Belt Scotland or Greater London price automatically online at any UK mileage (first 15 miles free), and pickups from other UK cities route straight to our Nationwide Dispatch team for a dedicated vehicle fixed quote.",
    postcodes: "Manchester, Birmingham, Leeds, Bristol, Cardiff, Newcastle & all UK",
    highlights: [
      "Direct dedicated trucks — never mixed part-load delays",
      "Scotland ↔ London long-haul corridor specialists",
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
