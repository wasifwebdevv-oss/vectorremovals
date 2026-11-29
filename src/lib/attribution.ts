export interface AttributionData {
  gclid?: string;
  gbraid?: string;
  wbraid?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
  landingPage?: string;
  referrer?: string;
}

const STORAGE_KEY = "vr_attribution_v1";
const COOKIE_NAME = "vr_attr";

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  if (!match) return null;
  try {
    return decodeURIComponent(match.split("=").slice(1).join("="));
  } catch {
    return null;
  }
}

function writeCookie(name: string, value: string, days = 90): void {
  if (typeof document === "undefined") return;
  const maxAge = days * 24 * 60 * 60;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function captureAttributionFromWindow(): AttributionData {
  if (typeof window === "undefined") return {};

  const existing = getAttribution();
  const params = new URLSearchParams(window.location.search);

  const incoming: AttributionData = {
    gclid: params.get("gclid") || undefined,
    gbraid: params.get("gbraid") || undefined,
    wbraid: params.get("wbraid") || undefined,
    utmSource: params.get("utm_source") || undefined,
    utmMedium: params.get("utm_medium") || undefined,
    utmCampaign: params.get("utm_campaign") || undefined,
    utmTerm: params.get("utm_term") || undefined,
    utmContent: params.get("utm_content") || undefined,
  };

  const hasNewClickOrUtm = Object.values(incoming).some(Boolean);

  const merged: AttributionData = {
    ...existing,
    ...(hasNewClickOrUtm ? incoming : {}),
    landingPage:
      existing.landingPage ||
      `${window.location.pathname}${window.location.search}`,
    referrer: existing.referrer || document.referrer || undefined,
  };

  // Strip undefined keys for compact storage
  const cleaned = Object.fromEntries(
    Object.entries(merged).filter(([, v]) => Boolean(v))
  ) as AttributionData;

  try {
    const serialized = JSON.stringify(cleaned);
    sessionStorage.setItem(STORAGE_KEY, serialized);
    writeCookie(COOKIE_NAME, serialized, 90);
  } catch {
    // Ignore storage quota / privacy mode errors
  }

  return cleaned;
}

export function getAttribution(): AttributionData {
  if (typeof window === "undefined") return {};
  try {
    const fromSession = sessionStorage.getItem(STORAGE_KEY);
    if (fromSession) {
      return JSON.parse(fromSession) as AttributionData;
    }
    const fromCookie = readCookie(COOKIE_NAME);
    if (fromCookie) {
      return JSON.parse(fromCookie) as AttributionData;
    }
  } catch {
    return {};
  }
  return {};
}
