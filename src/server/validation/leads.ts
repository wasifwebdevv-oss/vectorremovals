import { z } from "zod";

const optionalTrimmedString = z
  .string()
  .trim()
  .max(1000)
  .optional()
  .or(z.literal(""))
  .transform((val) => (val ? val : undefined));

export const attributionSchema = z.object({
  gclid: optionalTrimmedString,
  gbraid: optionalTrimmedString,
  wbraid: optionalTrimmedString,
  utmSource: optionalTrimmedString,
  utmMedium: optionalTrimmedString,
  utmCampaign: optionalTrimmedString,
  utmTerm: optionalTrimmedString,
  utmContent: optionalTrimmedString,
  landingPage: optionalTrimmedString,
  referrer: optionalTrimmedString,
});

export const quoteSubmissionSchema = z.object({
  isCustomQuote: z.boolean().optional().default(false),
  isPriceUnlockLead: z.boolean().optional().default(false),
  existingLeadId: z.string().trim().max(80).optional(),
  fullName: z.string().trim().min(2, "Please enter your full name").max(120),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid UK phone number")
    .max(30),
  email: z.string().trim().email("Please enter a valid email address").max(160),

  moveDate: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => v || "To be confirmed"),
  preferredTime: z
    .string()
    .trim()
    .max(60)
    .optional()
    .transform((v) => v || "Flexible"),

  fromAddress: z
    .string()
    .trim()
    .max(250)
    .optional()
    .transform((v) => v || "To be confirmed"),
  fromPostcode: z.string().trim().min(2, "Please enter pickup postcode").max(20),
  fromFloor: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => v || "ground-or-lift"),
  fromLift: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((v) => v || "standard"),

  toAddress: z
    .string()
    .trim()
    .max(250)
    .optional()
    .transform((v) => v || "To be confirmed"),
  toPostcode: z.string().trim().min(2, "Please enter drop-off postcode").max(20),
  toFloor: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => v || "ground-or-lift"),
  toLift: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((v) => v || "standard"),

  moveType: z
    .string()
    .trim()
    .max(60)
    .optional()
    .transform((v) => v || "custom"),
  vanSize: z
    .string()
    .trim()
    .max(60)
    .optional()
    .transform((v) => v || "not-sure"),
  helpers: z
    .string()
    .trim()
    .max(60)
    .optional()
    .transform((v) => v || "driver-2-helpers"),
  largeItems: z
    .string()
    .trim()
    .max(4000)
    .optional()
    .or(z.literal(""))
    .transform((val) => (val ? val : undefined)),
  approxBoxes: z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((val) => {
      if (val === "" || val === null || val === undefined) return undefined;
      const num = Number(val);
      return Number.isFinite(num) && num >= 0 ? Math.min(Math.round(num), 999) : undefined;
    }),
  needsStorage: z.boolean().optional().default(false),
  needsPacking: z.boolean().optional().default(false),
  specialInstructions: optionalTrimmedString,
  pickupPropertyType: optionalTrimmedString,
  dropoffPropertyType: optionalTrimmedString,
  vehicleLabel: optionalTrimmedString,
  inventoryItemCount: z.number().int().min(0).max(500).optional().default(0),
  inventoryVolumeM3: z.number().min(0).max(500).optional(),
  inventoryJson: z.string().max(15000).optional(),
  pricingMode: z.enum(["fixed", "manual"]).optional().default("fixed"),
  roomCount: z.number().int().min(0).max(30).optional(),
  extraVans: z.number().int().min(0).max(3).optional().default(0),
  bulkyItemCount: z.number().int().min(0).max(200).optional(),
  largeBoxCount: z.number().int().min(0).max(500).optional(),
  mediumBoxCount: z.number().int().min(0).max(500).optional(),
  smallBoxOrItemCount: z.number().int().min(0).max(500).optional(),
  totalBoxCount: z.number().int().min(0).max(500).optional(),
  routingChannel: z
    .enum(["instant_stripe", "custom_circuit_breaker"])
    .optional(),
  packageTier: z.enum(["standard", "plus", "premium"]).optional().default("standard"),
  pickupLongCarry: z.boolean().optional().default(false),
  dropoffLongCarry: z.boolean().optional().default(false),
  dismantleCount: z.number().int().min(0).max(20).optional().default(0),
  hasSpecialtyItems: z.boolean().optional().default(false),
  hasOverloadSpaces: z.boolean().optional().default(false),
  needsClearanceCrossSell: z.boolean().optional().default(false),
  distanceMiles: z.number().min(0).max(5000).optional(),
  circuitBreakerReasons: z.array(z.string().max(300)).optional(),

  attribution: attributionSchema.optional(),
});

