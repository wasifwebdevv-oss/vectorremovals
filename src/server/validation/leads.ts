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
  fullName: z.string().trim().min(2, "Please enter your full name").max(120),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid UK phone number")
    .max(30),
  email: z.string().trim().email("Please enter a valid email address").max(160),

  moveDate: z.string().trim().min(1, "Please choose a preferred moving date").max(40),
  preferredTime: z.string().trim().min(1, "Please select a preferred time slot").max(60),

  fromAddress: z.string().trim().min(3, "Please enter your pickup address").max(250),
  fromPostcode: z.string().trim().min(2, "Please enter pickup postcode").max(20),
  fromFloor: z.string().trim().min(1, "Select pickup floor").max(40),
  fromLift: z.string().trim().min(1, "Select lift availability").max(20),

  toAddress: z.string().trim().min(3, "Please enter your drop-off address").max(250),
  toPostcode: z.string().trim().min(2, "Please enter drop-off postcode").max(20),
  toFloor: z.string().trim().min(1, "Select drop-off floor").max(40),
  toLift: z.string().trim().min(1, "Select lift availability").max(20),

  moveType: z.string().trim().min(1, "Please select your move type").max(60),
  vanSize: z.string().trim().min(1, "Please select a van size").max(60),
  helpers: z.string().trim().min(1, "Please select helpers needed").max(60),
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
