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
      "A step-by-step timeline covering council tax, Royal Mail redirection, parking permits, and packing priorities so completion day stays calm.",
    readTime: "5 min read",
    publishedAt: "November 2026",
    image: "/images/service-home.jpg",
    sections: [
      {
        heading: "4 Weeks Before: Declutter & Lock In Your Movers",
        body: "Before packing a single box, walk room by room and separate items to keep, donate, or clear. Reducing volume by 15% often drops you down a van tier. Once your exchange date is in sight, reserve your removal slot and ask your council whether a parking bay suspension is needed outside your flat or terraced street.",
      },
      {
        heading: "2 Weeks Before: Utilities, Council Tax & Post",
        body: "Set up Royal Mail Mail Redirection at least 10 working days before moving. Notify your broadband provider, local council for Council Tax, DVLA for your driving licence and V5C logbook, and take dated photos of gas, electric, and water meters on handover morning.",
      },
      {
        heading: "48 Hours Before: Pack an Essentials Overnight Box",
        body: "Keep kettle, mugs, phone chargers, basic tools, medications, bedding, and spare clothes in one clearly labelled 'OPEN FIRST' box—or better yet, travel with it in your car so you aren't hunting through 50 cartons at 9pm.",
      },
    ],
  },
  {
    slug: "how-to-pack-fragile-items",
    category: "Packing Guides",
    title: "How to Pack Fragile Glassware, Mirrors & Electronics Properly",
    excerpt:
      "Learn why double-walled cartons, vertical plate stacking, and kraft paper cushioning prevent 95% of transit breakages.",
    readTime: "4 min read",
    publishedAt: "October 2026",
    image: "/images/service-packing.jpg",
    sections: [
      {
        heading: "Never Pack Plates Flat",
        body: "Stacking dinner plates horizontally puts the entire weight of the pile onto the bottom plate whenever a van hits a speed bump. Always wrap plates individually in packing paper and stand them vertically on edge inside a double-walled medium box with crumpled paper padding top and bottom.",
      },
      {
        heading: "Box Size Rules Everything",
        body: "Heavy items (books, jars, vinyl) belong in small boxes; light bulky items (duvets, cushions, coats) belong in large boxes. Overloaded large boxes split at the bottom seams when lifted down stairs.",
      },
      {
        heading: "TVs, Mirrors & Framed Art",
        body: "Remove glass shelves, wrap corners with cardboard edge guards, and never tape directly onto wood veneer or painted frames. If you would rather skip the stress, our Packing & Unpacking team brings purpose-built mirror cartons and does the whole kitchen in an afternoon.",
      },
    ],
  },
  {
    slug: "how-to-choose-the-right-van-size",
    category: "Van & Cost Guides",
    title: "Medium Van vs LWB vs Luton Van: Which Size Do You Actually Need?",
    excerpt:
      "Avoid paying for two trips or hiring too much space. Here is how UK property sizes map to cubic capacity and helper counts.",
    readTime: "4 min read",
    publishedAt: "October 2026",
    image: "/images/hero-movers.jpg",
    sections: [
      {
        heading: "When a Medium or LWB Van Works Best",
        body: "For student rooms, shared houses, or 1-bedroom flats with modest furniture, a Long Wheelbase (LWB) panel van offers roughly 13 cubic metres of space and parks easily on tighter London streets.",
      },
      {
        heading: "Why the Luton Box Van Saves Money on 2–3 Bed Moves",
        body: "Because a Luton van has completely vertical walls (20m³+) and a hydraulic tail lift, boxes stack safely right to the roof and washing machines roll on effortlessly. One Luton trip is nearly always cheaper and faster than two trips in a smaller van.",
      },
      {
        heading: "Still Unsure? Send 3 Quick Photos",
        body: "Snap quick photos of your living room, bedroom, and kitchen and send them via WhatsApp—our team estimates exact cubic volume in minutes.",
      },
    ],
  },
  {
    slug: "storage-during-uk-property-chain-breaks",
    category: "Storage",
    title: "Bridging a UK Property Chain Gap Without Renting Vans Twice",
    excerpt:
      "Completion dates slipped? See how door-to-vault containerised storage keeps your furniture protected and avoids double-handling.",
    readTime: "3 min read",
    publishedAt: "September 2026",
    image: "/images/service-storage.jpg",
    sections: [
      {
        heading: "The Hidden Cost of Self-Storage",
        body: "Traditional self-storage forces you to hire a van, load it, drive across town, unload into a lift and corridor, and repeat the whole ordeal weeks later. That doubles both your physical effort and risk of scuffs.",
      },
      {
        heading: "How Door-to-Vault Storage Solves It",
        body: "With Vectoremovals Storage Solutions, we bring wooden storage vaults or dedicated collection vans straight to your door. Your furniture is padded once, sealed in our CCTV-monitored UK warehouse, and delivered direct to your new home the moment you get your keys.",
      },
    ],
  },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}