export type QuoteSubmissionInput = z.infer<typeof quoteSubmissionSchema>;

export const contactSubmissionSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  phone: z.string().trim().min(7, "Please enter a valid phone number").max(30),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(160)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : undefined)),
  topic: z.string().trim().min(1).max(80).default("General Enquiry"),
  message: optionalTrimmedString,
  attribution: attributionSchema.optional(),
});

export const leadUpdateSchema = z.object({
  status: z
    .enum(["NEW", "PRICE_CHECKED", "CONTACTED", "QUOTED", "BOOKED", "COMPLETED", "LOST"])
    .optional(),
  internalNotes: z.string().max(4000).nullable().optional(),
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(5).max(30).optional(),
  email: z.string().trim().max(160).optional(),
  fromAddress: z.string().trim().max(250).optional(),
  fromPostcode: z.string().trim().min(2).max(20).optional(),
  fromFloor: z.string().trim().max(40).optional(),
  fromLift: z.string().trim().max(20).optional(),
  toAddress: z.string().trim().max(250).optional(),
  toPostcode: z.string().trim().min(2).max(20).optional(),
  toFloor: z.string().trim().max(40).optional(),
  toLift: z.string().trim().max(20).optional(),
  moveType: z.string().trim().max(60).optional(),
  pickupPropertyType: z.string().trim().max(80).nullable().optional(),
  dropoffPropertyType: z.string().trim().max(80).nullable().optional(),
  vanSize: z.string().trim().max(60).optional(),
  vehicleLabel: z.string().trim().max(120).nullable().optional(),
  helpers: z.string().trim().max(60).optional(),
  largeItems: z.string().max(4000).nullable().optional(),
  inventoryItemCount: z.number().int().min(0).max(2000).optional(),
  inventoryVolumeM3: z.number().min(0).max(500).nullable().optional(),
  inventoryJson: z.string().max(15000).nullable().optional(),
  needsPacking: z.boolean().optional(),
  estimatedMinGbp: z.number().int().min(0).max(50000).nullable().optional(),
  estimatedMaxGbp: z.number().int().min(0).max(50000).nullable().optional(),
  distanceMiles: z.number().min(0).max(5000).nullable().optional(),
  pickupLongCarry: z.boolean().optional(),
  dropoffLongCarry: z.boolean().optional(),
  dismantleCount: z.number().int().min(0).max(20).optional(),
  hasSpecialtyItems: z.boolean().optional(),
  hasOverloadSpaces: z.boolean().optional(),
  isCustomQuote: z.boolean().optional(),
  circuitBreakerReasons: z.string().max(2000).nullable().optional(),
  regionalMultiplier: z.number().min(0.5).max(5).optional(),
  depositRate: z.number().min(0.05).max(1).optional(),
  peakMultiplier: z.number().min(0.5).max(5).nullable().optional(),
  peakReason: z.string().max(160).nullable().optional(),
  followUpDate: z.string().max(25).nullable().optional(),
  totalQuoteGbp: z.number().min(0).max(50000).nullable().optional(),
  depositDueGbp: z.number().min(0).max(50000).nullable().optional(),
  balanceDueGbp: z.number().min(0).max(50000).nullable().optional(),
  paymentStatus: z
    .enum([
      "UNPAID",
      "PRE_AUTHORIZED",
      "SIMULATED_PAID",
      "PAID",
      "BALANCE_PAID",
      "CUSTOM_PENDING",
      "REFUNDED",
    ])
    .optional(),
  paymentMethod: z.enum(["STRIPE", "BACS", "CASH", "CARD_ON_DAY"]).nullable().optional(),
  balancePaidAt: z.string().max(40).nullable().optional(),
  assignedDriver: z.string().max(120).nullable().optional(),
  assignedVan: z.string().max(120).nullable().optional(),
  checklistJson: z.string().max(15000).nullable().optional(),
  lostReason: z.string().max(160).nullable().optional(),
  moveDate: z.string().max(40).optional(),
  preferredTime: z.string().max(60).optional(),
  packageTier: z.enum(["standard", "plus", "premium"]).optional(),
  needsClearanceCrossSell: z.boolean().optional(),
  hasUnreadReply: z.boolean().optional(),
  marketingOptIn: z.boolean().optional(),
});

export const trackEventSchema = z.object({
  eventName: z.string().trim().min(1).max(80),
  pagePath: z.string().trim().min(1).max(300),
  gclid: optionalTrimmedString,
  utmCampaign: optionalTrimmedString,
  metadata: z.record(z.unknown()).optional(),
});
