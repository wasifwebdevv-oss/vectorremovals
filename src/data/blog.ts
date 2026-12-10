export interface BlogPost {
  slug: string;
  category: string;
  title: string;
  excerpt: string;
  readTime: string;
  publishedAt: string;
  image: string;
  sections: { heading: string; body: string }[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "uk-moving-house-checklist",
    category: "Preparation",
    title: "The Ultimate UK Moving House Checklist (4 Weeks to Moving Day)",
    excerpt:
      "A practical UK timeline covering council tax, Royal Mail redirection, parking bays, and honest room-by-room inventory planning.",
    readTime: "5 min read",
    publishedAt: "November 2026",
    image: "/images/service-home.jpg",
    sections: [
      {
        heading: "4 Weeks Before: Declutter & Check Your True Inventory",
        body: "Before packing a single box, walk room by room and decide what isn't coming — our Pre-Move Clearance check in the quote builder lets you request removal of old sofas or mattresses separately. Next, review your pre-filled room list in our inventory step to see in real time whether your load fits a 15 m³ Luton 3.5t van (1-Bed), 18 m³ Maxi setup (2-Bed), or needs an extra +£200 Luton van.",
      },
      {
        heading: "2 Weeks Before: Utilities, Council Tax & Parking Access",
        body: "Set up Royal Mail Mail Redirection at least 10 working days before completion day. Notify your broadband provider, council, and DVLA, and check whether temporary council parking suspensions or concierge lift slots are needed outside either property (or tick long-carry >30m upfront if parking is tight).",
      },
      {
        heading: "48 Hours Before: Pack an Essentials Overnight Box",
        body: "Keep kettle, mugs, phone chargers, basic tools, medications, bedding, and spare clothes in one clearly labelled 'OPEN FIRST' carton — or travel with it in your car so night one feels effortless.",
      },
    ],
  },
  {
    slug: "how-to-pack-fragile-items",
    category: "Packing Guides",
    title: "How to Pack Fragile Glassware, Mirrors & Electronics Properly",
    excerpt:
      "Why double-walled cartons, vertical plate stacking, and kraft paper cushioning prevent transit breakages — or when to pick Full Pack & Move.",
    readTime: "4 min read",
    publishedAt: "October 2026",
    image: "/images/service-packing.jpg",
    sections: [
      {
        heading: "Never Pack Plates Flat",
        body: "Stacking dinner plates horizontally transfers every road bump straight onto the bottom plate. Wrap each plate individually in clean packing paper and stand them vertically on edge inside a double-walled carton with crumpled paper cushioning top and bottom.",
      },
      {
        heading: "Box Weight Rules Everything",
        body: "Heavy items (books, jars, vinyl) belong in small cartons; lighter bulky items (duvets, cushions, coats) belong in large boxes. Overloaded large cartons risk splitting on tenement or apartment stairways.",
      },
      {
        heading: "Or Upgrade to Full Pack & Move",
        body: "Once you reach the Packages step of our quote builder, you can compare Standard Removal against Full Pack & Move (+£250 for 1-Bed, +£350 for 2-Bed, +£450 for 3-Bed) and let our trained crew bring the cartons, wrap fragile pieces, and pack your home safely.",
      },
    ],
  },
  {
    slug: "how-to-choose-the-right-van-size",
    category: "Fleet & Capacity",
    title: "15 m³ Luton vs 18 m³ Maxi vs 30 m³ Lorry: Matching Real Space to Your Home",
    excerpt:
      "Why real usable loading space matters more than empty brochure dimensions — and how our live fill bar prevents moving-day surprises.",
    readTime: "4 min read",
    publishedAt: "October 2026",
    image: "/images/hero-movers.jpg",
    sections: [
      {
        heading: "Luton 3.5t Box Van (15 m³ Usable — Studio & 1-Bed From £275)",
        body: "An empty Luton body holds more air than furniture can safely stack around awkward legs, arches, and fragile mirrors. We size Studio & 1-Bed moves at a realistic 15 m³ usable capacity (from £275 with 2 movers and 5 large items included), so typical 1-bed furniture and boxes fit securely in a single trip.",
      },
      {
        heading: "Luton / Maxi (18 m³ Usable, From £375) & Dual Luton / 7.5t Lorry (30 m³, From £500)",
        body: "Typical 2-bedroom homes sit cleanly within 18 m³ usable capacity (from £375 with 2–3 crew and 7 large items included), while 3-bedroom houses step up to 30 m³ across 2 Luton vans or a 7.5t lorry (from £500 with 3 crew and 9 large items included). Larger 4+ bedroom moves route to a quick coordinator survey.",
      },
      {
        heading: "Need More Room? Add an Extra Luton Van for +£200",
        body: "If your room-by-room inventory fills your initial van, the calculator alerts you cleanly before you book — letting you add an Extra Luton Van & Extra Mover for +£200 (+15 m³ usable space and +£0.90/mile after 15 miles) without jumping up a whole property tier.",
      },
    ],
  },
  {
    slug: "how-fixed-uk-removal-pricing-works",
    category: "Pricing & Booking",
    title: "Fixed Inventory Quotes vs Hourly Rates: How Honest UK Removal Pricing Works",
    excerpt:
      "Why upfront road mileage (first 15 miles free), fixed stair fees, and a 15%–20% refundable deposit beat unpredictable hourly van clocks.",
    readTime: "3 min read",
    publishedAt: "September 2026",
    image: "/images/hero-movers.jpg",
    sections: [
      {
        heading: "Why Fixed Quotes Beat Open-Ended Hourly Clocks",
        body: "Cheap hourly van ads often turn expensive once motorway roadworks, tight doorways, or 2nd-floor stairs double the loading time. Because Vectoremovals calculates exact UK postcode mileage (first 15 miles free), stair levels, and room inventory upfront, your total quote stays locked before moving day arrives.",
      },
      {
        heading: "Single-Rate Peak Dates & Refundable Booking Deposits",
        body: "Midweek dates booked 7+ days ahead always enjoy our standard base rates. Busy Friday/weekend/month-end slots carry a +15% peak adjustment and short-notice moves within 2–6 days carry +20% — never stacked together. Reserving your slot takes only a 15%–20% refundable Stripe deposit (refunded in full if a crew cannot be confirmed), with the rest paid on move day.",
      },
    ],
  },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}
