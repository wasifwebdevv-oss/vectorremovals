export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "How does your instant fixed-price quote system work?",
    answer:
      "Select your pickup and drop-off addresses, floor levels, and move date, then tick off your furniture and boxes in our room-by-room inventory calculator. The system calculates exact cubic volume (m³), assigns the right Luton 3.5t or 7.5t fleet and crew size, and gives you an instant fixed quote — with zero hidden stair or fuel surprises.",
  },
  {
    question: "What areas qualify for instant online quotes vs. nationwide dispatch?",
    answer:
      "Moves across Central Belt Scotland (EH, G, FK, KY postcodes) and East & Greater London (E, EC, WC, N, NW, SE, SW, W, IG, RM, DA, BR, CR, EN, HA, KT, SM, TW, UB, WD) receive instant fixed-price booking with our own in-house Luton fleet. Longer UK routes and postcodes outside these zones are routed seamlessly through our vetted Nationwide Partner Network with a fast fixed quote.",
  },
  {
    question: "How much is the booking deposit and how does the refundable hold work?",
    answer:
      "You only place a small refundable card pre-authorisation hold via Stripe to reserve your crew: 20% for Studio / 1-Bed moves, 18% for 2-Bed homes, and 15% for 3-Bed houses. No money is permanently charged upfront until your crew dispatch is confirmed, and if a crew is unavailable for your slot the hold is released automatically at £0 cost. The remaining 80%–85% balance is paid on move day.",
  },
  {
    question: "Are my belongings insured during the move?",
    answer:
      "Yes. Every move includes £50,000 Goods in Transit cover alongside Public Liability insurance as standard. Our crews wrap furniture in quilted transit blankets, fit mattress protectors, and secure loads with ratchet straps on every trip.",
  },
  {
    question: "What fleet sizes do you use and what if I'm unsure of capacity?",
    answer:
      "Rather than cramping a home into small short-wheelbase vans, our core fleet runs Luton 3.5t box vans with tail lifts (up to 18 m³), Maxi/extended Luton setups (up to 25 m³), and 2-Luton or 7.5t lorry dispatches (up to 35 m³) with 2 to 3 uniformed movers. Just add your items honestly in Step 2 and our calculator selects the right capacity automatically — or book a bespoke video survey for 4+ bed homes.",
  },
  {
    question: "Can your crew handle full packing, boxes, and dismantling?",
    answer:
      "Yes. Choose our Essential Self-Pack tier (or add Full Packing & Materials during Step 3: +£250 for 1-Bed, +£350 for 2-Bed, +£450 for 3-Bed) and we supply double-walled boxes, tape, and bubble wrap and pack everything safely. You can also add Furniture Dismantling & Reassembly at £35 per item (up to 15 beds, wardrobes, or tables).",
  },
  {
    question: "Can you move specialist heavy items or large 4+ bed properties?",
    answer:
      "Yes. Uprights, grand pianos, safes, marble tables over 100kg, full lofts/garages, and 4+ bedroom houses or commercial offices trigger a fast Bespoke Survey route in our quote funnel so a senior coordinator verifies access, specialist skates, and lorry allocation before quoting a guaranteed price.",
  },
  {
    question: "Do you offer self-storage or long-term containerised storage?",
    answer:
      "No — Vectoremovals specialises purely in direct door-to-door removals, packing, dismantling, and pre-move furniture clearance. Because we don't run warehouse storage contracts, 100% of our crews and Luton fleet are dedicated to moving you straight from A to B in a single trip.",
  },
  {
    question: "How do weekend, end-of-month, and short-notice rates work?",
    answer:
      "To keep weekday prices super competitive, high-demand Fridays, Saturdays, and last-day-of-month slots carry a transparent 1.15x peak rate, and short-notice moves within 2–6 days carry a 1.20x urgency rate. Crucially, multipliers are never stacked — only the single higher adjustment ever applies.",
  },
  {
    question: "Do you also clear unwanted furniture before moving day?",
    answer:
      "Yes. In Step 3 of the quote builder, you can tick our Pre-Move Furniture Clearance add-on (powered with our sister clearance team) to remove old sofas, mattresses, or unwanted white goods before your moving crew arrives.",
  },
];
