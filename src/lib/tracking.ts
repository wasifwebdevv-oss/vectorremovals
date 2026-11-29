import { BRAND } from "@/config/brand";
import { getAttribution } from "@/lib/attribution";

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
    gtag?: (...args: unknown[]) => void;
  }
}

export type TrackableEventName =
  | "quote_submit"
  | "contact_submit"
  | "phone_click"
  | "whatsapp_click"
  | "calculator_used";

export function trackEvent(
  eventName: TrackableEventName,
  metadata?: Record<string, unknown>
): void {
  if (typeof window === "undefined") return;

  const attribution = getAttribution();
  const pagePath = `${window.location.pathname}${window.location.search}`;

  // 1. Push to GTM dataLayer if present
  if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push({
      event: eventName,
      page_path: pagePath,
      gclid: attribution.gclid,
      utm_campaign: attribution.utmCampaign,
      ...metadata,
    });
  }

  // 2. Fire Google Analytics / Google Ads gtag conversion if configured
  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, {
      page_path: pagePath,
      ...metadata,
    });

    if (
      eventName === "quote_submit" &&
      BRAND.marketing.googleAdsId &&
      BRAND.marketing.googleAdsQuoteLabel
    ) {
      window.gtag("event", "conversion", {
        send_to: `${BRAND.marketing.googleAdsId}/${BRAND.marketing.googleAdsQuoteLabel}`,
        value: typeof metadata?.estimatedMinGbp === "number" ? metadata.estimatedMinGbp : 150,
        currency: "GBP",
      });
    }

    if (
      (eventName === "phone_click" || eventName === "whatsapp_click") &&
      BRAND.marketing.googleAdsId &&
      BRAND.marketing.googleAdsCallLabel
    ) {
      window.gtag("event", "conversion", {
        send_to: `${BRAND.marketing.googleAdsId}/${BRAND.marketing.googleAdsCallLabel}`,
      });
    }
  }

  // 3. Lightweight non-blocking server event log
  try {
    const payload = JSON.stringify({
      eventName,
      pagePath,
      gclid: attribution.gclid,
      utmCampaign: attribution.utmCampaign,
      metadata,
    });

    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon("/api/track", blob);
    } else {
      void fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      });
    }
  } catch {
    // Non-fatal
  }
}
