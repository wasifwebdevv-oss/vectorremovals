// Central Brand Configuration for Vectoremovals
// Update your real UK phone number, WhatsApp, email, and Companies House details here in one place.

export const BRAND = {
  name: "Vectoremovals",
  legalName: "VECTOREMOVALS LIMITED",
  tagline: "Moving • Storage • Solutions",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://vectoremovals.co.uk",

  // Contact placeholders — replace with your live UK numbers & email when ready
  phoneDisplay: "020 7946 0192",
  phoneHref: "tel:+442079460192",
  whatsappNumber: "447700900192", // International digits without '+'
  whatsappDisplay: "07700 900192",
  email: "quotes@vectoremovals.co.uk",

  // Location & UK registration placeholders
  serviceCoverage: "London & Nationwide UK",
  operatingHours: "Mon – Sun: 7:00am – 9:00pm (7 Days a Week)",
  companyNumber: "00000000 (Update in src/config/brand.ts)",
  registeredAddress: "Unit 1, Business Park, London, UK (Update in src/config/brand.ts)",

  // Trust & Google Reviews
  googleRating: "5.0",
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
    "Hi Vectoremovals, I would like a quote for a move / storage.";
  const text = encodeURIComponent(prefilledMessage || defaultMsg);
  return `https://wa.me/${BRAND.whatsappNumber}?text=${text}`;
}
