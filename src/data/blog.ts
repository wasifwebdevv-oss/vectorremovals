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
      "A step-by-step timeline covering council tax, Royal Mail redirection, parking permits, and inventory prep so moving day runs smoothly.",
    readTime: "5 min read",
    publishedAt: "November 2026",
    image: "/images/service-home.jpg",
    sections: [
      {
        heading: "4 Weeks Before: Declutter & Count Your True Inventory",
        body: "Before packing a single box, walk room by room and clear unwanted furniture first — our Pre-Move Clearance add-on makes clearing old sofas or mattresses simple. Once you know what is coming, enter every room into our online inventory calculator to see whether your move fits a single Luton 3.5t (18 m³) or requires a 25 m³–35 m³ setup.",
      },
      {
        heading: "2 Weeks Before: Utilities, Council Tax & Parking Permits",
        body: "Set up Royal Mail Mail Redirection at least 10 working days before moving. Notify your broadband provider, council, and DVLA, and check whether temporary parking bay suspensions or concierge lift slots are needed outside either address.",
      },
      {
        heading: "48 Hours Before: Pack an Essentials Overnight Box",
        body: "Keep kettle, mugs, chargers, basic tools, medications, bedding, and spare clothes in one clearly labelled 'OPEN FIRST' carton — or travel with it in your car so essentials are within reach on night one.",
      },
    ],
  },
  {
    slug: "how-to-pack-fragile-items",
    category: "Packing Guides",
    title: "How to Pack Fragile Glassware, Mirrors & Electronics Properly",
    excerpt:
      "Learn why double-walled cartons, vertical plate stacking, and kraft paper cushioning prevent transit breakages — or when to book Full Packing.",
    readTime: "4 min read",
    publishedAt: "October 2026",
    image: "/images/service-packing.jpg",
    sections: [
      {
        heading: "Never Pack Plates Flat",
        body: "Stacking dinner plates horizontally transfers every road bump straight onto the bottom plate. Wrap each plate in packing paper and stand them vertically on edge inside a double-walled carton with crumpled paper padding top and bottom.",
      },
      {
        heading: "Box Weight Rules Everything",
        body: "Heavy items (books, jars, vinyl) belong in small boxes; lighter bulky items (duvets, cushions, coats) belong in large boxes. Overloaded large cartons risk splitting on stairways.",
      },
      {
        heading: "Or Upgrade to Full Packing & Materials",
        body: "In Step 3 of our quote builder you can add Full Packing & Materials (+£250 for 1-Bed, +£350 for 2-Bed, +£450 for 3-Bed) and let our uniformed crew supply the cartons, wrap fragile items, and handle every room before loading.",
      },
    ],
  },
  {
    slug: "how-to-choose-the-right-van-size",
    category: "Fleet & Capacity",
    title: "Luton 3.5t vs Maxi Load vs 7.5t Lorry: Matching Van Capacity to Your Home",
    excerpt:
      "Avoid paying for wasted space or risking an overloaded van. See how cubic metres (18 m³ to 35+ m³) map cleanly to 1, 2, and 3-bedroom homes.",
    readTime: "4 min read",
    publishedAt: "October 2026",
    image: "/images/hero-movers.jpg",
    sections: [
      {
        heading: "Luton 3.5t Box Van (Up to 18 m³ — Ideal for Studio & 1-Bed)",
        body: "Our baseline Studio & 1-Bed tier starts from £465 with 2 movers and a square-bodied Luton 3.5t tail-lift van. Its straight internal walls stack safely right up to 18 m³, fitting typical 1-bed furniture plus appliances in one trip.",
      },
      {
        heading: "Maxi / Extended Luton (Up to 25 m³) & 2-Luton / 7.5t Lorry (Up to 35 m³)",
        body: "Most 2-bedroom homes sit cleanly around 18–25 m³ (from £785 with 2–3 crew), while fuller 3-bedroom houses step into our 35 m³ two-Luton or 7.5t lorry allocation (from £1,195 with 3 crew). Anything larger triggers a bespoke survey so capacity is never guessed.",
      },
      {
        heading: "Let the Inventory Calculator Size Your Fleet Automatically",
        body: "Simply tick off sofas, beds, wardrobes, white goods, and estimated boxes in Step 2 of our quote builder — our engine calculates your exact cubic volume and allocates the right fleet capacity automatically.",
      },
    ],
  },
  {
    slug: "how-fixed-uk-removal-pricing-works",
    category: "Pricing & Booking",
    title: "Fixed Inventory Quotes vs Hourly Rates: How Transparent UK Pricing Works",
    excerpt:
      "Understand why volume, stair access, and refundable 15%–20% card pre-authorisations beat vague hourly estimates on moving day.",
    readTime: "3 min read",
    publishedAt: "September 2026",
    image: "/images/hero-movers.jpg",
    sections: [
      {
        heading: "Why Fixed Volume Quotes Beat Open-Ended Hourly Clocks",
        body: "Hourly van rates leave you watching the clock through traffic lights and tight staircases. Because Vectoremovals prices upfront from your postcode route, floor access, and room-by-room inventory, your move price stays locked before moving day arrives.",
      },
      {
        heading: "Zero Double Penalties & Fair Refundable Holds",
        body: "Fridays, Saturdays, and month-end dates carry a clear 1.15x peak factor and short-notice moves within 2–6 days carry a 1.20x rate — never stacked together. Better still, reserving your slot only places a 15%–20% refundable card pre-authorisation hold via Stripe, with £0 charged if a crew cannot be confirmed.",
      },
    ],
  },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}
