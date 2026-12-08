export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "How does your fixed-price quote calculator work?",
    answer:
      "Enter your pickup and drop-off addresses, stair/lift access, and move date — our calculator works out exact UK road mileage automatically (with your first 15 miles included free). Next, adjust our pre-filled starter room inventory so we can track real usable van space in cubic metres (m³), save your quote details, and show clear side-by-side prices for Standard Removal and Full Pack & Move.",
  },
  {
    question: "Why do you ask for my contact details before showing prices?",
    answer:
      "Your details are saved right before the Packages step so you never lose your room-by-room inventory or fixed price if you close the page or compare moving dates later. There is no spam, no shared call-centre lists, and zero obligation — you only enter a card if you choose to lock a moving slot.",
  },
  {
    question: "What areas qualify for instant online prices vs. bespoke UK quotes?",
    answer:
      "Moves starting in Central Belt Scotland (EH, G, FK, KY postcodes) and East & Greater London (E, EC, WC, N, NW, SE, SW, W, IG, RM, BR, DA, CR, EN, HA, KT, SM, TW, UB, WD) receive instant fixed online prices for any UK destination distance. Moves starting outside those zones route seamlessly to our UK dispatch coordinator for a fast tailored fixed quote.",
  },
  {
    question: "Why are your van capacities 15 m³, 18 m³ and 30 m³ — and what happens if I have more items?",
    answer:
      "Rather than quoting empty shell box volume where furniture can't stack wall-to-wall, our calculator uses realistic usable loading space: 15 m³ (Studio / 1-Bed Luton 3.5t), 18 m³ (2-Bed Luton / Maxi), and 30 m³ (3-Bed 2× Lutons or 7.5t lorry). If your item list fills the van, our quote builder pops up a clear option to add an extra Luton van and extra mover for a flat +£200 (+15 m³ usable space, +£0.90/mile after 15 miles) while keeping your property size tier unchanged.",
  },
  {
    question: "How much is the refundable deposit hold and when do I pay the rest?",
    answer:
      "To lock your moving crew and date, you place a refundable Stripe card pre-authorisation hold (20% for 1-Bed, 18% for 2-Bed, 15% for 3-Bed). No money is permanently taken if we cannot confirm your slot, and the remaining 80%–85% balance is paid directly on moving day.",
  },
  {
    question: "What if there are stairs or no lift at either property?",
    answer:
      "Unlike hourly man-and-van operators where slow stair carries drive up the clock, our quote builder prices stair access upfront at a fixed flat rate: £0 for ground floor or a working lift, £60–£90 for 1st–2nd floor stairs, and £120–£180 for 3rd+ floor walk-ups — so you never pay an hourly stair meter on the day.",
  },
  {
    question: "Is my van shared with other customers' moves?",
    answer:
      "Never. Every Vectoremovals booking includes a dedicated local crew and dedicated vehicle allocation strictly for your home from collection to delivery — no multi-drop part-load sharing or depot delays.",
  },
  {
    question: "Are my furniture and boxes insured in transit?",
    answer:
      "Yes. Every move carries £50,000 Goods in Transit cover alongside Public Liability insurance as standard. Our uniformed movers bring quilted transit blankets, mattress covers, and ratchet straps on every vehicle.",
  },
  {
    question: "Can your team pack my home and dismantle beds or wardrobes?",
    answer:
      "Yes. Once you unlock your Packages step, you can choose Standard Removal or upgrade to Full Pack & Move (+£250 for 1-Bed, +£350 for 2-Bed, +£450 for 3-Bed), which includes all double-walled boxes, bubble wrap, kraft paper, tape, and packing crew. You can also add Furniture Dismantling & Reassembly at a flat £35 per item (up to 15 beds, wardrobes, or tables).",
  },
  {
    question: "How do weekend, month-end, and short-notice dates affect pricing?",
    answer:
      "Standard midweek rates apply Monday to Thursday when booked 7+ days ahead. High-demand Fridays, weekends, and end-of-month dates carry a modest +15% peak adjustment, and short-notice moves 2–6 days away carry a +20% urgent crew allocation rate. Crucially, these adjustments never stack on top of each other — only the single higher rate ever applies. Moves within 48 hours go to a fast manual availability check first.",
  },
  {
    question: "Can you move pianos, safes, or 4+ bedroom houses?",
    answer:
      "Yes. Properties with 4+ bedrooms, offices, full lofts/garages, or items over 100kg (upright/grand pianos, safes, marble tables) route directly to our bespoke coordinator workflow — typically confirmed via a quick 2-minute WhatsApp video walkthrough so the right lorry, skates, and crew size turn up.",
  },
  {
    question: "Do you offer storage or unwanted furniture clearance?",
    answer:
      "We focus 100% on direct door-to-door moves rather than long-term warehouse storage so every crew stays focused on moving you cleanly from A to B. However, you can tick Pre-Move Furniture Clearance (£0 added on checkout) in the Packages step if you'd like old sofas, beds, or appliances cleared before moving day.",
  },
];
