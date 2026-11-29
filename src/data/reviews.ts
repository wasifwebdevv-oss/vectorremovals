export interface ReviewItem {
  id: string;
  author: string;
  location: string;
  moveType: string;
  rating: number;
  date: string;
  quote: string;
}

export const CUSTOMER_REVIEWS: ReviewItem[] = [
  {
    id: "rev-1",
    author: "Charlotte & Tom H.",
    location: "Walthamstow → Chelmsford",
    moveType: "3-Bed House Move",
    rating: 5,
    date: "October 2026",
    quote:
      "Vectoremovals made what should have been a chaotic completion day effortless. The crew arrived 10 minutes early, wrapped every piece of oak furniture, dismantled our king bed, and rebuilt it before dinner.",
  },
  {
    id: "rev-2",
    author: "Daniel K.",
    location: "Canary Wharf → Clapham",
    moveType: "2-Bed Flat Move",
    rating: 5,
    date: "September 2026",
    quote:
      "Strict 2-hour lift slot in our apartment block and zero stress. Communication on WhatsApp was quick, pricing matched the quote to the penny, and nothing got a single scratch.",
  },
  {
    id: "rev-3",
    author: "Priya N.",
    location: "Reading → London Storage",
    moveType: "Removals + 6 Weeks Storage",
    rating: 5,
    date: "September 2026",
    quote:
      "We had a six-week gap between selling and getting our new keys. Having Vectoremovals collect everything, store it cleanly, and deliver it straight into our new rooms saved us renting vans twice.",
  },
  {
    id: "rev-4",
    author: "Marcus W.",
    location: "London → Manchester",
    moveType: "Long Distance Relocation",
    rating: 5,
    date: "August 2026",
    quote:
      "Needed a dedicated van for a long-distance move from SW18 to Didsbury. Direct route, live ETA updates on the motorway, and two super polite movers who carried everything up two flights.",
  },
  {
    id: "rev-5",
    author: "Hannah B.",
    location: "Guildford, Surrey",
    moveType: "Full Packing + 4-Bed Move",
    rating: 5,
    date: "August 2026",
    quote:
      "Adding the packing service was the best money we spent. All our kitchen glassware and framed prints arrived intact in labelled cartons.",
  },
  {
    id: "rev-6",
    author: "Apex Design Studio",
    location: "Shoreditch, London",
    moveType: "Weekend Office Move",
    rating: 5,
    date: "July 2026",
    quote:
      "Relocated 18 desks, monitors, and studio archive shelves on a Sunday so our team logged straight in Monday morning. Spot-on planning and clear VAT invoicing.",
  },
];
