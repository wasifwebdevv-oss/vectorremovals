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
  largeItems: optionalTrimmedString,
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
  pickupLongCarry: z.boolean().optional().default(false),
  dropoffLongCarry: z.boolean().optional().default(false),
  dismantleCount: z.number().int().min(0).max(20).optional().default(0),
  hasSpecialtyItems: z.boolean().optional().default(false),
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
  status: z.enum(["NEW", "CONTACTED", "QUOTED", "BOOKED", "LOST"]).optional(),
  internalNotes: z.string().max(2000).optional(),
});

export const trackEventSchema = z.object({
  eventName: z.string().trim().min(1).max(80),
  pagePath: z.string().trim().min(1).max(300),
  gclid: optionalTrimmedString,
  utmCampaign: optionalTrimmedString,
  metadata: z.record(z.unknown()).optional(),
});
