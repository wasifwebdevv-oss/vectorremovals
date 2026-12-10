// Central Brand Configuration for Vectoremovals
// Update your real UK phone number, WhatsApp, email, and Companies House details here in one place.

export const BRAND = {
  name: "Vectoremovals",
  legalName: "Vector Removals (trading name of BULB Logistics Ltd)",
  tagline: "Fixed-Price Removals • Packing • UK Moves",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://vectoremovals.co.uk",

  // Contact details
  phoneDisplay: "+44 7836 403272",
  phoneHref: "tel:+447836403272",
  whatsappNumber: "447836403272", // International digits without '+'
  whatsappDisplay: "+44 7836 403272",
  email: "info@vectoremovals.co.uk",

  // Location & UK registration details
  serviceCoverage: "Scotland, London & Nationwide UK",
  operatingHours: "Mon – Sun: 7:00am – 9:00pm (7 Days a Week)",
  companyNumber: "SC809587",
  registeredAddress: "Flemming House, 30 Fort Kinnaird, Edinburgh, EH15 3RD",

  // Trust & Google Reviews
  googleRating: "4.9",
  googleReviewCount: 148,
  googleReviewUrl: "#reviews", // Replace with your Google Business Profile review URL

  // Google Ads, GTM & GA4 IDs (configured via .env)
  marketing: {
    gtmId: process.env.NEXT_PUBLIC_GTM_ID || "",
    ga4Id: process.env.NEXT_PUBLIC_GA4_ID || "",
    googleAdsId: process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || "",
    googleAdsQuoteLabel: process.env.NEXT_PUBLIC_GOOGLE_ADS_QUOTE_LABEL || "",
    googleAdsCallLabel: process.env.NEXT_PUBLIC_GOOGLE_ADS_CALL_LABEL || "",
  },
} as const;

export function getWhatsAppUrl(prefilledMessage?: string): string {
  const defaultMsg =
    "Hi Vectoremovals, I would like a fixed quote for my move.";
  const text = encodeURIComponent(prefilledMessage || defaultMsg);
  return `https://wa.me/${BRAND.whatsappNumber}?text=${text}`;
}

export function normalizePhoneForWhatsApp(
  rawPhone: string | null | undefined
): string | null {
  const trimmed = (rawPhone || "").trim();
  if (!trimmed) return null;

  let digits = "";
  if (trimmed.startsWith("+")) {
    digits = trimmed.replace(/\D/g, "");
  } else if (trimmed.startsWith("00")) {
    digits = trimmed.replace(/\D/g, "").replace(/^00/, "");
  } else {
    const rawDigits = trimmed.replace(/\D/g, "");
    if (rawDigits.startsWith("0") && rawDigits.length >= 10) {
      digits = `44${rawDigits.slice(1)}`;
    } else if (rawDigits.startsWith("7") && rawDigits.length === 10) {
      digits = `44${rawDigits}`;
    } else {
      digits = rawDigits;
    }
  }

  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

export function getCustomerWhatsAppUrl(
  customerPhone: string | null | undefined,
  prefilledMessage?: string
): string {
  const digits = normalizePhoneForWhatsApp(customerPhone);
  const query = prefilledMessage
    ? `?text=${encodeURIComponent(prefilledMessage)}`
    : "";
  return digits ? `https://wa.me/${digits}${query}` : `https://wa.me/${query}`;
}
